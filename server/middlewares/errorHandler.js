const { CODES, AppError } = require('../utils/errors');

/** 包装异步控制器，异常统一交给 errorHandler */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** 404 */
function notFoundHandler(req, res, next) {
  next(new AppError(CODES.NOT_FOUND, `接口不存在：${req.method} ${req.originalUrl}`));
}

/** 全局异常处理：对外只给错误码与安全文案 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const requestId = res.locals.requestId;

  // 业务异常
  if (err instanceof AppError) {
    return res.status(err.httpStatus).json({
      code: err.code,
      message: err.message,
      data: err.details || null,
      requestId,
    });
  }

  // multer 上传异常
  if (err && err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? '文件超过 5MB 限制' : '文件上传失败';
    return res.status(400).json({ code: CODES.PARAM_INVALID, message: msg, data: null, requestId });
  }

  // JSON 解析异常
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: CODES.PARAM_INVALID, message: '请求体不是合法 JSON', data: null, requestId });
  }

  // 未预期异常：服务端记录完整信息，对外脱敏
  // eslint-disable-next-line no-console
  console.error(`[${requestId}] 未捕获异常:`, err && err.stack ? err.stack : err);
  return res.status(500).json({
    code: CODES.SERVER_ERROR,
    message: '服务器内部错误，请稍后重试',
    data: null,
    requestId,
  });
}

module.exports = { asyncHandler, notFoundHandler, errorHandler };
