// src/services/config.js
// Single place for the server address. Override at build time with
// EXPO_PUBLIC_API_URL (e.g. in eas.json "env" or a .env file) — no code change needed.
export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL || 'https://hotel.primelogic.com.np').replace(/\/+$/, '');
export const API_URL = `${API_ORIGIN}/api`;

// Turn a server-stored path ("uploads/x.jpg" or "/uploads/x.jpg") into a full URL.
export function imgUrl(path) {
  if (!path || typeof path !== 'string') return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}/${path.replace(/^\/+/, '')}`;
}
