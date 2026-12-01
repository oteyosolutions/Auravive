import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import authService from '../services/auth';

export const AuthContext = createContext(null);

// One shared copy of the logged-in user for the whole app, so the navbar,
// profile page and route guards always agree.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getCurrentUser());

  const refreshUser = useCallback(async () => {
    const profile = await authService.fetchProfile();
    setUser(profile);
    return profile;
  }, []);

  // Show the saved user instantly, then quietly confirm it with the server.
  useEffect(() => {
    if (authService.isLoggedIn()) {
      refreshUser().catch(() => {});
    }
  }, [refreshUser]);

  // Keep several browser tabs in step (for example logging out in one).
  useEffect(() => {
    const onStorage = (event) => {
      if (
        event.key === null ||
        event.key === 'user' ||
        event.key === 'access_token'
      ) {
        setUser(authService.getCurrentUser());
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await authService.login(email, password);
    setUser(response.user);
    return response;
  }, []);

  const register = useCallback(
    (userData) => authService.register(userData),
    []
  );

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (data) => {
    const updated = await authService.updateProfile(data);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading: false,
      login,
      register,
      logout,
      updateProfile,
      refreshUser,
      isAuthenticated: !!user,
      isPremium: user?.plan_type === 'premium',
    }),
    [user, login, register, logout, updateProfile, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;