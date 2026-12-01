import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL });

// Attach the saved token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sicp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Uploaded files live on the server root, not under /api
export const fileUrl = (path) => API_URL.replace(/\/api$/, '') + path;

export const errorText = (err) => err.response?.data?.message || 'Could not reach the server. Try again.';

export default api;
