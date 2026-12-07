/**
 * 移动端 H5 截图（iPhone 尺寸）
 * 运行：node scripts/screenshots-mobile.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.MOBILE_BASE || 'http://127.0.0.1:5174';
const OUT = path.resolve('docs/qa/screens-mobile');
fs.mkdirSync(OUT, { recursive: true });

const errors = [];

const browser = await chromium.launch({ headless: true, args: ['--no-proxy-server'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const page = await context.newPage();

page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));

const pages = [
  ['pages/index/index', '01-home', 1400],
  ['pages/gallery/index', '02-gallery', 1200],
  ['pages/timeline/index', '03-timeline', 1200],
  ['pages/craft/index', '04-craft', 1000],
  ['pages/guide/index', '05-guide', 1400],
  ['pages/mine/index', '06-mine', 1200],
  ['pages/detail/index?id=1', '07-detail', 1200],
];

for (const [route, name, wait] of pages) {
  await page.goto(`${BASE}/#/${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`saved ${name}.png`);
}

await browser.close();
fs.writeFileSync(path.join(OUT, 'console-errors.txt'), errors.join('\n') || 'NONE', 'utf8');
console.log(`\nconsole errors: ${errors.length}`);
errors.slice(0, 15).forEach((e) => console.log('  ' + e));
