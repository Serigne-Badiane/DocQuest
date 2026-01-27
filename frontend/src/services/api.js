import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ==========================================
// DOCUMENTS
// ==========================================

export const documentsApi = {
  getAll: () => api.get('/documents'),

  getById: (id) => api.get(`/documents/${id}`),

  getChunks: (id) => api.get(`/documents/${id}/chunks`),

  getProgress: (id) => api.get(`/documents/${id}/progress`),

  upload: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress) {
          const percent = Math.round((e.loaded * 100) / e.total);
          onProgress(percent);
        }
      },
    });
  },

  delete: (id) => api.delete(`/documents/${id}`),
};

// ==========================================
// QUESTIONS
// ==========================================

export const questionsApi = {
  getByDocument: (documentId) => api.get(`/questions/document/${documentId}`),

  update: (id, data) => api.patch(`/questions/${id}`, data),

  delete: (id) => api.delete(`/questions/${id}`),
};

// ==========================================
// CHAT (SEB)
// ==========================================

export const chatApi = {
  sebChat: (documentId, message, history = []) =>
    api.post(`/chat/seb/${documentId}`, { message, history }),

  sebWelcome: () => api.get('/chat/seb/welcome'),

  sebSuggestions: (documentId) =>
    api.get(`/chat/seb/${documentId}/suggestions`),
};

// ==========================================
// ANALYSIS (Dashboard)
// ==========================================

export const analysisApi = {
  getAnalysis: (documentId) => api.get(`/analysis/documents/${documentId}`),
};

// ==========================================
// SPELLING (Orthographe)
// ==========================================

export const spellingApi = {
  check: (documentId, enhance = false, refresh = false) =>
    api.get(`/spelling/documents/${documentId}?enhance=${enhance}&refresh=${refresh}`),

  health: () => api.get('/spelling/health'),
};

// ==========================================
// HEALTH
// ==========================================

export const healthApi = {
  check: () => api.get('/health'),
  checkModels: () => api.get('/health/models'),
};

export default api;
