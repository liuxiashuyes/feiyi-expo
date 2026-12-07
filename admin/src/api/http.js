import axios from 'axios';
import { ElMessage } from 'element-plus';

export const TOKEN_KEY = 'feiyi_admin_token';
export const USER_KEY = 'feiyi_admin_user';

const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && body.code === 0) return body.data;
    const message = body?.message || '请求失败';
    ElMessage.error(message);
    return Promise.reject(new Error(message));
  },
  (error) => {
    const status = error.response?.status;
    const body = error.response?.data;
    const message = body?.message || (status ? `请求失败（${status}）` : '网络异常，请检查后端服务是否启动');

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (!window.location.hash.includes('/login')) {
        window.location.hash = '#/login';
      }
    }
    ElMessage.error(message);
    return Promise.reject(new Error(message));
  }
);

export default http;
