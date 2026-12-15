// src/context/ThemeContext.js
import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

export const ThemeContext = createContext();
const CACHE_KEY = 'gl_customer_app_config_v1';
const DEFAULTS = {
  primary: '#1a3c2e', secondary: '#c9a96e', accent: '#f4ead8',
  background: '#f8f5f0', text: '#1a1a1a', textLight: '#6b7280',
  white: '#ffffff', border: '#e8e0d4', error: '#dc2626', success: '#065f46', card: '#ffffff',
};
const DEFAULT_CONFIG = {
  app_name: '', welcome_text: '', logo_path: '', hero_image: '',
  primary_color: DEFAULTS.primary, secondary_color: DEFAULTS.secondary,
  accent_color: DEFAULTS.accent, hero_overlay_opacity: 50,
  onboarding_slides: [], home_sections: [], labels: {}, features: {},
  support: {}, social_links: {}, maintenance: { enabled: false, message: '' },
  config_revision: 0,
};

function normalizeConfig(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    ...DEFAULT_CONFIG, ...value,
    labels: { ...DEFAULT_CONFIG.labels, ...(value.labels || {}) },
    features: { guest_booking: true, promo_codes: true, cash_payment: true, qr_payment: true, online_payment: true, ...(value.features || {}) },
    support: { ...DEFAULT_CONFIG.support, ...(value.support || {}) },
    social_links: { ...DEFAULT_CONFIG.social_links, ...(value.social_links || {}) },
    maintenance: { ...DEFAULT_CONFIG.maintenance, ...(value.maintenance || {}) },
    onboarding_slides: Array.isArray(value.onboarding_slides) ? value.onboarding_slides.slice(0, 6) : [],
    home_sections: Array.isArray(value.home_sections) ? value.home_sections.slice(0, 12) : [],
  };
}

function videoFile(url) { return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || ''); }

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(DEFAULTS);
  const [hotel, setHotel] = useState({ name: '', tagline: '', currency_symbol: '₨', default_currency: 'NPR', hero_video_path: null, hero_image_path: null, hero_type: null });
  const [appConfig, setAppConfig] = useState(DEFAULT_CONFIG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const apply = (rawConfig, legacy) => {
      if (!active) return;
      const cfg = normalizeConfig(rawConfig);
      const d = legacy || {};
      const t = d.theme || {};
      const h = d.hotel || {};
      const lt = t.layout_theme || 'lumiere';
      const order = [lt, 'lumiere', 'azure', 'noir'];
      const firstOf = kind => { for (const n of order) if (t[`${n}_hero_${kind}`]) return t[`${n}_hero_${kind}`]; return null; };
      let heroVideo = firstOf('video');
      let heroImage = cfg.hero_image || firstOf('image');
      if (!heroVideo && !heroImage && t.hero_video_url) {
        if (t.hero_type === 'video' || videoFile(t.hero_video_url)) heroVideo = t.hero_video_url;
        else heroImage = t.hero_video_url;
      }
      let heroSlides = [];
      try { const raw = t.hero_slides ? (Array.isArray(t.hero_slides) ? t.hero_slides : JSON.parse(t.hero_slides)) : []; heroSlides = Array.isArray(raw) ? raw.filter(x => x && x.url) : []; } catch {}
      const overlay = Number(cfg.hero_overlay_opacity);
      const legacyOverlay = Number(t.hero_overlay_opacity);
      const heroOverlay = Number.isFinite(overlay) ? Math.min(Math.max(overlay / 100, 0), 0.95) : Number.isFinite(legacyOverlay) ? Math.min(Math.max(legacyOverlay, 0), 0.95) : 0.5;
      setAppConfig(cfg);
      setTheme({ ...DEFAULTS,
        primary: cfg.primary_color || t.primary_color || DEFAULTS.primary,
        secondary: cfg.secondary_color || t.secondary_color || DEFAULTS.secondary,
        accent: cfg.accent_color || DEFAULTS.accent,
        background: t.background_color || DEFAULTS.background,
        text: t.text_color || DEFAULTS.text,
        fontHeading: cfg.font_heading || undefined,
        fontBody: cfg.font_body || undefined,
      });
      setHotel({ ...h,
        name: cfg.app_name || h.name || cfg.hotel_name || '',
        app_name: cfg.app_name || h.name || '',
        tagline: cfg.welcome_text || h.tagline || '',
        logo_path: cfg.logo_path || h.logo_path || '',
        hero_video_path: heroVideo,
        hero_image_path: heroImage,
        hero_slides: heroSlides,
        hero_overlay: heroOverlay,
        hero_type: heroSlides.length ? 'slides' : heroVideo ? 'video' : heroImage ? 'image' : null,
        currency_symbol: h.currency_symbol || '₨',
        default_currency: h.default_currency || 'NPR',
      });
    };

    const load = async () => {
      // Render a cached published configuration immediately when available.
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached && active) { const parsed = JSON.parse(cached); apply(parsed.config || parsed, parsed.legacy || null); }
      } catch {}
      try {
        const [configResponse, legacyResponse] = await Promise.all([
          api.get('/public/app-config', { timeout: 12000 }),
          api.get('/public/settings', { timeout: 12000 }).catch(() => ({ data: {} })),
        ]);
        const cfg = normalizeConfig(configResponse.data);
        if (active) {
          apply(cfg, legacyResponse.data || {});
          AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ config: cfg, legacy: legacyResponse.data || {} })).catch(() => {});
        }
      } catch {
        // Keep cached settings if present; otherwise apply safe defaults and legacy hotel data.
        if (active) {
          try { const cached = await AsyncStorage.getItem(CACHE_KEY); if (cached) { const parsed = JSON.parse(cached); apply(parsed.config || parsed, parsed.legacy || null); } else apply(DEFAULT_CONFIG, null); }
          catch { apply(DEFAULT_CONFIG, null); }
        }
      } finally { if (active) setReady(true); }
    };
    const hardTimeout = setTimeout(() => { if (active) setReady(true); }, 5000);
    load().finally(() => clearTimeout(hardTimeout));
    return () => { active = false; clearTimeout(hardTimeout); };
  }, []);

  return <ThemeContext.Provider value={{ theme, hotel, appConfig, ready }}>{children}</ThemeContext.Provider>;
};
export const useTheme = () => useContext(ThemeContext);
