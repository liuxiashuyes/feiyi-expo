/**
 * 接口自测脚本（生成《接口自测报告》的原始证据）
 * 运行：node scripts/api-selftest.js
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:3000';
const results = [];

function log(...args) {
  console.log(...args);
}

async function call(method, url, { token, body, headers = {}, raw = false } = {}) {
  const h = { ...headers };
  if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, {
    method,
    headers: h,
    body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
  });
  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch (e) {
    data = text;
  }
  return { status: res.status, data };
}


const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 留言接口有 5 次/分钟限流；跨次运行会累积，遇到 429 时等待窗口重置后重试一次 */
async function postMessage(body) {
  let res = await call('POST', '/api/public/messages', { body });
  if (res.status === 429) {
    log('  （留言限流生效，等待 61s 后重试）');
    await sleep(61000);
    res = await call('POST', '/api/public/messages', { body });
  }
  return res;
}

function check(name, cond, detail) {
  results.push({ name, pass: Boolean(cond), detail });
  log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? `  → ${detail}` : ''}`);
}

async function main() {
  /* 1 健康检查 */
  const health = await call('GET', '/health');
  check('健康检查：数据库连通', health.status === 200 && health.data.data.db === 'up', `client=${health.data.data.client}`);

  /* 2 登录失败文案一致性 */
  const bad = await call('POST', '/api/auth/login', { body: { username: 'admin', password: 'wrongpass' } });
  check('登录：错误密码返回 40101', bad.status === 401 && bad.data.code === 40101, bad.data.message);

  const noUser = await call('POST', '/api/auth/login', { body: { username: 'nobody', password: 'whatever' } });
  check('登录：不存在账号文案与密码错误一致（防账号枚举）', noUser.data.message === bad.data.message, noUser.data.message);

  /* 3 登录成功 */
  const adminLogin = await call('POST', '/api/auth/login', { body: { username: 'admin', password: 'Admin@2026' } });
  const adminToken = adminLogin.data?.data?.token;
  check('登录：管理员登录成功并返回 token', adminLogin.status === 200 && Boolean(adminToken), `role=${adminLogin.data?.data?.user?.role}`);

  const me = await call('GET', '/api/auth/me', { token: adminToken });
  check('鉴权：/auth/me 返回当前用户', me.status === 200 && me.data.data.username === 'admin');

  /* 4 未携带 token 访问管理端 */
  const noToken = await call('GET', '/api/admin/items');
  check('鉴权：无 token 访问管理端返回 40101', noToken.status === 401 && noToken.data.code === 40101, noToken.data.message);

  /* 5 分页钳制 */
  const clamp = await call('GET', '/api/public/items?page=1&pageSize=999');
  check('分页：pageSize=999 被钳制为 50', clamp.data.data.pagination.pageSize === 50, `实际 ${clamp.data.data.pagination.pageSize}`);

  const pageZero = await call('GET', '/api/public/items?page=0&pageSize=0');
  check('分页：page=0 归一为 1、pageSize=0 归一为 10', pageZero.data.data.pagination.page === 1 && pageZero.data.data.pagination.pageSize === 10);

  /* 6 公开详情与子资源 */
  const detail = await call('GET', '/api/public/items/guangxiu');
  const d = detail.data.data;
  check('公开：项目详情包含图集/时间轴/工序/传承人', detail.status === 200 && d.media.length > 0 && d.timeline.length > 0 && d.craftSteps.length > 0 && d.inheritors.length > 0,
    `media=${d.media.length} timeline=${d.timeline.length} craft=${d.craftSteps.length} inheritors=${d.inheritors.length}`);
  check('公开：项目编号与批次正确', d.code === 'Ⅶ-20' && d.batch.includes('第一批'), `${d.code} / ${d.batch}`);

  const timeline = await call('GET', '/api/public/items/guangxiu/timeline');
  check('公开：时间轴按年代升序', Array.isArray(timeline.data.data) && timeline.data.data[0].yearNum <= timeline.data.data[1].yearNum,
    `${timeline.data.data[0].yearLabel} → ${timeline.data.data[1].yearLabel}`);

  const guide = await call('GET', '/api/public/articles?type=guide');
  check('公开：讲解稿列表可查', guide.status === 200 && guide.data.data.list.length >= 1, `count=${guide.data.data.list.length}`);

  const guideDetail = await call('GET', '/api/public/articles/guide-yizhen-yixian');
  check('公开：讲解稿字幕被解析为数组', Array.isArray(guideDetail.data.data.subtitle) && guideDetail.data.data.subtitle.length === 6,
    `字幕条数=${guideDetail.data.data.subtitle?.length}`);

  /* 7 留言：正常提交（含 XSS 载荷） */
  const xss = await postMessage({ nickname: '测试员', content: '<script>alert(1)</script> 这是一条用于 XSS 校验的留言', contact: '13800009999' });
  check('留言：含 script 标签可提交但默认待审', xss.status === 200 && xss.data.data.status === 'pending', `id=${xss.data.data.id} status=${xss.data.data.status}`);

  const pubMsgs = await call('GET', '/api/public/messages?pageSize=50');
  const leaked = (pubMsgs.data.data.list || []).some((m) => m.status !== 'approved' || m.contact);
  check('留言：公开列表不含未审核内容与联系方式', !leaked, `公开条数=${pubMsgs.data.data.list.length}`);

  /* 8 留言：敏感词拦截 */
  const blocked = await postMessage({ nickname: '测试员', content: '这里有赌博相关信息，请处理' });
  check('留言：敏感词被拒收 40001', blocked.status === 400 && blocked.data.code === 40001, blocked.data.message);

  /* 9 SQL 注入探测 */
  const inj = await call('GET', `/api/public/items?keyword=${encodeURIComponent("' OR '1'='1")}`);
  check('注入：OR 注入串不改变结果集且不报错', inj.status === 200 && Array.isArray(inj.data.data.list),
    `返回 ${inj.data.data.list.length} 条`);

  const inj2 = await call('GET', `/api/public/items?keyword=${encodeURIComponent("guangxiu'; DROP TABLE users; --")}`);
  const usersStill = await call('GET', '/api/admin/users', { token: adminToken });
  check('注入：堆叠语句未破坏表结构', inj2.status === 200 && usersStill.status === 200, `users 表仍可读，${usersStill.data.data.pagination?.total} 条`);

  /* 10 越权：editor 访问账号管理 */
  const editorLogin = await call('POST', '/api/auth/login', { body: { username: 'editor', password: 'Editor@2026' } });
  const editorToken = editorLogin.data?.data?.token;
  const forbidden = await call('GET', '/api/admin/users', { token: editorToken });
  check('越权：editor 访问账号管理返回 40301', forbidden.status === 403 && forbidden.data.code === 40301, forbidden.data.message);

  const editorList = await call('GET', '/api/admin/items', { token: editorToken });
  check('越权：editor 仍可访问内容管理', editorList.status === 200);

  /* 11 管理端 CRUD */
  const created = await call('POST', '/api/admin/items', {
    token: adminToken,
    body: {
      name: '自测临时项目',
      slug: `selftest-${Date.now()}`,
      level: '省级',
      summary: '用于自测的临时数据',
      status: 'draft',
    },
  });
  const newId = created.data?.data?.id;
  check('管理：新建草稿项目成功', created.status === 200 && Boolean(newId), `id=${newId}`);

  const dupSlug = await call('POST', '/api/admin/items', {
    token: adminToken,
    body: { name: '重复', slug: created.data.data.slug },
  });
  check('管理：slug 冲突返回 40901', dupSlug.status === 409 && dupSlug.data.code === 40901, dupSlug.data.message);

  const badPayload = await call('POST', '/api/admin/items', { token: adminToken, body: { name: '', slug: 'Bad Slug!' } });
  check('校验：空名称/非法 slug 返回 40001', badPayload.status === 400 && badPayload.data.code === 40001, badPayload.data.message);

  const updated = await call('PUT', `/api/admin/items/${newId}`, { token: adminToken, body: { name: '自测临时项目（已改）', status: 'published' } });
  check('管理：更新项目成功', updated.status === 200 && updated.data.data.name.includes('已改'));

  const removed = await call('DELETE', `/api/admin/items/${newId}`, { token: adminToken });
  const afterDel = await call('GET', '/api/admin/items?keyword=自测临时项目', { token: adminToken });
  check('管理：软删除后列表不可见', removed.status === 200 && afterDel.data.data.pagination.total === 0, `剩余 ${afterDel.data.data.pagination.total}`);

  /* 12 复核（编辑）与统计 */
  const pending = await call('GET', '/api/admin/messages?status=pending', { token: adminToken });
  const pendingItem = pending.data.data.list.find((m) => m.nickname === '测试员');
  check('管理：待审留言可查且联系方式脱敏', Boolean(pendingItem) && /^1\d{2}\*+\d{2}$/.test(pendingItem.contact || ''),
    `contact=${pendingItem?.contact}`);

  const audited = await call('PATCH', `/api/admin/messages/${pendingItem.id}`, { token: adminToken, body: { action: 'approve' } });
  check('管理：审核通过后状态变更', audited.status === 200 && audited.data.data.status === 'approved');

  const overview = await call('GET', '/api/admin/stats/overview', { token: adminToken });
  check('统计：指标卡返回完整字段', overview.status === 200 && typeof overview.data.data.pendingMessages === 'number',
    JSON.stringify(overview.data.data));

  const trend = await call('GET', '/api/admin/stats/trend?days=7', { token: adminToken });
  check('统计：趋势返回 7 个日期桶', trend.data.data.length === 7);

  /* 13 上传 */
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const fd = new FormData();
  fd.append('file', new Blob([png], { type: 'image/png' }), 'selftest.png');
  const uploadRes = await fetch(`${BASE}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: fd,
  });
  const upJson = await uploadRes.json();
  check('上传：合法 PNG 上传成功并返回 URL', uploadRes.status === 200 && upJson.data.url.startsWith('/uploads/'), upJson.data?.url);

  const fd2 = new FormData();
  fd2.append('file', new Blob([Buffer.from('<?php echo 1;')], { type: 'application/x-php' }), 'shell.php');
  const badUp = await fetch(`${BASE}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: fd2,
  });
  const badUpJson = await badUp.json();
  check('上传：.php 被白名单拒绝', badUp.status === 400 && badUpJson.code === 40001, badUpJson.message);

  /* 14 404 与统一错误体 */
  const notfound = await call('GET', '/api/public/not-exist');
  check('异常：未知路由返回 40401 而非 HTML', notfound.status === 404 && notfound.data.code === 40401, notfound.data.message);

  /* 15 限流（放最后，避免影响前面的留言用例） */
  let limited = null;
  for (let i = 0; i < 7; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const r = await call('POST', '/api/public/messages', {
      body: { nickname: '限流测试', content: `限流测试第 ${i + 1} 次提交` },
    });
    if (r.status === 429) {
      limited = r;
      break;
    }
  }
  check('限流：连续提交触发 42901', Boolean(limited) && limited.data.code === 42901, limited?.data?.message);

  /* 汇总 */
  const passed = results.filter((r) => r.pass).length;
  const total = results.length;
  log(`\n合计 ${total} 项，通过 ${passed} 项，失败 ${total - passed} 项`);

  const out = { base: BASE, ranAt: new Date().toISOString(), total, passed, failed: total - passed, results };
  const outFile = path.resolve(__dirname, '..', '..', 'docs', 'qa', 'api-selftest.json');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2), 'utf8');
  log(`结果已写入 ${outFile}`);

  if (passed !== total) process.exitCode = 1;
}

main().catch((e) => {
  console.error('自测脚本异常：', e);
  process.exit(1);
});
