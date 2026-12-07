const { badRequest } = require('./errors');

const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 10;

/**
 * 解析分页参数并对上限做硬钳制。
 * 越界不报错，直接钳制，避免前端传 999999 拖垮数据库。
 */
function parsePagination(query = {}) {
  let page = Number.parseInt(query.page, 10);
  let pageSize = Number.parseInt(query.pageSize, 10);

  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = DEFAULT_PAGE_SIZE;
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE;

  return { page, pageSize, offset: (page - 1) * pageSize, limit: pageSize, maxPageSize: MAX_PAGE_SIZE };
}

/** 必填字符串校验（去空格后判空） */
function requireString(value, field, { min = 1, max = 255 } = {}) {
  if (typeof value !== 'string' || value.trim().length < min) {
    throw badRequest(`${field}不能为空`);
  }
  const v = value.trim();
  if (v.length > max) throw badRequest(`${field}长度不能超过 ${max} 个字符`);
  return v;
}

/** 可选字符串校验 */
function optionalString(value, field, { max = 255 } = {}) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw badRequest(`${field}格式不正确`);
  const v = value.trim();
  if (v.length > max) throw badRequest(`${field}长度不能超过 ${max} 个字符`);
  return v;
}

/** 枚举校验 */
function requireEnum(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw badRequest(`${field}取值不合法，可选：${allowed.join(' / ')}`);
  }
  return value;
}

module.exports = { parsePagination, requireString, optionalString, requireEnum, MAX_PAGE_SIZE };
