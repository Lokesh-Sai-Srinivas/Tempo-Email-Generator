import axios from 'axios';

// Create axios instance with base URL and default headers
const api = axios.create({
  baseURL: 'http://localhost:5001', // Using our test server
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for cookies/sessions
});

// Add a request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    // Handle errors
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      const { status, data } = error.response;
      
      if (status === 401) {
        // Handle unauthorized (e.g., redirect to login)
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      
      return Promise.reject({
        status,
        message: data?.message || 'An error occurred',
        errors: data?.errors,
      });
    } else if (error.request) {
      // The request was made but no response was received
      return Promise.reject({
        status: 500,
        message: 'No response from server. Please check your connection.',
      });
    } else {
      // Something happened in setting up the request that triggered an Error
      return Promise.reject({
        status: 500,
        message: error.message || 'An error occurred',
      });
    }
  }
);

// 1secmail API (for temporary email generation)
export const secmailAPI = {
  generate: () => api.get('/1secmail/generate'),
  getMessages: (email, page = 1, limit = 20) => 
    api.get('/1secmail/messages', { params: { email, page, limit } }),
  getMessageDetails: (messageId, email) => 
    api.get(`/1secmail/messages/${messageId}`, { params: { email } }),
};

// Email API (for saved emails)
export const emailAPI = {
  create: (emailData) => api.post('/emails', emailData),
  getAll: () => api.get('/emails'),
  getById: (id) => api.get(`/emails/${id}`),
  update: (id, updateData) => api.patch(`/emails/${id}`, updateData),
  delete: (id) => api.delete(`/emails/${id}`),
  getStats: () => api.get('/emails/stats'),
  getMessages: (emailId, page = 1, limit = 20) => 
    api.get(`/emails/${emailId}/messages?page=${page}&limit=${limit}`),
  checkExists: (address) => api.head(`/emails/check/${address}`),
  validate: (address, password) => 
    api.post('/emails/validate', { address, password }),
};

// Message API
export const messageAPI = {
  getAll: (params = {}) => api.get('/messages', { params }),
  getById: (id) => api.get(`/messages/${id}`),
  delete: (id) => api.delete(`/messages/${id}`),
  search: (query, params = {}) => 
    api.get('/messages/search', { params: { query, ...params } }),
  getStats: () => api.get('/messages/stats'),
  markAsRead: (id) => api.patch(`/messages/${id}/read`),
  markAsUnread: (id) => api.patch(`/messages/${id}/unread`),
};

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => api.post('/auth/refresh-token'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post(`/auth/reset-password/${token}`, { newPassword }),
  verifyEmail: (token) => api.post(`/auth/verify-email/${token}`),
  getMe: () => api.get('/auth/me'),
  updateProfile: (userData) => api.put('/auth/me', userData),
  changePassword: (currentPassword, newPassword) => 
    api.put('/auth/change-password', { currentPassword, newPassword })
};

export default api;
