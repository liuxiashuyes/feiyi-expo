const dao = require('../dao');
const { camelize } = require('../utils/serialize');
const { badRequest, notFound, conflict } = require('../utils/errors');
const { requireString, optionalString, requireEnum } = require('../utils/validate');

const TYPES = ['article', 'guide'];
const STATUS = ['draft', 'published'];

function validate(payload, { partial = false } = {}) {
  const data = {};
  if (!partial || payload.title !== undefined) data.title = requireString(payload.title, '标题', { max: 150 });
  if (!partial || payload.slug !== undefined) data.slug = requireString(payload.slug, '访问标识', { max: 100 });
  if (payload.summary !== undefined) data.summary = optionalString(payload.summary, '摘要', { max: 300 });
  if (payload.content !== undefined) data.content = optionalString(payload.content, '正文', { max: 20000 });
  if (payload.audioUrl !== undefined) data.audio_url = optionalString(payload.audioUrl, '音频地址', { max: 255 });
  if (payload.subtitleJson !== undefined) {
    const raw = payload.subtitleJson;
    if (raw === null || raw === '') {
      data.subtitle_json = null;
    } else {
      const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
      try {
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error('not array');
      } catch (e) {
        throw badRequest('字幕必须是 JSON 数组，形如 [{start,end,text}]');
      }
      data.subtitle_json = text;
    }
  }
  if (payload.type !== undefined) data.type = requireEnum(payload.type, '类型', TYPES);
  if (payload.status !== undefined) data.status = requireEnum(payload.status, '状态', STATUS);
  if (payload.itemId !== undefined) data.item_id = payload.itemId || null;
  return data;
}

async function listPublic({ type, page, pageSize, keyword }) {
  const { rows, total } = await dao.articles.list({
    where: { status: 'published', type },
    keyword,
    keywordFields: ['title', 'summary'],
    page,
    pageSize,
  });
  return { rows: rows.map((r) => camelize(r)), total, page, pageSize };
}

async function detailBySlug(slug) {
  const row = await dao.findArticleWithItem({ 'a.slug': slug, 'a.status': 'published' });
  if (!row) throw notFound('未找到该文章');
  const data = camelize(row);
  data.subtitle = data.subtitleJson ? JSON.parse(data.subtitleJson) : [];
  return data;
}

async function adminList({ page, pageSize, type, status, keyword }) {
  const { rows, total } = await dao.articles.list({
    where: { type, status },
    keyword,
    keywordFields: ['title', 'summary'],
    page,
    pageSize,
  });
  return { rows: rows.map((r) => camelize(r)), total, page, pageSize };
}

async function create(payload) {
  const data = validate(payload);
  if (await dao.articles.exists({ slug: data.slug })) throw conflict('访问标识已被占用');
  const row = await dao.articles.create({
    ...data,
    type: data.type || 'article',
    status: data.status || 'draft',
    published_at: data.status === 'published' ? new Date() : null,
  });
  return camelize(row);
}

async function update(id, payload) {
  const existing = await dao.articles.findById(id);
  if (!existing) throw notFound('文章不存在');

  const data = validate(payload, { partial: true });
  if (data.slug && data.slug !== existing.slug && (await dao.articles.exists({ slug: data.slug }))) {
    throw conflict('访问标识已被占用');
  }
  if (data.status === 'published' && !existing.published_at) data.published_at = new Date();
  const row = await dao.articles.update(id, data);
  return camelize(row);
}

async function remove(id) {
  const existing = await dao.articles.findById(id);
  if (!existing) throw notFound('文章不存在');
  await dao.articles.remove(id);
  return { id: Number(id) };
}

module.exports = { listPublic, detailBySlug, adminList, create, update, remove, TYPES, STATUS };
