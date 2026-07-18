const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function extractArray(content, varName) {
  // Look for varName=[
  const pattern = new RegExp(`\\b${varName}\\s*=\\s*\\[`);
  const match = content.match(pattern);
  if (!match) {
    console.log(`Could not find ${varName} match`);
    return null;
  }
  const startIndex = match.index + match[0].length - 1; // start at the '['
  let bracketCount = 0;
  let inString = false;
  let stringChar = null;
  let escape = false;

  for (let i = startIndex; i < content.length; i++) {
    const char = content[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }
    if (inString) {
      if (char === stringChar) {
        inString = false;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }
    if (char === '[') {
      bracketCount++;
    } else if (char === ']') {
      bracketCount--;
      if (bracketCount === 0) {
        return content.substring(startIndex, i + 1);
      }
    }
  }
  return null;
}

function extractObject(content, varName) {
  const pattern = new RegExp(`\\b${varName}\\s*=\\s*\\{`);
  const match = content.match(pattern);
  if (!match) {
    console.log(`Could not find ${varName} match`);
    return null;
  }
  const startIndex = match.index + match[0].length - 1; // start at the '{'
  let braceCount = 0;
  let inString = false;
  let stringChar = null;
  let escape = false;

  for (let i = startIndex; i < content.length; i++) {
    const char = content[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }
    if (inString) {
      if (char === stringChar) {
        inString = false;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      inString = true;
      stringChar = char;
      continue;
    }
    if (char === '{') {
      braceCount++;
    } else if (char === '}') {
      braceCount--;
      if (braceCount === 0) {
        return content.substring(startIndex, i + 1);
      }
    }
  }
  return null;
}

function runSeed() {
  const indexPath = path.join(__dirname, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error("index.html not found");
    return;
  }
  const indexContent = fs.readFileSync(indexPath, 'utf8');

  // 1. Extract Products (el)
  const productsStr = extractArray(indexContent, 'el');
  if (productsStr) {
    try {
      // Evaluate string securely as a JS literal to turn it into JSON
      const evalProducts = new Function(`return ${productsStr}`)();
      const targetPath = path.join(DATA_DIR, 'products.json');
      if (!fs.existsSync(targetPath) || fs.readFileSync(targetPath, 'utf8').trim() === '[]' || fs.readFileSync(targetPath, 'utf8').trim() === '') {
        fs.writeFileSync(targetPath, JSON.stringify(evalProducts, null, 2), 'utf8');
        console.log("Successfully seeded products.json");
      }
    } catch(e) {
      console.error("Error evaluating products", e);
    }
  }

  // 2. Extract Bands (ho)
  const bandsStr = extractArray(indexContent, 'ho');
  if (bandsStr) {
    try {
      const evalBands = new Function(`return ${bandsStr}`)();
      const targetPath = path.join(DATA_DIR, 'bands.json');
      if (!fs.existsSync(targetPath) || fs.readFileSync(targetPath, 'utf8').trim() === '[]' || fs.readFileSync(targetPath, 'utf8').trim() === '') {
        fs.writeFileSync(targetPath, JSON.stringify(evalBands, null, 2), 'utf8');
        console.log("Successfully seeded bands.json");
      }
    } catch(e) {
      console.error("Error evaluating bands", e);
    }
  }

  // 3. Extract Settings (window.siteSettings)
  const settingsStr = extractObject(indexContent, 'window.siteSettings');
  if (settingsStr) {
    try {
      const evalSettings = new Function(`return ${settingsStr}`)();
      const targetPath = path.join(DATA_DIR, 'settings.json');
      if (!fs.existsSync(targetPath) || fs.readFileSync(targetPath, 'utf8').trim() === '{}' || fs.readFileSync(targetPath, 'utf8').trim() === '[]' || fs.readFileSync(targetPath, 'utf8').trim() === '') {
        fs.writeFileSync(targetPath, JSON.stringify(evalSettings, null, 2), 'utf8');
        console.log("Successfully seeded settings.json");
      }
    } catch(e) {
      console.error("Error evaluating settings", e);
    }
  }

  // 4. Default Seed Orders
  const targetOrdersPath = path.join(DATA_DIR, 'orders.json');
  if (!fs.existsSync(targetOrdersPath) || fs.readFileSync(targetOrdersPath, 'utf8').trim() === '[]' || fs.readFileSync(targetOrdersPath, 'utf8').trim() === '') {
    const seedOrders = [
      {id:'ORD-7721',customer:'Ahmed Mansouri',total:498,status:'delivered',date:'2024-03-20',city:'Casablanca',items:[{name:'Metallica Master of Puppets Tee',quantity:2,size:'M',price:249,image:'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&q=80'}]},
      {id:'ORD-7722',customer:'Yassine Bennani',total:249,status:'shipped',date:'2024-03-21',city:'Rabat',items:[{name:'Iron Maiden Killers Tee',quantity:1,size:'L',price:249,image:'https://images.unsplash.com/photo-1549490349-8643362247b5?w=400&h=400&fit=crop'}]},
      {id:'ORD-7723',customer:'Sara Lahlou',total:747,status:'pending',date:'2024-03-22',city:'Marrakech',items:[{name:'Ride the Lightning Vintage Graphic',quantity:3,size:'S',price:249,image:'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&q=80'}]}
    ];
    fs.writeFileSync(targetOrdersPath, JSON.stringify(seedOrders, null, 2), 'utf8');
    console.log("Successfully seeded orders.json");
  }
}

module.exports = { runSeed };

if (require.main === module) {
  runSeed();
}
