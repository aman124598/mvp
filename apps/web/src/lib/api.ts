import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message = err.response?.data?.message || err.message;
    return Promise.reject(new Error(message));
  },
);

// ─── Prompts ──────────────────────────────────────────────────────────────────

export const promptsApi = {
  list: (params?: any) => apiClient.get('/prompts', { params }),
  get: (id: string) => apiClient.get(`/prompts/${id}`),
  create: (data: any) => apiClient.post('/prompts', data),
  update: (id: string, data: any) => apiClient.patch(`/prompts/${id}`, data),
  delete: (id: string) => apiClient.delete(`/prompts/${id}`),
  createVersion: (promptId: string, data: any) =>
    apiClient.post(`/prompts/${promptId}/versions`, data),
  getVersion: (promptId: string, versionId: string) =>
    apiClient.get(`/prompts/${promptId}/versions/${versionId}`),
  linkSource: (promptId: string, versionId: string, sourceId: string) =>
    apiClient.post(`/prompts/${promptId}/versions/${versionId}/sources/${sourceId}`),
  compare: (promptId: string, v1: string, v2: string) =>
    apiClient.get(`/prompts/${promptId}/compare`, { params: { v1, v2 } }),
};

// ─── Outputs ──────────────────────────────────────────────────────────────────

export const outputsApi = {
  list: (params?: any) => apiClient.get('/outputs', { params }),
  get: (id: string) => apiClient.get(`/outputs/${id}`),
  create: (data: any) => apiClient.post('/outputs', data),
  update: (id: string, data: any) => apiClient.patch(`/outputs/${id}`, data),
  delete: (id: string) => apiClient.delete(`/outputs/${id}`),
  diff: (id1: string, id2: string) => apiClient.get('/outputs/diff', { params: { id1, id2 } }),
  analyzeEmotions: (id: string) => apiClient.post(`/outputs/${id}/analyze-emotions`),
  attachImage: (id: string, formData: FormData) =>
    apiClient.post(`/outputs/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ─── Sources ──────────────────────────────────────────────────────────────────

export const sourcesApi = {
  list: (params?: any) => apiClient.get('/sources', { params }),
  get: (id: string) => apiClient.get(`/sources/${id}`),
  uploadFile: (formData: FormData) =>
    apiClient.post('/sources/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  createFromText: (data: any) => apiClient.post('/sources/text', data),
  createFromUrl: (data: any) => apiClient.post('/sources/url', data),
  reprocess: (id: string) => apiClient.post(`/sources/${id}/reprocess`),
  delete: (id: string) => apiClient.delete(`/sources/${id}`),
};

// ─── Emotions ─────────────────────────────────────────────────────────────────

export const emotionsApi = {
  list: (params?: any) => apiClient.get('/emotions', { params }),
  get: (id: string) => apiClient.get(`/emotions/${id}`),
  stats: () => apiClient.get('/emotions/stats'),
  aggregate: (targetType?: string) =>
    apiClient.get('/emotions/aggregate', { params: { targetType } }),
};
