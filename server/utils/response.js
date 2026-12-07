const crypto = require('crypto');

/** 统一成功响应 */
function ok(res, data = null, message = 'ok') {
  return res.json({
    code: 0,
    message,
    data,
    requestId: res.locals.requestId || null,
  });
}

/** 统一分页响应 */
function paged(res, { rows, total, page, pageSize }) {
  return ok(res, {
    list: rows,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
    },
  });
}

/** 联系方式脱敏：保留前 3 后 2，中间掩码 */
function maskContact(value) {
  if (!value) return null;
  const str = String(value);
  if (str.includes('@')) {
    const [name, domain] = str.split('@');
    const head = name.slice(0, Math.min(2, name.length));
    return `${head}***@${domain}`;
  }
  if (str.length <= 5) return '***';
  return `${str.slice(0, 3)}${'*'.repeat(Math.max(2, str.length - 5))}${str.slice(-2)}`;
}

/** IP 单向哈希，用于限频与审计，不存明文 */
function hashIp(ip) {
  if (!ip) return null;
  return crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 32);
}

module.exports = { ok, paged, maskContact, hashIp };
