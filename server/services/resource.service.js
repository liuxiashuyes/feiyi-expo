const dao = require('../dao');
const { camelize } = require('../utils/serialize');
const { badRequest, notFound } = require('../utils/errors');

/**
 * 子资源服务（图集 / 时间轴 / 工序 / 传承人）
 * 四者的 CRUD 形状一致，差异仅在字段，故用字段声明表驱动，
 * 避免四份几乎相同的代码；字段规则集中在此便于审计。
 */
const DEFS = {
  media: {
    repository: dao.media,
    fields: {
      type: { db: 'type', kind: 'enum', values: ['image', 'audio', 'video'], default: 'image' },
      url: { db: 'url', kind: 'string', max: 255, required: true },
      thumbUrl: { db: 'thumb_url', kind: 'string', max: 255 },
      width: { db: 'width', kind: 'int' },
      height: { db: 'height', kind: 'int' },
      caption: { db: 'caption', kind: 'string', max: 200 },
      aiGenerated: { db: 'ai_generated', kind: 'bool', default: false },
      licenseType: {
        db: 'license_type',
        kind: 'enum',
        values: ['self', 'original', 'cc0', 'authorized', 'ai', 'unknown'],
        default: 'unknown',
      },
      licenseNote: { db: 'license_note', kind: 'string', max: 255 },
      sourceUrl: { db: 'source_url', kind: 'string', max: 255 },
      sort: { db: 'sort', kind: 'int', default: 0 },
    },
  },
  timeline: {
    repository: dao.timeline,
    fields: {
      yearLabel: { db: 'year_label', kind: 'string', max: 40, required: true },
      yearNum: { db: 'year_num', kind: 'int' },
      title: { db: 'title', kind: 'string', max: 120, required: true },
      content: { db: 'content', kind: 'text', max: 2000 },
      imageUrl: { db: 'image_url', kind: 'string', max: 255 },
      sort: { db: 'sort', kind: 'int', default: 0 },
    },
  },
  craft: {
    repository: dao.craft,
    fields: {
      stepNo: { db: 'step_no', kind: 'int', required: true },
      title: { db: 'title', kind: 'string', max: 80, required: true },
      content: { db: 'content', kind: 'text', max: 2000 },
      imageUrl: { db: 'image_url', kind: 'string', max: 255 },
    },
  },
  inheritors: {
    repository: dao.inheritors,
    fields: {
      name: { db: 'name', kind: 'string', max: 50, required: true },
      gender: { db: 'gender', kind: 'string', max: 10 },
      birthYear: { db: 'birth_year', kind: 'int' },
      level: { db: 'level', kind: 'string', max: 40 },
      code: { db: 'code', kind: 'string', max: 30 },
      works: { db: 'works', kind: 'string', max: 200 },
      intro: { db: 'intro', kind: 'text', max: 2000 },
      avatarUrl: { db: 'avatar_url', kind: 'string', max: 255 },
      sort: { db: 'sort', kind: 'int', default: 0 },
    },
  },
};

function coerce(value, rule, label) {
  if (rule.kind === 'int') {
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n)) throw badRequest(`${label}必须是整数`);
    return n;
  }
  if (rule.kind === 'bool') {
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === 1 || value === '1') return true;
    if (value === 'false' || value === 0 || value === '0') return false;
    throw badRequest(`${label}必须是布尔值`);
  }
  if (rule.kind === 'enum') {
    if (!rule.values.includes(value)) throw badRequest(`${label}取值不合法，可选：${rule.values.join(' / ')}`);
    return value;
  }
  if (typeof value !== 'string') throw badRequest(`${label}格式不正确`);
  const v = value.trim();
  if (v.length > rule.max) throw badRequest(`${label}长度不能超过 ${rule.max} 个字符`);
  return v === '' ? null : v;
}

function buildPayload(def, payload, { partial = false } = {}) {
  const data = {};
  Object.entries(def.fields).forEach(([key, rule]) => {
    const incoming = payload[key];
    if (incoming === undefined) {
      if (!partial && rule.default !== undefined) data[rule.db] = rule.default;
      return;
    }
    if (!partial && rule.required && (incoming === null || incoming === '')) {
      throw badRequest(`${key} 不能为空`);
    }
    data[rule.db] = incoming === null || incoming === '' ? null : coerce(incoming, rule, key);
  });

  if (!partial) {
    Object.entries(def.fields).forEach(([key, rule]) => {
      if (rule.required && (data[rule.db] === null || data[rule.db] === undefined)) {
        throw badRequest(`${key} 不能为空`);
      }
    });
  }
  return data;
}

function serviceOf(name) {
  const def = DEFS[name];
  if (!def) throw new Error(`未知资源类型: ${name}`);

  return {
    async list(itemId) {
      const { rows } = await def.repository.list({ where: { item_id: itemId }, page: 1, pageSize: 100 });
      const list = camelize(rows);
      return name === 'media' ? list.map((m) => ({ ...m, aiGenerated: Boolean(m.aiGenerated) })) : list;
    },

    async create(itemId, payload) {
      const item = await dao.items.findById(itemId);
      if (!item) throw notFound('所属非遗项目不存在');
      const data = buildPayload(def, payload);
      const row = await def.repository.create({ ...data, item_id: itemId });
      const out = camelize(row);
      return name === 'media' ? { ...out, aiGenerated: Boolean(out.aiGenerated) } : out;
    },

    async update(id, payload) {
      const existing = await def.repository.findById(id);
      if (!existing) throw notFound('资源不存在');
      const row = await def.repository.update(id, buildPayload(def, payload, { partial: true }));
      const out = camelize(row);
      return name === 'media' ? { ...out, aiGenerated: Boolean(out.aiGenerated) } : out;
    },

    async remove(id) {
      const existing = await def.repository.findById(id);
      if (!existing) throw notFound('资源不存在');
      await def.repository.remove(id);
      return { id: Number(id) };
    },
  };
}

module.exports = { serviceOf, DEFS };
