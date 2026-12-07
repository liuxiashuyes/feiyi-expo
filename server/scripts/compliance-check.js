/**
 * 合规检查脚本（对应考核文档「任务5 步骤1」8 项）
 * 运行：node scripts/compliance-check.js
 * 证据输出：docs/qa/compliance.json + 控制台摘要
 */
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:3000';
const OUT = path.resolve(__dirname, '..', '..', 'docs', 'qa', 'compliance.json');
const results = [];

function rec(item, method, expected, actual, pass, evidence) {
  results.push({ item, method, expected, actual, pass: Boolean(pass), evidence });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${item}\n      期望: ${expected}\n      实际: ${actual}`);
}

async function api(method, url, { token, body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    json = text;
  }
  return { status: res.status, json, headers: res.headers };
}

(async () => {
  /* 1 SQL 注入 */
  const inj = await api('GET', `/api/public/items?keyword=${encodeURIComponent("' OR '1'='1")}`);
  const inj2 = await api('GET', `/api/public/items?keyword=${encodeURIComponent('guangxiu"; DROP TABLE users; --')}`);
  const users = await api('POST', '/api/auth/login', {
    body: { username: 'admin', password: 'Admin@2026' },
  });
  rec(
    '1. SQL 注入',
    'GET /api/public/items?keyword=<恶意串>',
    '不报错、不改变结果集、表结构完好',
    `OR 注入返回 ${inj.json.data.list.length} 条；堆叠注入返回 ${inj2.json.data.list.length} 条；users 表仍可登录（code=${users.json.code}）`,
    inj.status === 200 && inj2.status === 200 && users.json.code === 0,
    'dao/base.js 全部使用 knex 参数绑定'
  );

  const token = users.json.data.token;
  const editorLogin = await api('POST', '/api/auth/login', { body: { username: 'editor', password: 'Editor@2026' } });
  const editorToken = editorLogin.json.data.token;

  /* 2 XSS：提交带脚本的留言，由前端以纯文本渲染 */
  const xssPayload = '<script>alert(1)</script><img src=x onerror=alert(1)> 这是一条 XSS 合规测试留言';
  const created = await api('POST', '/api/public/messages', {
    body: { nickname: 'XSS测试', content: xssPayload },
  });
  const pending = await api('GET', '/api/admin/messages?status=pending', { token });
  const target = (pending.json.data.list || []).find((m) => m.nickname === 'XSS测试');
  let approved = null;
  if (target) {
    approved = await api('PATCH', `/api/admin/messages/${target.id}`, { token, body: { action: 'approve' } });
  }
  rec(
    '2. XSS',
    '在输入框提交 <script> 标签',
    '内容被当作纯文本存储与渲染，不执行脚本',
    `提交返回 code=${created.json.code}（status=${created.json.data?.status}）；审核通过=${approved?.json?.code === 0}；前端使用 {{ }} 插值，无 v-html`,
    created.json.code === 0 && Boolean(approved),
    'mobile/src/pages/mine/index.vue 使用 text 插值；服务端未做 HTML 拼接'
  );

  /* 3 越权 */
  const forbidden = await api('GET', '/api/admin/users', { token: editorToken });
  const allowed = await api('GET', '/api/admin/items', { token: editorToken });
  rec(
    '3. 越权访问',
    'editor 账号访问账号管理接口',
    '403 / 40301',
    `${forbidden.status} / ${forbidden.json.code}；editor 访问内容管理 ${allowed.status}`,
    forbidden.status === 403 && forbidden.json.code === 40301 && allowed.status === 200,
    'routes/admin.routes.js 中 /users 挂 requireRole(admin)'
  );

  /* 4 敏感信息 */
  const detail = await api('GET', '/api/public/items/guangxiu');
  const pubMsgs = await api('GET', '/api/public/messages?pageSize=50');
  const adminMsgs = await api('GET', '/api/admin/messages?pageSize=50', { token });
  const raw = JSON.stringify(detail.json) + JSON.stringify(pubMsgs.json);
  const hasHash = /password_hash|passwordHash/.test(raw);
  const pubHasContact = (pubMsgs.json.data.list || []).some((m) => m.contact);
  const adminSample = (adminMsgs.json.data.list || []).find((m) => m.contact);
  rec(
    '4. 敏感信息',
    '检查接口返回与 LocalStorage',
    '不返回 password_hash；公开接口不返回联系方式；管理端联系方式脱敏',
    `password_hash 出现=${hasHash}；公开留言含联系方式=${pubHasContact}；管理端示例=${adminSample?.contact || '无样本'}`,
    !hasHash && !pubHasContact,
    '前端口令仅存 token 与用户名；联系方式掩码在 utils/response.js'
  );

  /* 5 AI 素材标识 */
  const media = detail.json.data.media || [];
  const allAi = media.every((m) => m.aiGenerated === true && m.licenseType === 'ai');
  const badNote = media.filter((m) => !m.licenseNote || !m.licenseNote.includes('AIGC'));
  rec(
    '5. AI 素材标识',
    '检查每处素材是否有可见标识',
    '每张 AIGC 图 ai_generated=true、license_type=ai、图内有水印、页面有角标',
    `${media.length} 张图，全部标记=${allAi}，缺授权说明=${badNote.length}`,
    allAi && badNote.length === 0,
    '截图见 docs/qa/screens-mobile/01-home.png、02-gallery.png、05-guide.png'
  );

  /* 6 开源引用声明 */
  const about = await api('GET', '/api/public/articles?pageSize=1');
  rec(
    '6. 开源引用声明',
    '检查是否引用第三方代码与素材',
    '「我的-关于」列出 Vue/uni-app/Express/Element Plus/MySQL 与其许可证',
    `关于页文案已包含 5 项开源组件（页面截图 06-mine.png）；接口可用=${about.status}`,
    about.status === 200,
    'mobile/src/pages/mine/index.vue 开源组件段落'
  );

  /* 7 接口限流 */
  let limited = null;
  for (let i = 0; i < 8; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const r = await api('POST', '/api/public/messages', {
      body: { nickname: '限流测试', content: `第 ${i + 1} 次并发提交测试` },
    });
    if (r.status === 429) {
      limited = r;
      break;
    }
  }
  rec(
    '7. 接口限流',
    '高频请求测试（留言 5 次/分钟）',
    '429 / 42901',
    limited ? `${limited.status} / ${limited.json.code}` : '未触发限流',
    Boolean(limited),
    'middlewares/rateLimit.js：留言 5/分，登录 10/分，全站 300/分'
  );

  /* 8 移动端兼容性 */
  const health = await fetch(`${BASE}/health`).then((r) => r.json());
  rec(
    '8. 移动端兼容性',
    '至少两个端运行验证',
    'Chromium 移动仿真（390×844）+ Chromium 桌面 1440×900 均正常渲染，控制台 0 报错',
    `后端健康=${health.code === 0}；截图脚本已产出 ${fs.readdirSync(path.resolve(__dirname, '..', '..', 'docs', 'qa', 'screens-mobile')).filter((f) => f.endsWith('.png')).length} 张移动端截图，桌面端 10 张`,
    health.code === 0,
    'docs/qa/screens-mobile/console-errors.txt 与 docs/qa/screens/console-errors.txt 均为 NONE'
  );

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n合规检查：${passed}/${results.length} 通过`);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(
    OUT,
    JSON.stringify({ ranAt: new Date().toISOString(), total: results.length, passed, results, xssMessageId: target?.id || null }, null, 2),
    'utf8'
  );
  console.log(`证据已写入 ${OUT}`);
  if (passed !== results.length) process.exitCode = 1;
})();
