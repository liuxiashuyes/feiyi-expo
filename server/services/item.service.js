const dao = require('../dao');
const { camelize } = require('../utils/serialize');
const { badRequest, notFound, conflict } = require('../utils/errors');
const { requireString, optionalString, requireEnum } = require('../utils/validate');

const STATUS = ['draft', 'published', 'archived'];

function validatePayload(payload, { partial = false } = {}) {
  const data = {};
  if (!partial || payload.name !== undefined) data.name = requireString(payload.name, '项目名称', { max: 100 });
  if (!partial || payload.slug !== undefined) {
    const slug = requireString(payload.slug, '访问标识', { max: 80 });
    if (!/^[a-z0-9-]+$/.test(slug)) throw badRequest('访问标识只能包含小写字母、数字与连字符');
    data.slug = slug;
  }
  if (payload.alias !== undefined) data.alias = optionalString(payload.alias, '别称', { max: 100 });
  if (payload.level !== undefined) data.level = optionalString(payload.level, '级别', { max: 30 });
  if (payload.code !== undefined) data.code = optionalString(payload.code, '项目编号', { max: 30 });
  if (payload.batch !== undefined) data.batch = optionalString(payload.batch, '批次', { max: 30 });
  if (payload.region !== undefined) data.region = optionalString(payload.region, '申报地区', { max: 60 });
  if (payload.summary !== undefined) data.summary = optionalString(payload.summary, '摘要', { max: 500 });
  if (payload.intro !== undefined) data.intro = optionalString(payload.intro, '详情', { max: 5000 });
  if (payload.coverUrl !== undefined) data.cover_url = optionalString(payload.coverUrl, '封面地址', { max: 255 });
  if (payload.categoryId !== undefined) data.category_id = payload.categoryId || null;
  if (payload.status !== undefined) data.status = requireEnum(payload.status, '状态', STATUS);
  if (payload.sort !== undefined) data.sort = Number(payload.sort) || 0;
  return data;
}

async function listPublic({ page, pageSize, keyword }) {
  const { rows, total } = await dao.items.list({
    where: { status: 'published' },
    keyword,
    keywordFields: ['name', 'summary', 'alias'],
    page,
    pageSize,
  });
  return { rows: camelize(rows), total, page, pageSize };
}

async function detailBySlug(slug, { publicOnly = true } = {}) {
  const where = publicOnly ? { 'i.slug': slug, 'i.status': 'published' } : { 'i.slug': slug };
  const row = await dao.findItemWithCategory(where);
  if (!row) throw notFound('未找到该非遗项目');

  const [media, timeline, craft, inheritors] = await Promise.all([
    dao.media.list({ where: { item_id: row.id, type: 'image' }, page: 1, pageSize: 50 }),
    dao.timeline.list({ where: { item_id: row.id }, page: 1, pageSize: 50 }),
    dao.craft.list({ where: { item_id: row.id }, page: 1, pageSize: 50 }),
    dao.inheritors.list({ where: { item_id: row.id }, page: 1, pageSize: 50 }),
  ]);

  return {
    ...camelize(row),
    media: camelize(media.rows).map((m) => ({ ...m, aiGenerated: Boolean(m.aiGenerated) })),
    timeline: camelize(timeline.rows),
    craftSteps: camelize(craft.rows),
    inheritors: camelize(inheritors.rows),
  };
}

async function adminList({ page, pageSize, keyword, status }) {
  const { rows, total } = await dao.items.list({
    where: { status },
    keyword,
    keywordFields: ['name', 'summary'],
    page,
    pageSize,
  });
  return { rows: camelize(rows), total, page, pageSize };
}

async function create(payload) {
  const data = validatePayload(payload);
  if (await dao.items.exists({ slug: data.slug })) throw conflict('访问标识已被占用');
  const row = await dao.items.create({ ...data, status: data.status || 'draft', sort: data.sort || 0 });
  return camelize(row);
}

async function update(id, payload) {
  const existing = await dao.items.findById(id);
  if (!existing) throw notFound('项目不存在');

  const data = validatePayload(payload, { partial: true });
  if (data.slug && data.slug !== existing.slug) {
    if (await dao.items.exists({ slug: data.slug })) throw conflict('访问标识已被占用');
  }
  const row = await dao.items.update(id, data);
  return camelize(row);
}

async function remove(id) {
  const existing = await dao.items.findById(id);
  if (!existing) throw notFound('项目不存在');
  await dao.items.remove(id);
  return { id: Number(id) };
}

module.exports = { listPublic, detailBySlug, adminList, create, update, remove, STATUS };
