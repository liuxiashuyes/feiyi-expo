const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const http = require('http');

const DIR = path.resolve(__dirname, '..', 'assets', 'dh');
const FRAMES = path.join(DIR, 'frames');
const MIME = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg' };

function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(DIR) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

(async () => {
  const test = process.argv.includes('--test');
  if (!fs.existsSync(FRAMES)) fs.mkdirSync(FRAMES, { recursive: true });

  const { srv, port } = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error') console.log('PAGE ERR:', m.text()); });
  page.on('pageerror', e => console.log('PAGE EXC:', e.message));

  await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  const info = await page.evaluate(() => window.__info);
  console.log('video info', info);

  if (test) {
    const ts = [0.5, 2.90, 9.0, 44.0];
    for (let i = 0; i < ts.length; i++) {
      await page.evaluate(t => window.renderFrame(t), ts[i]);
      await page.screenshot({ path: path.join(DIR, `test_${i}.png`) });
      console.log('frame', ts[i]);
    }
  } else {
    const total = info.frames;
    for (let f = 0; f < total; f++) {
      await page.evaluate(t => window.renderFrame(t), f / info.fps);
      await page.screenshot({
        path: path.join(FRAMES, `f${String(f).padStart(5, '0')}.jpg`),
        type: 'jpeg', quality: 94
      });
      if (f % 200 === 0) console.log(`${f}/${total}`);
    }
    console.log('done', total);
  }
  await browser.close();
  srv.close();
})();
