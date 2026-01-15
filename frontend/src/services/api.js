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
// CHAT (RAG)
// ==========================================

export const chatApi = {
  query: (question, documentId = null) =>
    api.post('/chat/query', { question, document_id: documentId }),

  getSuggestions: (documentId) =>
    api.post('/chat/suggest', { document_id: documentId }),
};

// ==========================================
// HEALTH
// ==========================================

export const healthApi = {
  check: () => api.get('/health'),
  checkModels: () => api.get('/health/models'),
};

export default api;
