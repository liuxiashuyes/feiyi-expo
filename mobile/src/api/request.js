/**
 * 接口访问层（uni.request 封装）
 * H5 开发态直连后端 3000 端口；打包部署时改 BASE_URL 即可。
 */
export const BASE_URL = 'http://127.0.0.1:3000';

export function resolveUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//.test(url)) return url;
  return `${BASE_URL}${url}`;
}

function request(path, { method = 'GET', data } = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${path}`,
      method,
      data,
      timeout: 12000,
      success(res) {
        const body = res.data;
        if (res.statusCode === 200 && body && body.code === 0) {
          resolve(body.data);
          return;
        }
        reject(new Error(body?.message || `请求失败（${res.statusCode}）`));
      },
      fail(err) {
        reject(new Error(err?.errMsg || '网络异常，请检查后端是否启动'));
      },
    });
  });
}

export const api = {
  items: (params) => request('/api/public/items', { data: params }),
  item: (slug) => request(`/api/public/items/${slug}`),
  articles: (params) => request('/api/public/articles', { data: params }),
  article: (slug) => request(`/api/public/articles/${slug}`),
  messages: (params) => request('/api/public/messages', { data: params }),
  postMessage: (payload) => request('/api/public/messages', { method: 'POST', data: payload }),
};
