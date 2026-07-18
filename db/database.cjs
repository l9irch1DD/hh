const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, "blackstylna.db");

let db;

function getDb() {
  if (db) return db;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema();
  migrateFromJson();
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      band TEXT,
      price REAL DEFAULT 0,
      original_price REAL,
      images TEXT DEFAULT '[]',
      description TEXT DEFAULT '',
      sizes TEXT DEFAULT '[]',
      specifications TEXT DEFAULT '[]',
      category TEXT DEFAULT '',
      rating REAL DEFAULT 0,
      reviews_count INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      city TEXT DEFAULT '',
      address TEXT DEFAULT '',
      total REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      date TEXT DEFAULT '',
      items TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS bands (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      image TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      city TEXT DEFAULT '',
      browser TEXT DEFAULT '',
      os TEXT DEFAULT '',
      ref TEXT DEFAULT '',
      path TEXT DEFAULT '/'
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date);
    CREATE INDEX IF NOT EXISTS idx_visits_timestamp ON visits(timestamp);
  `);
}

function readJsonFile(name, fallback) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function migrateFromJson() {
  const productCount = db.prepare("SELECT COUNT(*) AS c FROM products").get().c;
  if (productCount === 0) {
    const products = readJsonFile("products", []);
    const insertProduct = db.prepare(`
      INSERT INTO products (id, name, band, price, original_price, images, description, sizes, specifications, category, rating, reviews_count, sort_order)
      VALUES (@id, @name, @band, @price, @originalPrice, @images, @description, @sizes, @specifications, @category, @rating, @reviewsCount, @sortOrder)
    `);
    const tx = db.transaction((rows) => {
      rows.forEach((p, i) => {
        insertProduct.run({
          id: String(p.id),
          name: p.name || "",
          band: p.band || "",
          price: p.price || 0,
          originalPrice: p.originalPrice ?? null,
          images: JSON.stringify(p.images || []),
          description: p.description || "",
          sizes: JSON.stringify(p.sizes || []),
          specifications: JSON.stringify(p.specifications || []),
          category: p.category || "",
          rating: p.rating || 0,
          reviewsCount: p.reviewsCount || 0,
          sortOrder: i,
        });
      });
    });
    tx(products);
    console.log(`[DB] Migrated ${products.length} products from JSON`);
  }

  const orderCount = db.prepare("SELECT COUNT(*) AS c FROM orders").get().c;
  if (orderCount === 0) {
    const orders = readJsonFile("orders", []);
    const insertOrder = db.prepare(`
      INSERT INTO orders (id, customer, phone, city, address, total, status, date, items)
      VALUES (@id, @customer, @phone, @city, @address, @total, @status, @date, @items)
    `);
    const tx = db.transaction((rows) => {
      rows.forEach((o) => {
        insertOrder.run({
          id: String(o.id),
          customer: o.customer || "",
          phone: o.phone || "",
          city: o.city || "",
          address: o.address || "",
          total: o.total || 0,
          status: o.status || "pending",
          date: o.date || "",
          items: JSON.stringify(o.items || []),
        });
      });
    });
    tx(orders);
    console.log(`[DB] Migrated ${orders.length} orders from JSON`);
  }

  const bandCount = db.prepare("SELECT COUNT(*) AS c FROM bands").get().c;
  if (bandCount === 0) {
    const bands = readJsonFile("bands", []);
    const insertBand = db.prepare(`
      INSERT INTO bands (id, name, image, sort_order)
      VALUES (@id, @name, @image, @sortOrder)
    `);
    const tx = db.transaction((rows) => {
      rows.forEach((b, i) => {
        insertBand.run({
          id: String(b.id),
          name: b.name || "",
          image: b.image || "",
          sortOrder: i,
        });
      });
    });
    tx(bands);
    console.log(`[DB] Migrated ${bands.length} bands from JSON`);
  }

  const settingsCount = db.prepare("SELECT COUNT(*) AS c FROM settings").get().c;
  if (settingsCount === 0) {
    const settings = readJsonFile("settings", {});
    if (settings && typeof settings === "object" && !Array.isArray(settings)) {
      const insertSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
      const tx = db.transaction((obj) => {
        Object.entries(obj).forEach(([key, value]) => {
          insertSetting.run(key, JSON.stringify(value));
        });
      });
      tx(settings);
      console.log("[DB] Migrated settings from JSON");
    }
  }
}

function parseProduct(row) {
  return {
    id: row.id,
    name: row.name,
    band: row.band,
    price: row.price,
    originalPrice: row.original_price ?? undefined,
    images: JSON.parse(row.images || "[]"),
    description: row.description,
    sizes: JSON.parse(row.sizes || "[]"),
    specifications: JSON.parse(row.specifications || "[]"),
    category: row.category,
    rating: row.rating,
    reviewsCount: row.reviews_count,
  };
}

function parseOrder(row) {
  return {
    id: row.id,
    customer: row.customer,
    phone: row.phone,
    city: row.city,
    address: row.address,
    total: row.total,
    status: row.status,
    date: row.date,
    items: JSON.parse(row.items || "[]"),
  };
}

function parseBand(row) {
  return {
    id: row.id,
    name: row.name,
    image: row.image,
  };
}

const products = {
  getAll() {
    return getDb()
      .prepare("SELECT * FROM products ORDER BY sort_order ASC, name ASC")
      .all()
      .map(parseProduct);
  },
  create(product) {
    const dbi = getDb();
    dbi.prepare(`
      INSERT INTO products (id, name, band, price, original_price, images, description, sizes, specifications, category, rating, reviews_count, sort_order)
      VALUES (@id, @name, @band, @price, @originalPrice, @images, @description, @sizes, @specifications, @category, @rating, @reviewsCount, 0)
    `).run({
      id: String(product.id),
      name: product.name || "",
      band: product.band || "",
      price: product.price || 0,
      originalPrice: product.originalPrice ?? null,
      images: JSON.stringify(product.images || []),
      description: product.description || "",
      sizes: JSON.stringify(product.sizes || []),
      specifications: JSON.stringify(product.specifications || []),
      category: product.category || "",
      rating: product.rating || 0,
      reviewsCount: product.reviewsCount || 0,
    });
    return products.getAll();
  },
  update(product) {
    getDb().prepare(`
      UPDATE products SET
        name = @name, band = @band, price = @price, original_price = @originalPrice,
        images = @images, description = @description, sizes = @sizes,
        specifications = @specifications, category = @category,
        rating = @rating, reviews_count = @reviewsCount
      WHERE id = @id
    `).run({
      id: String(product.id),
      name: product.name || "",
      band: product.band || "",
      price: product.price || 0,
      originalPrice: product.originalPrice ?? null,
      images: JSON.stringify(product.images || []),
      description: product.description || "",
      sizes: JSON.stringify(product.sizes || []),
      specifications: JSON.stringify(product.specifications || []),
      category: product.category || "",
      rating: product.rating || 0,
      reviewsCount: product.reviewsCount || 0,
    });
    return products.getAll();
  },
  delete(id) {
    getDb().prepare("DELETE FROM products WHERE id = ?").run(String(id));
    return products.getAll();
  },
  reorder(list) {
    const dbi = getDb();
    const stmt = dbi.prepare("UPDATE products SET sort_order = ? WHERE id = ?");
    const tx = dbi.transaction((rows) => {
      rows.forEach((p, i) => stmt.run(i, String(p.id)));
    });
    tx(list);
    return products.getAll();
  },
};

const orders = {
  getAll() {
    return getDb()
      .prepare("SELECT * FROM orders ORDER BY date DESC, id DESC")
      .all()
      .map(parseOrder);
  },
  create(order) {
    getDb().prepare(`
      INSERT INTO orders (id, customer, phone, city, address, total, status, date, items)
      VALUES (@id, @customer, @phone, @city, @address, @total, @status, @date, @items)
    `).run({
      id: String(order.id),
      customer: order.customer || "",
      phone: order.phone || "",
      city: order.city || "",
      address: order.address || "",
      total: order.total || 0,
      status: order.status || "pending",
      date: order.date || new Date().toISOString().split("T")[0],
      items: JSON.stringify(order.items || []),
    });
    return orders.getAll();
  },
  update(order) {
    getDb().prepare(`
      UPDATE orders SET
        customer = @customer, phone = @phone, city = @city, address = @address,
        total = @total, status = @status, date = @date, items = @items
      WHERE id = @id
    `).run({
      id: String(order.id),
      customer: order.customer || "",
      phone: order.phone || "",
      city: order.city || "",
      address: order.address || "",
      total: order.total || 0,
      status: order.status || "pending",
      date: order.date || "",
      items: JSON.stringify(order.items || []),
    });
    return orders.getAll();
  },
  delete(id) {
    getDb().prepare("DELETE FROM orders WHERE id = ?").run(String(id));
    return orders.getAll();
  },
};

const bands = {
  getAll() {
    return getDb()
      .prepare("SELECT * FROM bands ORDER BY sort_order ASC, name ASC")
      .all()
      .map(parseBand);
  },
  saveAll(list) {
    const dbi = getDb();
    const tx = dbi.transaction((rows) => {
      dbi.prepare("DELETE FROM bands").run();
      const insert = dbi.prepare("INSERT INTO bands (id, name, image, sort_order) VALUES (?, ?, ?, ?)");
      rows.forEach((b, i) => insert.run(String(b.id), b.name || "", b.image || "", i));
    });
    tx(list);
    return bands.getAll();
  },
};

const settingsStore = {
  getAll() {
    const rows = getDb().prepare("SELECT key, value FROM settings").all();
    const result = {};
    rows.forEach((row) => {
      try {
        result[row.key] = JSON.parse(row.value);
      } catch {
        result[row.key] = row.value;
      }
    });
    return result;
  },
  saveAll(obj) {
    const dbi = getDb();
    const tx = dbi.transaction((data) => {
      dbi.prepare("DELETE FROM settings").run();
      const insert = dbi.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
      Object.entries(data).forEach(([key, value]) => {
        insert.run(key, JSON.stringify(value));
      });
    });
    tx(obj);
    return settingsStore.getAll();
  },
};

const visits = {
  getAll() {
    return getDb()
      .prepare("SELECT * FROM visits ORDER BY timestamp DESC LIMIT 1500")
      .all()
      .map((row) => ({
        id: row.id,
        timestamp: row.timestamp,
        city: row.city,
        browser: row.browser,
        os: row.os,
        ref: row.ref,
        path: row.path,
      }));
  },
  create(visit) {
    const dbi = getDb();
    dbi.prepare(`
      INSERT INTO visits (id, timestamp, city, browser, os, ref, path)
      VALUES (@id, @timestamp, @city, @browser, @os, @ref, @path)
    `).run(visit);
    const count = dbi.prepare("SELECT COUNT(*) AS c FROM visits").get().c;
    if (count > 1500) {
      dbi.prepare(`
        DELETE FROM visits WHERE id NOT IN (
          SELECT id FROM visits ORDER BY timestamp DESC LIMIT 1500
        )
      `).run();
    }
    return visit;
  },
  delete(id) {
    getDb().prepare("DELETE FROM visits WHERE id = ?").run(String(id));
    return visits.getAll();
  },
  clear() {
    getDb().prepare("DELETE FROM visits").run();
    return [];
  },
};

module.exports = {
  getDb,
  DB_PATH,
  products,
  orders,
  bands,
  settings: settingsStore,
  visits,
};
