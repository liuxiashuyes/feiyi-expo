/**
 * 采集真实请求/响应样例，用于《接口文档》与《接口自测报告》引用。
 * 输出为 Markdown 片段，token 做脱敏。
 */
const BASE = 'http://localhost:3000';

async function call(method, url, { token, body } = {}) {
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
  return { status: res.status, json };
}

function block(title, req, res, pick) {
  const body = pick ? pick(res.json) : res.json;
  return `\n#### ${title}\n\n\`\`\`http\n${req}\n\`\`\`\n\n\`\`\`json\n${JSON.stringify(body, null, 2)}\n\`\`\`\n`;
}

(async () => {
  let out = '';

  const login = await call('POST', '/api/auth/login', { body: { username: 'admin', password: 'Admin@2026' } });
  const token = login.json.data.token;
  const safeLogin = JSON.parse(JSON.stringify(login.json));
  safeLogin.data.token = `${token.slice(0, 18)}...（已截断）`;

  out += block('登录', 'POST /api/auth/login\nContent-Type: application/json\n\n{"username":"admin","password":"Admin@2026"}', { status: login.status, json: safeLogin });

  const items = await call('GET', '/api/public/items?page=1&pageSize=2');
  out += block('公开项目列表（分页）', 'GET /api/public/items?page=1&pageSize=2', items, (j) => ({
    code: j.code,
    message: j.message,
    data: {
      list: j.data.list.map((x) => ({ id: x.id, name: x.name, slug: x.slug, level: x.level, code: x.code, coverUrl: x.coverUrl })),
      pagination: j.data.pagination,
    },
    requestId: j.requestId,
  }));

  const detail = await call('GET', '/api/public/items/guangxiu');
  out += block('项目详情（节选：仅展示结构与计数）', 'GET /api/public/items/guangxiu', detail, (j) => ({
    code: j.code,
    data: {
      id: j.data.id,
      name: j.data.name,
      alias: j.data.alias,
      level: j.data.level,
      code: j.data.code,
      batch: j.data.batch,
      region: j.data.region,
      categoryName: j.data.categoryName,
      summary: j.data.summary,
      mediaCount: j.data.media.length,
      timelineCount: j.data.timeline.length,
      craftStepCount: j.data.craftSteps.length,
      inheritorCount: j.data.inheritors.length,
    },
    requestId: j.requestId,
  }));

  const timeline = await call('GET', '/api/public/items/guangxiu/timeline');
  out += block('时间轴', 'GET /api/public/items/guangxiu/timeline', timeline, (j) => ({
    code: j.code,
    data: j.data.slice(0, 2).map((x) => ({ id: x.id, yearLabel: x.yearLabel, yearNum: x.yearNum, title: x.title })),
    requestId: j.requestId,
  }));

  const guide = await call('GET', '/api/public/articles/guide-yizhen-yixian');
  out += block('讲解稿详情（含字幕数组）', 'GET /api/public/articles/guide-yizhen-yixian', guide, (j) => ({
    code: j.code,
    data: {
      id: j.data.id,
      title: j.data.title,
      slug: j.data.slug,
      type: j.data.type,
      audioUrl: j.data.audioUrl,
      subtitleCount: j.data.subtitle.length,
      subtitleSample: j.data.subtitle.slice(0, 2),
    },
    requestId: j.requestId,
  }));

  const noToken = await call('GET', '/api/admin/items');
  out += block('未登录访问管理端', 'GET /api/admin/items\n（不携带 Authorization）', noToken);

  const editor = await call('POST', '/api/auth/login', { body: { username: 'editor', password: 'Editor@2026' } });
  const forbidden = await call('GET', '/api/admin/users', { token: editor.json.data.token });
  out += block('编辑账号越权访问账号管理', 'GET /api/admin/users\nAuthorization: Bearer <editor token>', forbidden);

  const notfound = await call('GET', '/api/public/items/not-exist');
  out += block('资源不存在', 'GET /api/public/items/not-exist', notfound);

  const stats = await call('GET', '/api/admin/stats/overview', { token });
  out += block('看板指标', 'GET /api/admin/stats/overview\nAuthorization: Bearer <admin token>', stats);

  console.log(out);
})();
