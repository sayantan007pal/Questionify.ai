import axios, { AxiosError, AxiosInstance } from 'axios';
import { apiLogger } from './logger';
import { JDRequirements } from '@/types';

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
    apiLogger.debug(`${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    apiLogger.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => {
    apiLogger.debug(`Response ${response.status} from ${response.config.url}`);
    return response;
  },
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url;
    
    apiLogger.error(`API Error: ${status} from ${url}`, error.message);
    
    if (status === 401) {
      // Token expired or invalid
      if (typeof window !== 'undefined') {
        apiLogger.warn('Token expired, redirecting to login');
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

export const requestsAPI = {
  startMultiAgent: (generationId: string) =>
    api.post(`/requests/${generationId}/start`),
  getStatus: (requestId: string) =>
    api.get(`/requests/${requestId}/status`),
  getQuestions: (requestId: string, statusFilter: 'approved' | 'all' = 'approved') =>
    api.get(`/requests/${requestId}/questions`, { params: { status: statusFilter } }),
  editQuestion: (questionId: string, data: {
    content?: string;
    explanation?: string;
    options?: Array<{ text: string; isCorrect: boolean }>;
    correctAnswer?: string;
    editReason?: string;
  }) =>
    api.put(`/requests/questions/${questionId}/edit`, data),
  regenerateQuestion: (questionId: string, feedback?: string) =>
    api.post(`/requests/questions/${questionId}/regenerate`, { feedback }),
  bulkRegenerate: (questionIds: string[], feedback?: string) =>
    api.post('/requests/questions/bulk-regenerate', { questionIds, feedback }),
  getAgentHealth: () =>
    api.get('/requests/agents/health'),
};

// ===========================================
// V3 Coding Generation API
// ===========================================
export const codingGenerationsAPI = {
  create: (data: { jdText?: string; jdRequirements: JDRequirements }) =>
    api.post('/generations/coding', data),
  getList: (page = 1, limit = 10) =>
    api.get(`/generations/coding/list?page=${page}&limit=${limit}`),
  getStatus: (generationId: string) =>
    api.get(`/coding-questions/${generationId}/status`),
};

// V3 Coding Questions API
export const codingQuestionsAPI = {
  getByGeneration: (generationId: string) =>
    api.get(`/coding-questions/${generationId}`),
  getStatus: (generationId: string) =>
    api.get(`/coding-questions/${generationId}/status`),
  getQuestion: (questionId: string) =>
    api.get(`/coding-questions/question/${questionId}`),
  execute: (questionId: string, language: string, customCode?: string) =>
    api.post(`/coding-questions/question/${questionId}/execute`, { language, customCode }),
  executeAll: (questionId: string) =>
    api.post(`/coding-questions/question/${questionId}/execute-all`),
  exportQuestions: (generationId: string, status = 'approved') =>
    api.get(`/coding-questions/${generationId}/export?status=${status}`, {
      responseType: 'blob',
    }),
};

export default api;

