import axios from 'axios';

function normalizeApiUrl(rawUrl) {
  if (!rawUrl || !rawUrl.trim()) return '/api';
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  if (API_BASE_URL.startsWith('http')) {
    const backendOrigin = API_BASE_URL.replace(/\/api$/, '');
    return `${backendOrigin}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
  }
  return assetPath;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('helpdesk_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('helpdesk_token');
        localStorage.removeItem('helpdesk_user');
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  profile: () => api.get('/auth/profile'),
  listUsers: () => api.get('/auth/users'),
  updateUser: (id, payload) => api.patch(`/auth/users/${id}`, payload),
};

export const ticketApi = {
  create: (formData) =>
    api.post('/tickets', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (params) => api.get('/tickets', { params }),
  getById: (id) => api.get(`/tickets/${id}`),
  update: (id, payload) => api.put(`/tickets/${id}`, payload),
  remove: (id) => api.delete(`/tickets/${id}`),
  assign: (id, staffId) => api.put(`/tickets/${id}/assign`, { staffId }),
  updateStatus: (id, payload) => api.put(`/tickets/${id}/status`, payload),
  addNote: (id, note) => api.post(`/tickets/${id}/notes`, { note }),
};

export const staffApi = {
  list: () => api.get('/staff'),
  create: (payload) => api.post('/staff', payload),
};

export const knowledgeApi = {
  list: () => api.get('/knowledge'),
  upload: (formData) =>
    api.post('/knowledge/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    }),
  remove: (id) => api.delete(`/knowledge/${id}`),
};

export const aiApi = {
  getConfig: () => api.get('/ai/config'),
  chat: (message) => api.post('/ai/chat', { message }),
  troubleshoot: (query) => api.post('/ai/troubleshoot', { query }),
};

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export default api;
