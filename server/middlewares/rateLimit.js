const rateLimit = require('express-rate-limit');
const { CODES } = require('../utils/errors');

const jsonHandler = (req, res) => {
  res.status(429).json({
    code: CODES.RATE_LIMITED,
    message: '请求过于频繁，请稍后再试',
    data: null,
    requestId: res.locals.requestId || null,
  });
};

/** 登录：同一 IP 每分钟 10 次 */
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonHandler,
});

/** 留言：同一 IP 每分钟 5 次 */
const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonHandler,
});

/** 全站兜底限流：每分钟 300 次 */
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonHandler,
});

module.exports = { loginLimiter, messageLimiter, globalLimiter };
