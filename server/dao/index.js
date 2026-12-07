const { createDao } = require('./base');
const db = require('../config/db');

const tables = {
  users: createDao('users', { defaultOrder: ['id', 'asc'] }),
  categories: createDao('categories'),
  items: createDao('heritage_items', { defaultOrder: ['sort', 'asc'] }),
  media: createDao('media_assets', { defaultOrder: ['sort', 'asc'] }),
  timeline: createDao('timeline_events', { defaultOrder: ['sort', 'asc'] }),
  craft: createDao('craft_steps', { defaultOrder: ['step_no', 'asc'] }),
  inheritors: createDao('inheritors', { defaultOrder: ['sort', 'asc'] }),
  articles: createDao('articles', { defaultOrder: ['id', 'desc'] }),
  messages: createDao('messages', { defaultOrder: ['created_at', 'desc'] }),
  auditLogs: createDao('audit_logs', { defaultOrder: ['id', 'desc'], softDelete: false }),
};

/** 项目 + 分类名（详情页用） */
async function findItemWithCategory(where) {
  return db('heritage_items as i')
    .leftJoin('categories as c', 'c.id', 'i.category_id')
    .where(where)
    .whereNull('i.deleted_at')
    .first(
      'i.id',
      'i.name',
      'i.slug',
      'i.alias',
      'i.level',
      'i.code',
      'i.batch',
      'i.region',
      'i.summary',
      'i.intro',
      'i.cover_url',
      'i.status',
      'i.sort',
      'i.created_at',
      'i.updated_at',
      'i.category_id',
      'c.name as category_name'
    );
}

/** 文章 + 所属项目名 */
async function findArticleWithItem(where) {
  return db('articles as a')
    .leftJoin('heritage_items as i', 'i.id', 'a.item_id')
    .where(where)
    .whereNull('a.deleted_at')
    .first(
      'a.*',
      'i.name as item_name',
      'i.slug as item_slug'
    );
}

/** 留言分页（含审核人） */
async function listMessages({ status, page, pageSize }) {
  const q = db('messages as m')
    .leftJoin('users as u', 'u.id', 'm.audit_by')
    .whereNull('m.deleted_at');
  if (status) q.where('m.status', status);

  const countRow = await q.clone().clearSelect().clearOrder().count({ c: '*' }).first();
  const rows = await q
    .clone()
    .select('m.*', 'u.display_name as audit_by_name')
    .orderBy('m.id', 'desc')
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { rows, total: Number(countRow ? countRow.c : 0) };
}

/** 近 N 天留言/文章趋势 */
async function trend(days = 7) {
  const since = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
  since.setHours(0, 0, 0, 0);

  const messages = await db('messages')
    .where('created_at', '>=', since)
    .whereNull('deleted_at')
    .select('created_at');

  const articles = await db('articles')
    .where('created_at', '>=', since)
    .whereNull('deleted_at')
    .select('created_at');

  return { since, messages, articles };
}

module.exports = { ...tables, findItemWithCategory, findArticleWithItem, listMessages, trend };
