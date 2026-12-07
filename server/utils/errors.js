/**
 * 统一错误码与业务异常
 * 错误信息只给用户可读的原因，不暴露堆栈、SQL、文件路径。
 */
const CODES = {
  OK: 0,
  PARAM_INVALID: 40001,
  UNAUTHORIZED: 40101,
  FORBIDDEN: 40301,
  NOT_FOUND: 40401,
  CONFLICT: 40901,
  RATE_LIMITED: 42901,
  SERVER_ERROR: 50001,
};

const HTTP_STATUS = {
  [CODES.PARAM_INVALID]: 400,
  [CODES.UNAUTHORIZED]: 401,
  [CODES.FORBIDDEN]: 403,
  [CODES.NOT_FOUND]: 404,
  [CODES.CONFLICT]: 409,
  [CODES.RATE_LIMITED]: 429,
  [CODES.SERVER_ERROR]: 500,
};

class AppError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = HTTP_STATUS[code] || 500;
    this.details = details || null;
    this.expose = true;
  }
}

const badRequest = (msg = '参数校验失败', details) => new AppError(CODES.PARAM_INVALID, msg, details);
const unauthorized = (msg = '登录已失效，请重新登录') => new AppError(CODES.UNAUTHORIZED, msg);
const forbidden = (msg = '没有权限执行该操作') => new AppError(CODES.FORBIDDEN, msg);
const notFound = (msg = '资源不存在') => new AppError(CODES.NOT_FOUND, msg);
const conflict = (msg = '数据冲突') => new AppError(CODES.CONFLICT, msg);

module.exports = { CODES, HTTP_STATUS, AppError, badRequest, unauthorized, forbidden, notFound, conflict };
