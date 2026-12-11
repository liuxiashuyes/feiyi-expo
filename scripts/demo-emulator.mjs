#!/usr/bin/env node
/**
 * 一键恢复「手机模拟器演示环境」
 *
 * 解决的问题：模拟器每次重启后 adb reverse 端口映射会失效，
 * 且部署服务（server/app.js）与 MySQL 可能没有运行，导致模拟器里白屏/ERR_EMPTY_RESPONSE。
 *
 * 执行链：MySQL -> 3000 服务 -> 雷电实例 -> adb reverse -> 打开首页
 *
 * 用法：node scripts/demo-emulator.mjs
 *       或双击 scripts/demo-emulator.cmd
 */
import { execFileSync, execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DEVICE = '127.0.0.1:5555';
const ENTRY = 'http://127.0.0.1:3000/';
const ROUTES = {
  home: '',
  gallery: '#/pages/gallery/index',
  timeline: '#/pages/timeline/index',
  guide: '#/pages/guide/index',
  mine: '#/pages/mine/index',
};
const page = process.argv[2] || 'home';

const log = (m) => console.log(`[demo] ${m}`);

/** 雷电安装目录探测：优先环境变量 LD_HOME */
function findLDHome() {
  const candidates = [
    process.env.LD_HOME,
    'D:\\leidian\\LDPlayer14',
    'D:\\leidian\\LDPlayer9',
    'C:\\LDPlayer\\LDPlayer14',
    'C:\\LDPlayer\\LDPlayer9',
    'E:\\LDPlayer9',
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'ldconsole.exe'))) return dir;
  }
  throw new Error('未找到雷电模拟器，请设置环境变量 LD_HOME 指向安装目录');
}

const LD_HOME = findLDHome();
const ADB = path.join(LD_HOME, 'adb.exe');
const CONSOLE = path.join(LD_HOME, 'ldconsole.exe');
const sh = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();

/** 1. 部署服务：3000 未监听则拉起 MySQL 与 Express */
async function ensureServer() {
  const alive = await fetch(`${ENTRY}health`, { signal: AbortSignal.timeout(2500) })
    .then((r) => r.ok)
    .catch(() => false);
  if (alive) return log('服务已在 3000 运行');

  try {
    execSync('schtasks /Run /TN "MySQL84"', { stdio: 'ignore' });
    log('已触发 MySQL84 计划任务');
  } catch {
    log('MySQL84 计划任务触发失败，若接口报 503 请手动启动 MySQL');
  }

  const child = spawn(process.execPath, ['app.js'], {
    cwd: path.join(ROOT, 'server'),
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  log(`已启动 server（pid ${child.pid}）`);

  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const ok = await fetch(`${ENTRY}health`, { signal: AbortSignal.timeout(1500) })
      .then((r) => r.ok)
      .catch(() => false);
    if (ok) return log('服务就绪');
  }
  throw new Error('server 启动后 20s 内未通过 /health 检查');
}

/** 2. 模拟器：离线则启动实例 0 并等待开机完成 */
function adb(args) {
  return sh(ADB, args);
}

function deviceOnline() {
  try {
    return adb(['devices']).includes(`${DEVICE}\tdevice`);
  } catch {
    return false;
  }
}

async function ensureEmulator() {
  if (!deviceOnline()) {
    log('模拟器未运行，正在启动实例 0');
    try {
      sh(CONSOLE, ['launch', '--index', '0']);
    } catch (e) {
      throw new Error(`启动雷电失败：${e.message}`);
    }
    adb(['connect', DEVICE]);
    let booted = false;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        if (adb(['-s', DEVICE, 'shell', 'getprop', 'sys.boot_completed']) === '1') {
          booted = true;
          break;
        }
      } catch {
        adb(['connect', DEVICE]);
      }
    }
    if (!booted) throw new Error('模拟器 90s 内未完成开机');
    log('模拟器已开机');
  } else {
    log('模拟器在线');
  }
}

/** 3. 端口映射 + 打开页面 */
function bindAndOpen() {
  adb(['-s', DEVICE, 'reverse', 'tcp:3000', 'tcp:3000']);
  log('已建立 adb reverse：设备 127.0.0.1:3000 -> 宿主 3000');

  const target = ENTRY + (ROUTES[page] ?? '');
  adb(['-s', DEVICE, 'shell', 'am', 'force-stop', 'com.android.browser']);
  adb([
    '-s', DEVICE, 'shell', 'am', 'start',
    '-a', 'android.intent.action.VIEW',
    '-d', target,
  ]);
  log(`已在模拟器浏览器打开：${target}`);
}

await ensureServer();
await ensureEmulator();
bindAndOpen();
log('演示环境就绪。可选页面参数：home | gallery | timeline | guide | mine');
