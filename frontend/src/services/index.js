import api, { API_BASE_URL } from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
};

export const userService = {
  getProfile: () => api.get('/users/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/profile', payload).then((r) => r.data),
  getUserById: (id) => api.get(`/users/${id}`).then((r) => r.data),
  getStudentDashboard: () => api.get('/users/dashboard/student').then((r) => r.data),
  getOrganizerDashboard: () => api.get('/users/dashboard/organizer').then((r) => r.data),
  getVerificationStatus: () => api.get('/users/verification-status').then((r) => r.data),
  resubmitVerification: (payload) => api.post('/users/verification/resubmit', payload).then((r) => r.data),
};

export const categoryService = {
  getAll: (params = {}) => api.get('/categories', { params }).then((r) => r.data),
  create: (payload) => api.post('/categories', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const opportunityService = {
  getAll: (params = {}) => api.get('/opportunities', { params }).then((r) => r.data),
  getRecommendations: (params = {}) => api.get('/opportunities/recommendations', { params }).then((r) => r.data),
  getById: (id) => api.get(`/opportunities/${id}`).then((r) => r.data),
  create: (payload) => api.post('/opportunities', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/opportunities/${id}`, payload).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/opportunities/${id}/status`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/opportunities/${id}`).then((r) => r.data),
};

export const applicationService = {
  apply: (payload) => api.post('/applications', payload).then((r) => r.data),
  getMy: (params = {}) => api.get('/applications/my', { params }).then((r) => r.data),
  getAll: (params = {}) => api.get('/applications', { params }).then((r) => r.data),
  getById: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/applications/${id}/status`, payload).then((r) => r.data),
  withdrawOrDelete: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
};

export const documentService = {
  upload: (file, documentType) => {
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    return api
      .post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  getMy: (params = {}) => api.get('/documents', { params }).then((r) => r.data),
  remove: (id) => api.delete(`/documents/${id}`).then((r) => r.data),
  getDownloadUrl: (id) => `${API_BASE_URL}/documents/${id}/download`,
};

export const savedService = {
  getAll: () => api.get('/saved').then((r) => r.data),
  save: (opportunityId) => api.post('/saved', { opportunityId }).then((r) => r.data),
  remove: (id) => api.delete(`/saved/${id}`).then((r) => r.data),
};

export const notificationService = {
  getAll: (params = {}) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getUsers: (params = {}) => api.get('/admin/users', { params }).then((r) => r.data),
  getOrganizers: (params = {}) => api.get('/admin/organizers', { params }).then((r) => r.data),
  getOrganizerById: (id) => api.get(`/admin/organizers/${id}`).then((r) => r.data),
  getOpportunities: (params = {}) => api.get('/admin/opportunities', { params }).then((r) => r.data),
  getApplications: (params = {}) => api.get('/admin/applications', { params }).then((r) => r.data),
  verifyOrganizer: (id, payload) =>
    api.patch(`/admin/organizers/${id}/verification`, payload).then((r) => r.data),
  updateUserStatus: (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data),
  getExportUrl: (entity) => `${API_BASE_URL}/admin/export/${entity}`,
  downloadCsv: async (entity) => {
    const response = await api.get(`/admin/export/${entity}`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `opportunityhub-${entity}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const importService = {
  getStats: () => api.get('/import/stats').then((r) => r.data),
  getSources: () => api.get('/import/sources').then((r) => r.data),
  updateSource: (id, payload) => api.patch(`/import/sources/${id}`, payload).then((r) => r.data),
  syncAll: () => api.post('/import/sync').then((r) => r.data),
  syncOne: (id) => api.post(`/import/sources/${id}/sync`).then((r) => r.data),
  getLogs: (params = {}) => api.get('/import/logs', { params }).then((r) => r.data),
  urlPreview: (url) => api.post('/import/url-preview', { url }).then((r) => r.data),
  createManual: (payload) => api.post('/import/manual', payload).then((r) => r.data),
  downloadTemplate: async () => {
    const response = await api.get('/import/template', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'opportunityhub-import-template.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  bulkPreview: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/import/bulk-preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  bulkCommit: (rows) =>
    api.post('/import/bulk-commit', { rows }).then((r) => r.data),
  getReviewQueue: (params = {}) => api.get('/import/review', { params }).then((r) => r.data),
  reviewOpportunity: (id, payload) => api.patch(`/import/review/${id}`, payload).then((r) => r.data),
};

export const submissionService = {
  create: (payload) => api.post('/submissions', payload).then((r) => r.data),
  getMy: () => api.get('/submissions/my').then((r) => r.data),
  getAll: (params = {}) => api.get('/submissions', { params }).then((r) => r.data),
  review: (id, payload) => api.patch(`/submissions/${id}/review`, payload).then((r) => r.data),
};

export const externalAppService = {
  getMy: (params = {}) => api.get('/external-applications', { params }).then((r) => r.data),
  upsert: (payload) => api.post('/external-applications', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/external-applications/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/external-applications/${id}`).then((r) => r.data),
};
