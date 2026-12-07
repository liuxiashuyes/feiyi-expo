/**
 * 管理端截图脚本（用于 UI 自检与答辩材料）
 * 运行：node scripts/screenshots.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.ADMIN_BASE || 'http://127.0.0.1:5173';
const OUT = path.resolve('docs/qa/screens');
fs.mkdirSync(OUT, { recursive: true });

const errors = [];

const browser = await chromium.launch({
  headless: true,
  args: ['--no-proxy-server', '--disable-lcd-text'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));
page.on('requestfailed', (req) => errors.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`));

async function shot(name) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
  console.log(`saved ${name}.png`);
}

await page.goto(`${BASE}/#/login`, { waitUntil: 'networkidle' });
await shot('01-login');

await page.getByRole('button', { name: '登录' }).click();
await page.waitForSelector('.stat-value', { timeout: 15000 });
await shot('02-dashboard');

const routes = [
  ['items', '03-items'],
  ['media', '04-media'],
  ['timeline', '05-timeline'],
  ['craft', '06-craft'],
  ['inheritors', '07-inheritors'],
  ['articles', '08-articles'],
  ['messages', '09-messages'],
  ['settings', '10-settings'],
];

for (const [route, name] of routes) {
  await page.goto(`${BASE}/#/${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`saved ${name}.png`);
}

await browser.close();

fs.writeFileSync(path.join(OUT, 'console-errors.txt'), errors.join('\n') || 'NONE', 'utf8');
console.log(`\nconsole errors: ${errors.length}`);
errors.slice(0, 20).forEach((e) => console.log('  ' + e));
