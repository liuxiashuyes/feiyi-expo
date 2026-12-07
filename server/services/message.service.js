const dao = require('../dao');
const { camelize, strip } = require('../utils/serialize');
const { badRequest, notFound } = require('../utils/errors');
const { requireString, optionalString } = require('../utils/validate');
const { maskContact, hashIp } = require('../utils/response');

/** 简单敏感词过滤：命中即拒收，交由人工复核渠道处理 */
const BLOCKED_WORDS = ['赌博', '诈骗', '代开发票', '办证', '裸聊', '加微信返利'];

const STATUS = ['pending', 'approved', 'rejected'];

async function create({ nickname, content, contact, ip }) {
  const name = requireString(nickname, '昵称', { min: 1, max: 30 });
  const text = requireString(content, '留言内容', { min: 2, max: 500 });
  const contactValue = optionalString(contact, '联系方式', { max: 100 });

  const hit = BLOCKED_WORDS.find((w) => text.includes(w));
  if (hit) throw badRequest('留言包含不当内容，请修改后重试');

  const row = await dao.messages.create({
    nickname: name,
    content: text,
    contact: contactValue,
    status: 'pending',
    ip_hash: hashIp(ip),
  });

  return { id: row.id, status: row.status, createdAt: row.created_at };
}

/** 公开列表：只返回已审核通过，且不含联系方式 */
async function listPublic({ page, pageSize }) {
  const { rows, total } = await dao.messages.list({
    where: { status: 'approved' },
    page,
    pageSize,
    orderBy: ['id', 'desc'],
  });
  const list = rows.map((r) => {
    const data = camelize(r);
    delete data.contact;
    delete data.ipHash;
    delete data.auditBy;
    return data;
  });
  return { rows: list, total, page, pageSize };
}

/** 管理端列表：联系方式脱敏后返回 */
async function adminList({ status, page, pageSize }) {
  const { rows, total } = await dao.listMessages({ status, page, pageSize });
  const list = rows.map((r) => {
    const data = strip(r, ['ip_hash']);
    data.contact = maskContact(r.contact);
    return data;
  });
  return { rows: list, total, page, pageSize };
}

async function audit(id, action, userId, ip) {
  if (!['approve', 'reject'].includes(action)) throw badRequest('审核动作只能是 approve 或 reject');
  const existing = await dao.messages.findById(id);
  if (!existing) throw notFound('留言不存在');

  const nextStatus = action === 'approve' ? 'approved' : 'rejected';
  const row = await dao.messages.update(id, {
    status: nextStatus,
    audit_by: userId,
    audited_at: new Date(),
  });

  await dao.auditLogs.create({
    user_id: userId,
    action: `message.${action}`,
    target_type: 'message',
    target_id: Number(id),
    detail_json: JSON.stringify({ from: existing.status, to: nextStatus }),
    ip: ip || null,
  });

  return camelize(row);
}

async function remove(id) {
  const existing = await dao.messages.findById(id);
  if (!existing) throw notFound('留言不存在');
  await dao.messages.remove(id);
  return { id: Number(id) };
}

module.exports = { create, listPublic, adminList, audit, remove, STATUS, BLOCKED_WORDS };
