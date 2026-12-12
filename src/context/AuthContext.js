// src/context/AuthContext.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { onUnauthorized } from '../services/api';

export const AuthContext = createContext();

const TOKEN_KEY = 'gl_guest_token';
const USER_KEY  = 'gl_guest_user';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // RootNavigator must never gate on this — SplashScreen handles startup sequencing.
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const saveSession = async (token, userData) => {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
  };

  const clearSession = useCallback(async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]).catch(() => {});
    if (mounted.current) setUser(null);
  }, []);

  // Fetch the full profile (login/register only return id, name and email).
  const refreshUser = useCallback(async () => {
    const r = await api.get('/auth/me');
    const userData = r.data?.user || r.data;
    if (mounted.current) setUser(userData);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData)).catch(() => {});
    return userData;
  }, []);

  const loadUser = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) return;
      const cached = await AsyncStorage.getItem(USER_KEY);
      if (cached) { try { setUser(JSON.parse(cached)); } catch {} }   // instant UI
      await refreshUser();                                            // then verify in the background
    } catch (e) {
      // Only an explicit "not allowed" means the token is bad. A network error / server hiccup
      // (offline start, API restarting) must NOT sign the guest out.
      const status = e?.response?.status;
      if (status === 401 || status === 403 || status === 404) await clearSession();
    }
  }, [refreshUser, clearSession]);

  useEffect(() => {
    mounted.current = true;
    loadUser();
    // api.js tells us when the server rejected the token mid-session
    const off = onUnauthorized(() => { if (mounted.current) setUser(null); });
    return () => { mounted.current = false; off(); };
  }, [loadUser]);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email: String(email).trim(), password });
    const userData = r.data.user || r.data;
    await saveSession(r.data.token, userData);
    setUser(userData);
    refreshUser().catch(() => {});
  };

  const register = async (data) => {
    const r = await api.post('/auth/register', data);
    const userData = r.data.user || r.data;
    await saveSession(r.data.token, userData);
    setUser(userData);
    refreshUser().catch(() => {});
  };

  // Used after a guest checkout that created an account (or to log straight in after booking)
  const logout = async () => { await clearSession(); };

  const updateUser = (data) => setUser(prev => ({ ...prev, ...data }));

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, loadUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
