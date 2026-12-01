import api, { clearSession } from './api';

export const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login/', { email, password });
    const { access, refresh, user } = response.data;
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    localStorage.setItem('user', JSON.stringify(user));
    return { user, access, refresh };
  },

  register: async (userData) => {
    const response = await api.post('/auth/register/', userData);
    return response.data;
  },

  logout: () => {
    clearSession();
  },

  isLoggedIn: () => !!localStorage.getItem('access_token'),

  getCurrentUser: () => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      // A damaged saved value must never crash the app.
      clearSession();
      return null;
    }
  },

  // Gets the latest profile from the server (for example after an admin
  // changes the plan) and saves it.
  fetchProfile: async () => {
    const response = await api.get('/auth/profile/');
    localStorage.setItem('user', JSON.stringify(response.data));
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.patch('/auth/profile/', data);
    const user = response.data;
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  },
};

export default authService;