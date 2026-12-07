import http from './http';

export const authApi = {
  login: (payload) => http.post('/auth/login', payload),
  me: () => http.get('/auth/me'),
  logout: () => http.post('/auth/logout'),
};

export const itemApi = {
  list: (params) => http.get('/admin/items', { params }),
  create: (payload) => http.post('/admin/items', payload),
  update: (id, payload) => http.put(`/admin/items/${id}`, payload),
  remove: (id) => http.delete(`/admin/items/${id}`),
};

const subPath = { media: 'media', timeline: 'timeline', craft: 'craft', inheritors: 'inheritors' };

export const subApi = {
  list: (kind, itemId) => http.get(`/admin/items/${itemId}/${subPath[kind]}`),
  create: (kind, itemId, payload) => http.post(`/admin/items/${itemId}/${subPath[kind]}`, payload),
  update: (kind, id, payload) => http.put(`/admin/${subPath[kind]}/${id}`, payload),
  remove: (kind, id) => http.delete(`/admin/${subPath[kind]}/${id}`),
};

export const articleApi = {
  list: (params) => http.get('/admin/articles', { params }),
  create: (payload) => http.post('/admin/articles', payload),
  update: (id, payload) => http.put(`/admin/articles/${id}`, payload),
  remove: (id) => http.delete(`/admin/articles/${id}`),
};

export const messageApi = {
  list: (params) => http.get('/admin/messages', { params }),
  audit: (id, action) => http.patch(`/admin/messages/${id}`, { action }),
  remove: (id) => http.delete(`/admin/messages/${id}`),
};

export const userApi = {
  list: (params) => http.get('/admin/users', { params }),
  create: (payload) => http.post('/admin/users', payload),
};

export const statsApi = {
  overview: () => http.get('/admin/stats/overview'),
  trend: (days = 7) => http.get('/admin/stats/trend', { params: { days } }),
};

export const uploadApi = {
  upload(file) {
    const fd = new FormData();
    fd.append('file', file);
    return http.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};
