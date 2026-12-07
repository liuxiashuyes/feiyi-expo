/**
 * 数据库行（snake_case）→ 接口字段（camelCase）
 * 统一在 service 出口做一次转换，前端拿到的字段名保持一致。
 */
function toCamelKey(key) {
  return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function camelize(input) {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) return input.map(camelize);
  if (input instanceof Date) return input;
  if (typeof input !== 'object') return input;

  const out = {};
  Object.keys(input).forEach((k) => {
    out[toCamelKey(k)] = camelize(input[k]);
  });
  return out;
}

/** 移除不应出现在响应中的字段 */
function strip(input, keys = []) {
  const data = camelize(input);
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map((row) => strip(row, keys));
  keys.forEach((k) => delete data[k]);
  return data;
}

module.exports = { camelize, strip };
