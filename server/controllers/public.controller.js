const itemService = require('../services/item.service');
const articleService = require('../services/article.service');
const messageService = require('../services/message.service');
const { ok, paged } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { parsePagination } = require('../utils/validate');

const listItems = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await itemService.listPublic({ page, pageSize, keyword: req.query.keyword });
  return paged(res, result);
});

const itemDetail = asyncHandler(async (req, res) => ok(res, await itemService.detailBySlug(req.params.slug)));

/** 子资源：media / timeline / craft / inheritors */
const itemSub = (key) =>
  asyncHandler(async (req, res) => {
    const detail = await itemService.detailBySlug(req.params.slug);
    return ok(res, detail[key]);
  });

const listArticles = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await articleService.listPublic({
    page,
    pageSize,
    type: req.query.type,
    keyword: req.query.keyword,
  });
  return paged(res, result);
});

const articleDetail = asyncHandler(async (req, res) => ok(res, await articleService.detailBySlug(req.params.slug)));

const createMessage = asyncHandler(async (req, res) => {
  const result = await messageService.create({ ...req.body, ip: req.ip });
  return ok(res, result, '留言已提交，审核通过后展示');
});

const listMessages = asyncHandler(async (req, res) => {
  const { page, pageSize } = parsePagination(req.query);
  const result = await messageService.listPublic({ page, pageSize });
  return paged(res, result);
});

module.exports = {
  listItems,
  itemDetail,
  itemMedia: itemSub('media'),
  itemTimeline: itemSub('timeline'),
  itemCraft: itemSub('craftSteps'),
  itemInheritors: itemSub('inheritors'),
  listArticles,
  articleDetail,
  createMessage,
  listMessages,
};
