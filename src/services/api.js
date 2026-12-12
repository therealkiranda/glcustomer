// src/services/api.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './config';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { Accept: 'application/json' },   // Content-Type is set per request (JSON by default, multipart for uploads)
});

const listeners = new Set();
export const onUnauthorized = fn => { listeners.add(fn); return () => listeners.delete(fn); };

api.interceptors.request.use(async config => {
  try {
    const token = await AsyncStorage.getItem('gl_guest_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return config;
});

api.interceptors.response.use(
  res => res,
  async err => {
    // A 401 on /auth/login just means a wrong password — only an expired/invalid token on any other call ends the session.
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !/\/auth\/(login|register)/.test(url)) {
      await AsyncStorage.multiRemove(['gl_guest_token', 'gl_guest_user']).catch(() => {});
      listeners.forEach(fn => { try { fn(); } catch {} });
    }
    return Promise.reject(err);
  }
);

// Human-readable message from any axios error (server message, offline, timeout…)
export function errMsg(e, fallback = 'Something went wrong. Please try again.') {
  if (e?.response?.data?.error) return String(e.response.data.error);
  if (e?.response?.data?.message) return String(e.response.data.message);
  if (e?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (e?.message === 'Network Error' || (!e?.response && e?.request)) return 'Cannot reach the hotel server. Check your internet connection and try again.';
  return e?.message || fallback;
}

export default api;
