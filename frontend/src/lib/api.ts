import axios, { AxiosError, AxiosInstance } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { email: string; name: string; password: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  
  getMe: () => api.get('/auth/me'),
  
  logout: () => api.post('/auth/logout'),
};

// Generations API
export const generationsAPI = {
  create: (data: { sourceContent: string; requirements: Record<string, unknown> }) =>
    api.post('/generations', data),
  
  getAll: (page = 1, limit = 10) =>
    api.get(`/generations?page=${page}&limit=${limit}`),
  
  getById: (id: string) =>
    api.get(`/generations/${id}`),
  
  getProgress: (id: string) =>
    api.get(`/generations/${id}/progress`),
  
  updateRequirements: (id: string, requirements: Record<string, unknown>) =>
    api.put(`/generations/${id}/requirements`, { requirements }),
  
  start: (id: string) =>
    api.post(`/generations/${id}/start`),
  
  delete: (id: string) =>
    api.delete(`/generations/${id}`),
};

// Questions API
export const questionsAPI = {
  getByGeneration: (generationId: string) =>
    api.get(`/questions/generation/${generationId}`),
  
  getById: (id: string) =>
    api.get(`/questions/${id}`),
  
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/questions/${id}`, data),
  
  regenerate: (id: string, feedback?: string) =>
    api.post(`/questions/${id}/regenerate`, { feedback }),
  
  bulkRegenerate: (generationId: string, questionIds: string[]) =>
    api.post(`/questions/generation/${generationId}/regenerate`, { questionIds }),
  
  delete: (id: string) =>
    api.delete(`/questions/${id}`),
};

// Conversations API
export const conversationsAPI = {
  get: (generationId: string) =>
    api.get(`/conversations/${generationId}`),
  
  getStatus: (generationId: string) =>
    api.get(`/conversations/${generationId}/status`),
  
  start: (generationId: string) =>
    api.post(`/conversations/${generationId}/start`),
  
  sendMessage: (generationId: string, message: string) =>
    api.post(`/conversations/${generationId}/message`, { message }),
  
  clear: (generationId: string) =>
    api.delete(`/conversations/${generationId}`),
};

// Files API
export const filesAPI = {
  generate: (data: { generationId: string; formats?: string[]; options?: Record<string, unknown> }) =>
    api.post('/files/generate', data),
  
  getByGeneration: (generationId: string) =>
    api.get(`/files/generation/${generationId}`),
  
  getDownloadUrl: (id: string) =>
    api.get(`/files/${id}/download`),
  
  delete: (id: string) =>
    api.delete(`/files/${id}`),
};

export default api;
