/**
 * 接口访问层（uni.request 封装）
 *
 * 接口基址规则：
 * - H5（电脑/手机浏览器）：跟随页面来源 origin。后端 3000 端口同时托管 H5 产物与 /api，
 *   因此手机用 http://<电脑局域网IP>:3000/ 打开时，接口自动指向同一地址，无需写死 IP。
 *   开发态（5174）由 vite.config.js 的 proxy 把 /api 转发到 3000，浏览器侧仍是同源。
 * - 非 H5（App / 小程序）：webview 没有可信 origin，必须写死一个手机可达的服务器地址。
 */
// #ifdef H5
const DEFAULT_BASE_URL = `${window.location.protocol}//${window.location.host}`;
// #endif
// #ifndef H5
const DEFAULT_BASE_URL = 'http://127.0.0.1:3000';
// #endif

export const BASE_URL = DEFAULT_BASE_URL;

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
