const db = require('../config/db');

/** 看板指标：一次聚合，避免前端发多个请求 */
async function overview() {
  const count = (table, where = {}) => {
    const q = db(table).whereNull('deleted_at');
    Object.entries(where).forEach(([k, v]) => q.where(k, v));
    return q.count({ c: '*' }).first().then((r) => Number(r ? r.c : 0));
  };

  const [items, published, media, articles, inheritors, messages, pending, aiAssets, unlicensed] =
    await Promise.all([
      count('heritage_items'),
      count('heritage_items', { status: 'published' }),
      count('media_assets'),
      count('articles'),
      count('inheritors'),
      count('messages'),
      count('messages', { status: 'pending' }),
      count('media_assets', { ai_generated: 1 }),
      count('media_assets', { license_type: 'unknown' }),
    ]);

  return {
    items,
    publishedItems: published,
    media,
    articles,
    inheritors,
    messages,
    pendingMessages: pending,
    aiAssets,
    unlicensedAssets: unlicensed,
  };
}

/** 近 N 天趋势：留言数与新增内容数 */
async function trend(days = 7) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const rows = await db('messages')
    .where('created_at', '>=', since)
    .whereNull('deleted_at')
    .select('created_at');
  const articleRows = await db('articles')
    .where('created_at', '>=', since)
    .whereNull('deleted_at')
    .select('created_at');

  // 用本地日期做分桶：toISOString 会按 UTC 截断，东八区会错位一天
  const key = (d) => {
    const x = new Date(d);
    const p = (n) => String(n).padStart(2, '0');
    return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
  };
  const buckets = {};
  for (let i = 0; i < days; i += 1) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    buckets[key(d)] = { date: key(d), messages: 0, articles: 0 };
  }
  rows.forEach((r) => {
    const k = key(r.created_at);
    if (buckets[k]) buckets[k].messages += 1;
  });
  articleRows.forEach((r) => {
    const k = key(r.created_at);
    if (buckets[k]) buckets[k].articles += 1;
  });

  return Object.values(buckets);
}

module.exports = { overview, trend };
