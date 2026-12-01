import axios from 'axios';
import { store } from '../store';
import { logout } from '../store/slices/authSlice';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor – attach JWT
api.interceptors.request.use(config => {
  const token = localStorage.getItem('triply_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor – handle 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      store.dispatch(logout());
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// API helpers
export const authAPI = {
  register: (data: { name: string; email: string; password: string; confirmPassword: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  forgotPassword: (data: { email: string }) => api.post('/auth/forgot-password', data),
  resetPassword: (data: { token: string; password: string; confirmPassword: string }) =>
    api.post('/auth/reset-password', data),
  logout: () => api.post('/auth/logout'),
  getProviders: () => api.get('/auth/providers'),
  exchangeOAuthCode: (code: string) => api.post('/auth/oauth/exchange', { code }),
  unlinkOAuthProvider: (provider: string) => api.delete(`/auth/oauth/${provider}`),
};

export function getOAuthRedirectUrl(
  provider: 'google' | 'github' | 'apple',
  redirect = '/dashboard',
  linkToken?: string
) {
  const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
  const params = new URLSearchParams({ redirect });
  if (linkToken) params.set('linkToken', linkToken);
  return `${base}/auth/oauth/${provider}?${params.toString()}`;
}

export const userAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data: Record<string, unknown>) => api.put('/users/me', data),
};

export const destinationAPI = {
  getAll: (params?: Record<string, string | number>) => api.get('/destinations', { params }),
  getById: (id: string) => api.get(`/destinations/${id}`),
  search: (q: string) => api.get('/destinations/search', { params: { q } }),
  searchGlobal: (q: string) => api.get('/destinations/search-global', { params: { q } }),
  resolve: (data: Record<string, unknown>) => api.post('/destinations/resolve', data),
  getRecommendations: (id: string) => api.get(`/destinations/${id}/recommendations`),
};

export const attractionAPI = {
  getAll: (params?: Record<string, string>) => api.get('/attractions', { params }),
  getById: (id: string) => api.get(`/attractions/${id}`),
};

export const tripAPI = {
  getAll: (params?: Record<string, string | number>) => api.get('/trips', { params }),
  create: (data: Record<string, unknown>) => api.post('/trips', data),
  getById: (id: string) => api.get(`/trips/${id}`),
  update: (id: string, data: Record<string, unknown>) => api.put(`/trips/${id}`, data),
  duplicate: (id: string) => api.post(`/trips/${id}/duplicate`),
  delete: (id: string) => api.delete(`/trips/${id}`),
  getItinerary: (id: string) => api.get(`/trips/${id}/itinerary`),
  addDay: (tripId: string, data?: { title?: string }) => api.post(`/trips/${tripId}/itinerary/days`, data || {}),
};

export const itineraryAPI = {
  addActivity: (dayId: string, data: Record<string, unknown>) =>
    api.post(`/itinerary/days/${dayId}/activities`, data),
  updateActivity: (id: string, data: Record<string, unknown>) =>
    api.put(`/itinerary/activities/${id}`, data),
  deleteActivity: (id: string) => api.delete(`/itinerary/activities/${id}`),
  updateDay: (id: string, data: Record<string, unknown>) => api.put(`/itinerary/days/${id}`, data),
  deleteDay: (id: string) => api.delete(`/itinerary/days/${id}`),
  reorderActivities: (activities: { id: string; orderIndex: number }[]) =>
    api.post('/itinerary/activities/reorder', { activities }),
};

export const expenseAPI = {
  getAll: (tripId: string) => api.get(`/trips/${tripId}/expenses`),
  add: (tripId: string, data: Record<string, unknown>) =>
    api.post(`/trips/${tripId}/expenses`, data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/expenses/${id}`, data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
};

export const savedPlaceAPI = {
  getAll: () => api.get('/saved-places'),
  save: (data: { destinationId?: string; attractionId?: string }) =>
    api.post('/saved-places', data),
  remove: (id: string) => api.delete(`/saved-places/${id}`),
};

export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const currencyAPI = {
  getRates: () => api.get('/currency/rates'),
};
