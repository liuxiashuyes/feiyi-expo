const path = require('path');
const bcrypt = require('bcryptjs');
const dao = require('../dao');
const itemService = require('../services/item.service');
const articleService = require('../services/article.service');
const messageService = require('../services/message.service');
const statsService = require('../services/stats.service');
const { serviceOf } = require('../services/resource.service');
const { ok, paged } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { parsePagination, requireString, requireEnum } = require('../utils/validate');
const { conflict, notFound } = require('../utils/errors');
const config = require('../config');

/* ---------------- 项目 ---------------- */
const listItems = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await itemService.adminList({
    page,
    pageSize,
    keyword: req.query.keyword,
    status: req.query.status,
  });
  return paged(res, result);
});

const createItem = asyncHandler(async (req, res) => ok(res, await itemService.create(req.body), '已创建'));
const updateItem = asyncHandler(async (req, res) => ok(res, await itemService.update(req.params.id, req.body), '已更新'));
const removeItem = asyncHandler(async (req, res) => ok(res, await itemService.remove(req.params.id), '已删除'));

/* ---------------- 子资源：图集 / 时间轴 / 工序 / 传承人 ---------------- */
const RESOURCE_SERVICES = {
  media: serviceOf('media'),
  timeline: serviceOf('timeline'),
  craft: serviceOf('craft'),
  inheritors: serviceOf('inheritors'),
};

const subList = (key) =>
  asyncHandler(async (req, res) => ok(res, await RESOURCE_SERVICES[key].list(req.params.itemId)));

const subCreate = (key) =>
  asyncHandler(async (req, res) => ok(res, await RESOURCE_SERVICES[key].create(req.params.itemId, req.body), '已创建'));

const subUpdate = (key) =>
  asyncHandler(async (req, res) => ok(res, await RESOURCE_SERVICES[key].update(req.params.id, req.body), '已更新'));

const subRemove = (key) =>
  asyncHandler(async (req, res) => ok(res, await RESOURCE_SERVICES[key].remove(req.params.id), '已删除'));

/* ---------------- 文章 ---------------- */
const listArticles = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await articleService.adminList({
    page,
    pageSize,
    type: req.query.type,
    status: req.query.status,
    keyword: req.query.keyword,
  });
  return paged(res, result);
});
const createArticle = asyncHandler(async (req, res) => ok(res, await articleService.create(req.body), '已创建'));
const updateArticle = asyncHandler(async (req, res) => ok(res, await articleService.update(req.params.id, req.body), '已更新'));
const removeArticle = asyncHandler(async (req, res) => ok(res, await articleService.remove(req.params.id), '已删除'));

/* ---------------- 留言 ---------------- */
const listMessages = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await messageService.adminList({ status: req.query.status, page, pageSize });
  return paged(res, result);
});

const auditMessage = asyncHandler(async (req, res) => {
  const action = requireEnum(req.body.action, '审核动作', ['approve', 'reject']);
  const row = await messageService.audit(req.params.id, action, req.user.id, req.ip);
  return ok(res, row, action === 'approve' ? '已通过' : '已拒绝');
});

const removeMessage = asyncHandler(async (req, res) => ok(res, await messageService.remove(req.params.id), '已删除'));

/* ---------------- 账号（仅超级管理员） ---------------- */
const listUsers = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const { rows, total } = await dao.users.list({ page, pageSize, orderBy: ['id', 'asc'] });
  return paged(res, {
    rows: rows.map((r) => ({ id: r.id, username: r.username, displayName: r.display_name, role: r.role, status: r.status })),
    total,
    page,
    pageSize,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const username = requireString(req.body.username, '账号', { max: 50 });
  const password = requireString(req.body.password, '密码', { min: 6, max: 64 });
  const role = requireEnum(req.body.role || 'editor', '角色', ['admin', 'editor']);

  if (await dao.users.exists({ username })) throw conflict('账号已存在');
  const row = await dao.users.create({
    username,
    password_hash: bcrypt.hashSync(password, 10),
    display_name: req.body.displayName || username,
    role,
    status: 1,
  });
  return ok(res, { id: row.id, username: row.username, role: row.role }, '已创建');
});

/* ---------------- 统计 ---------------- */
const overview = asyncHandler(async (req, res) => ok(res, await statsService.overview()));

const trend = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(Number.parseInt(req.query.days, 10) || 7, 1), 30);
  return ok(res, await statsService.trend(days));
});

/* ---------------- 上传 ---------------- */
const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw notFound('未接收到文件');
  const rel = path.relative(config.upload.dir, req.file.path).split(path.sep).join('/');
  const url = `/uploads/${rel}`;
  return ok(
    res,
    {
      url,
      absoluteUrl: `${config.publicBaseUrl}${url}`,
      size: req.file.size,
      mimetype: req.file.mimetype,
      originalName: req.file.originalname,
      aiGenerated: false,
      licenseType: 'unknown',
    },
    '上传成功'
  );
});

module.exports = {
  listItems,
  createItem,
  updateItem,
  removeItem,
  listMedia: subList('media'),
  createMedia: subCreate('media'),
  updateMedia: subUpdate('media'),
  removeMedia: subRemove('media'),
  listTimeline: subList('timeline'),
  createTimeline: subCreate('timeline'),
  updateTimeline: subUpdate('timeline'),
  removeTimeline: subRemove('timeline'),
  listCraft: subList('craft'),
  createCraft: subCreate('craft'),
  updateCraft: subUpdate('craft'),
  removeCraft: subRemove('craft'),
  listInheritors: subList('inheritors'),
  createInheritor: subCreate('inheritors'),
  updateInheritor: subUpdate('inheritors'),
  removeInheritor: subRemove('inheritors'),
  listArticles,
  createArticle,
  updateArticle,
  removeArticle,
  listMessages,
  auditMessage,
  removeMessage,
  listUsers,
  createUser,
  overview,
  trend,
  uploadFile,
};
