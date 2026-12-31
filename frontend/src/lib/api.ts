import axios, { AxiosError, AxiosInstance } from 'axios';
import { apiLogger } from './logger';
import { JDRequirements } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Calls that wait for the AI or for code to run can take minutes; the server keeps working if we give up early
const SLOW = { timeout: 180_000 };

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
    api.post(`/questions/${id}/regenerate`, { feedback }, SLOW),
  
  bulkRegenerate: (generationId: string, questionIds: string[]) =>
    api.post(`/questions/generation/${generationId}/regenerate`, { questionIds }, SLOW),
  
  delete: (id: string) =>
    api.delete(`/questions/${id}`),
};

/** The events of a chat answer received so far; the last one may still be incomplete. */
export const readEvents = (body: string): { text?: string; success?: boolean; message?: string; data?: unknown }[] =>
  body.split('\n\n').slice(0, -1).map((event) => JSON.parse(event.slice('data: '.length)));

/** Posts to a chat endpoint, passing on the AI's text while it is written. Resolves and rejects like `api.post`. */
async function postChat(url: string, body: unknown, onText: (textSoFar: string) => void) {
  const response = await api.post(url, body, {
    ...SLOW,
    headers: { Accept: 'text/event-stream' },
    onDownloadProgress: ({ event }) => {
      const text = readEvents((event.target as XMLHttpRequest).responseText).at(-1)?.text;
      if (text) onText(text);
    },
  });
  const data = readEvents(response.data).at(-1);
  if (!data?.success) throw { response: { data } };
  return { ...response, data };
}

// Conversations API
export const conversationsAPI = {
  get: (generationId: string) =>
    api.get(`/conversations/${generationId}`),
  
  getStatus: (generationId: string) =>
    api.get(`/conversations/${generationId}/status`),
  
  start: (generationId: string, onText: (textSoFar: string) => void) =>
    postChat(`/conversations/${generationId}/start`, undefined, onText),
  
  sendMessage: (generationId: string, message: string, onText: (textSoFar: string) => void) =>
    postChat(`/conversations/${generationId}/message`, { message }, onText),
  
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

// ===========================================
// V3 Coding Generation API
// ===========================================
export const codingGenerationsAPI = {
  create: (data: { jdText?: string; jdRequirements: JDRequirements }) =>
    api.post('/generations/coding', data),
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
    api.post(`/coding-questions/question/${questionId}/execute`, { language, customCode }, SLOW),
  executeAll: (questionId: string) =>
    api.post(`/coding-questions/question/${questionId}/execute-all`, undefined, SLOW),
  exportQuestions: (generationId: string, status = 'approved') =>
    api.get(`/coding-questions/${generationId}/export?status=${status}`, {
      responseType: 'blob',
    }),
};

export default api;

