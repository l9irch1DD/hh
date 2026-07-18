const https = require('https');
const fs = require('fs');

function fetchUrl(url, savePath) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://019e4320-bb3b-7f90-b057-9a1dfb4eeea9.arena.site/',
        'Sec-Fetch-Dest': 'iframe',
        'Sec-Fetch-Mode': 'navigate',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      }
    };

    https.get(url, options, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to get URL ${url}: ${res.statusCode}`));
        return;
      }
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        fs.writeFileSync(savePath, data);
        console.log(`Successfully restored ${savePath} (${data.length} bytes)`);
        resolve();
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function main() {
  try {
    console.log('Restoring clean seed HTML files from live site...');
    await fetchUrl('https://019e4320-bb3b-7f90-b057-9a1dfb4eeea9.arena.site/', 'index.html');
    await fetchUrl('https://019e4320-bb3b-7f90-b057-9a1dfb4eeea9.arena.site/?embed=true', 'src/fetched-embed.html');
    console.log('Restoration completed successfully.');
  } catch (e) {
    console.error('Failed to restore from web:', e.message);
    process.exit(1);
  }
}

main();
