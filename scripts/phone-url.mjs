#!/usr/bin/env node
/**
 * 打印手机端当前可用的访问地址。
 *
 * 背景：手机必须用「电脑的局域网 IP」访问，不能用 127.0.0.1（那是手机自己）。
 * 而电脑换网络（以太网 / 家宽 WiFi / 手机热点）后这个 IP 会变，
 * 每次手查 ipconfig 再拼地址很容易出错，所以用它一条命令出结果。
 *
 * 用法：
 *   node scripts/phone-url.mjs
 */
import os from 'node:os';
import net from 'node:net';
import { execSync } from 'node:child_process';

const PORT = Number(process.env.PORT || 3000);

// 这些网卡的地址手机永远连不上，必须排除：
// Radmin / 各类 VPN、虚拟网卡、蓝牙、WSL、Docker、Hyper-V 虚拟交换机等。
const VIRTUAL_IF = /radmin|vpn|loopback|vmware|virtualbox|hyper-?v|vethernet|tap|tun|bluetooth|docker|wsl|teredo|isatap/i;
// Radmin VPN 默认网段（26.0.0.0/8），即使网卡名没命中关键字也一并排除
const VIRTUAL_CIDR = /^26\./;

/** 取当前默认路由所在网卡名 —— 也就是实际上网用的那块网卡 */
function defaultRouteAlias() {
  try {
    return execSync(
      'powershell -NoProfile -Command "(Get-NetRoute -DestinationPrefix 0.0.0.0/0 | Sort-Object RouteMetric | Select-Object -First 1).InterfaceAlias"',
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000 }
    ).trim();
  } catch {
    return '';
  }
}

/** 探测本机端口是否在监听（用回环地址测，代表服务是否已启动） */
function probePort(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    const done = (ok) => {
      sock.destroy();
      resolve(ok);
    };
    sock.setTimeout(1200);
    sock.once('connect', () => done(true));
    sock.once('timeout', () => done(false));
    sock.once('error', () => done(false));
    sock.connect(port, host);
  });
}

const routeAlias = defaultRouteAlias();
const all = [];

for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
  for (const a of addrs || []) {
    if (a.family !== 'IPv4' || a.internal) continue;
    if (a.address.startsWith('169.254.')) continue; // APIPA 自动私有地址，无网关，手机连不上
    all.push({
      name,
      ip: a.address,
      virtual: VIRTUAL_IF.test(name) || VIRTUAL_CIDR.test(a.address),
      isActive: Boolean(routeAlias) && name === routeAlias,
    });
  }
}

const usable = all.filter((c) => !c.virtual).sort((x, y) => Number(y.isActive) - Number(x.isActive));
const picked = usable[0];
const serverUp = await probePort(PORT);

const line = '-'.repeat(54);
console.log('\n' + line);

if (!picked) {
  console.log('未找到可用的局域网地址。');
  console.log('请确认电脑已连上 WiFi 或手机热点，再重新运行本脚本。');
  console.log(line + '\n');
  process.exit(1);
}

console.log(`当前上网网卡：${picked.name}${picked.isActive ? '（默认路由）' : ''}`);
console.log(`后端状态：${serverUp ? `已在 ${PORT} 端口监听` : `未启动 —— 3000 端口无响应`}`);
console.log(line);
console.log('手机浏览器打开（电脑和手机必须在同一个 WiFi / 同一个热点下）：');
console.log('');
console.log(`  首页     http://${picked.ip}:${PORT}/`);
console.log(`  听讲解   http://${picked.ip}:${PORT}/#/pages/guide/index`);
console.log(`  管理端   http://${picked.ip}:${PORT}/admin/`);
console.log('');
console.log('电脑本机自测：');
console.log(`  http://127.0.0.1:${PORT}/`);
console.log(line);

if (all.some((c) => c.virtual)) {
  console.log('已排除以下地址（手机连不上，别用它们）：');
  for (const c of all.filter((v) => v.virtual)) console.log(`  ${c.name.padEnd(22)} ${c.ip}`);
  console.log(line);
}

if (!serverUp) {
  console.log('后端没启动，先执行：');
  console.log('  cd server && npm run dev');
  console.log(line);
}

console.log(`提示：当前 IP 由 DHCP 分配，换网络后会变，届时重跑本命令即可。\n`);
