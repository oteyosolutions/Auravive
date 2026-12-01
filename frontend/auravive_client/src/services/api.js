import axios from 'axios';

// In production the live backend is the default. When developing locally the
// default is your own computer, so testing can never touch real data.
// Set REACT_APP_API_URL to override either one.
const API_URL =
  process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://auravive-p1cr.onrender.com/api'
    : 'http://localhost:8000/api');

// A 401 from these means "wrong credentials", not "expired session".
const AUTH_PATHS = ['/auth/login/', '/auth/register/', '/auth/refresh/'];

export const clearSession = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
};

const api = axios.create({
  baseURL: API_URL,
  // Render's free tier can take up to a minute to wake up.
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add access token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// One shared refresh, so several failing requests do not each refresh.
let refreshPromise = null;

const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem('refresh_token');

  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await axios.post(`${API_URL}/auth/refresh/`, {
    refresh: refreshToken,
  });

  localStorage.setItem('access_token', response.data.access);

  if (response.data.refresh) {
    localStorage.setItem('refresh_token', response.data.refresh);
  }

  return response.data.access;
};

// Handle expired access token
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const isAuthRequest =
      originalRequest &&
      AUTH_PATHS.some((path) => (originalRequest.url || '').includes(path));

    const canTryRefresh =
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthRequest &&
      localStorage.getItem('refresh_token');

    if (!canTryRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      clearSession();

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;