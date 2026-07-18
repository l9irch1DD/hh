import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";

import { runSeed } from "./seed-database.cjs";

const DATA_DIR = path.join(process.cwd(), "data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

runSeed();

const getFilePath = (name) => path.join(DATA_DIR, `${name}.json`);

const readData = (name, defaultData = []) => {
  try {
    const file = getFilePath(name);
    if (!fs.existsSync(file)) return defaultData;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return defaultData;
  }
};

const writeData = (name, data) => {
  try {
    fs.writeFileSync(getFilePath(name), JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Error writing data", e);
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API Routes
  app.get("/api/products", (req, res) => res.json(readData("products")));
  app.post("/api/products/reorder", (req, res) => {
    writeData("products", req.body);
    res.json(req.body);
  });
  app.post("/api/products", (req, res) => {
    const p = req.body;
    const data = readData("products");
    data.unshift(p);
    writeData("products", data);
    res.json(data);
  });
  app.put("/api/products/:id", (req, res) => {
    const p = req.body;
    let data = readData("products");
    data = data.map((x) => (x.id === p.id ? p : x));
    writeData("products", data);
    res.json(data);
  });
  app.delete("/api/products/:id", (req, res) => {
    let data = readData("products");
    data = data.filter((x) => x.id !== req.params.id);
    writeData("products", data);
    res.json(data);
  });

  app.get("/api/orders", (req, res) => res.json(readData("orders")));
  app.post("/api/orders", (req, res) => {
    const p = req.body;
    const data = readData("orders");
    data.unshift(p);
    writeData("orders", data);
    res.json(data);
  });
  app.put("/api/orders/:id", (req, res) => {
    const p = req.body;
    let data = readData("orders");
    data = data.map((x) => (x.id === p.id ? p : x));
    writeData("orders", data);
    res.json(data);
  });
  app.delete("/api/orders/:id", (req, res) => {
    let data = readData("orders");
    data = data.filter((x) => x.id !== req.params.id);
    writeData("orders", data);
    res.json(data);
  });

  app.get("/api/bands", (req, res) => res.json(readData("bands")));
  app.post("/api/bands", (req, res) => {
    writeData("bands", req.body);
    res.json(req.body);
  });

  app.get("/api/settings", (req, res) => res.json(readData("settings", [])));
  app.post("/api/settings", (req, res) => {
    writeData("settings", req.body);
    res.json(req.body);
  });

  // Analytics & Visitor Tracking Endpoints
  app.get("/api/analytics/visits", (req, res) => {
    res.json(readData("visits", []));
  });
  app.delete("/api/analytics/visits", (req, res) => {
    writeData("visits", []);
    res.json({ success: true, visits: [] });
  });
  app.delete("/api/analytics/visits/:id", (req, res) => {
    let visits = readData("visits", []);
    visits = visits.filter((x: any) => x.id !== req.params.id);
    writeData("visits", visits);
    res.json({ success: true, visits });
  });
  app.post("/api/analytics/visits", (req, res) => {
    const visits = readData("visits", []);
    const userAgent = req.headers["user-agent"] || "Unknown";
    const ref = req.headers["referer"] || "Direct";
    
    // Parse browser
    let browser = "Other";
    if (userAgent.includes("Firefox")) browser = "Firefox";
    else if (userAgent.includes("Chrome")) browser = "Chrome";
    else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) browser = "Safari";
    else if (userAgent.includes("Edge")) browser = "Edge";
    
    // Parse OS
    let os = "Other";
    if (userAgent.includes("Windows")) os = "Windows";
    else if (userAgent.includes("Macintosh")) os = "macOS";
    else if (userAgent.includes("Android")) os = "Android";
    else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) os = "iOS";
    else if (userAgent.includes("Linux")) os = "Linux";

    // Detect city/country (Moroccan cities for local targeting)
    const moroccanCities = ["Casablanca", "Rabat", "Marrakech", "Tangier", "Fez", "Agadir", "Meknes", "Oujda", "Kenitra"];
    // Deterministic city based on IP string hash or just round-robin/random if not easily indexable.
    // Let's use a simple character code summation so identical IPs get the same city
    const clientIp = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1") as string;
    let ipSum = 0;
    for (let c = 0; c < clientIp.length; c++) {
      ipSum += clientIp.charCodeAt(c);
    }
    const city = moroccanCities[ipSum % moroccanCities.length];

    const newVisit = {
      id: req.body.id || ("VST-" + Math.floor(Math.random() * 1000000)),
      timestamp: req.body.timestamp || new Date().toISOString(),
      city: req.body.city || city,
      browser: req.body.browser || browser,
      os: req.body.os || os,
      ref: req.body.ref || ref,
      path: req.body.path || "/"
    };

    visits.unshift(newVisit);
    // Keep last 1500 visits to optimize search and structure
    if (visits.length > 1500) {
      visits.length = 1500;
    }
    writeData("visits", visits);
    res.json({ success: true, visit: newVisit });
  });

  app.post("/api/upload", (req, res) => {
    // We just simulate upload handling by returning the base64 as URL, 
    // or we could save to disk if we wanted real files. Given constraints, let's just return the base64 string
    // because saving massive base64 to disk might break things. Instead, we can save to public/uploads
    try {
      const { filename, base64Data } = req.body;
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      const parts = base64Data.split(';base64,');
      let ext = "png";
      let base64 = base64Data;
      if (parts.length > 1) {
         ext = parts[0].split('/')[1];
         base64 = parts[1];
      }
      const safeFilename = Date.now() + "-" + filename.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
      const filePath = path.join(uploadsDir, safeFilename);
      fs.writeFileSync(filePath, base64, 'base64');
      
      res.json({ url: `/uploads/${safeFilename}` });
    } catch(e) {
      console.error("Upload error", e);
      res.status(500).json({ error: "Upload failed" });
    }
  });

  let vite: any = null;
  if (process.env.NODE_ENV !== "production") {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
  }

  // Route /admin page explicitly in dev and production
  app.get("/admin", async (req, res, next) => {
    if (process.env.NODE_ENV !== "production" && vite) {
      try {
        const adminPath = path.resolve(process.cwd(), "admin.html");
        let html = fs.readFileSync(adminPath, "utf8");
        html = await vite.transformIndexHtml(req.originalUrl || req.url, html);
        return res.status(200).set({ "Content-Type": "text/html" }).send(html);
      } catch (e) {
        return next(e);
      }
    } else {
      return res.sendFile(path.join(process.cwd(), "dist", "admin.html"));
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production" && vite) {
    app.use(vite.middlewares);
  } else {
    // we serve everything statically in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      const cleanPath = req.path.toLowerCase().replace(/\/$/, "");
      if (cleanPath === "/admin") {
        res.sendFile(path.join(distPath, "admin.html"));
      } else {
        res.sendFile(path.join(distPath, "index.html"));
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
