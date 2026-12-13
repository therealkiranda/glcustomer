// src/context/ThemeContext.js
import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

export const ThemeContext = createContext();

const DEFAULTS = {
  primary: '#1a3c2e', secondary: '#c9a96e', background: '#f8f5f0',
  text: '#1a1a1a', textLight: '#6b7280', white: '#ffffff',
  border: '#e8e0d4', error: '#dc2626', success: '#065f46', card: '#ffffff',
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme]   = useState(DEFAULTS);
  const [hotel, setHotel]   = useState({
    name: '', tagline: '', currency_symbol: 'Rs', default_currency: 'NPR',
    hero_video_path: null, hero_image_path: null, hero_type: null,
  });
  const [ready, setReady]   = useState(false);

  useEffect(() => {
    const hardTimeout = setTimeout(() => setReady(true), 4000);

    api.get('/public/settings')
      .then(r => {
        const d = r.data;

        // ── Theme colours ────────────────────────────────────
        if (d?.theme) {
          setTheme({
            ...DEFAULTS,
            primary:    d.theme.primary_color    || DEFAULTS.primary,
            secondary:  d.theme.secondary_color  || DEFAULTS.secondary,
            background: d.theme.background_color || DEFAULTS.background,
            text:       d.theme.text_color       || DEFAULTS.text,
          });
        }

        // ── Hotel info + hero video from theme_settings ──────
        // Backend returns theme row which has lumiere_hero_video / hero_video_url
        // Map whichever field is set into a single hero_video_path
        const t = d?.theme || {};
        // Use the hero media of the theme that is active on the website (layout_theme),
        // then fall back to any other theme's media. The website only plays the video when
        // Admin → Theme → Hero type is "video", so the app does the same.
        // Same rule as the website Home page: theme video → theme image → generic hero_video_url
        // (the website decides image vs video from hero_type; we also look at the file extension).
        const lt = t.layout_theme || 'lumiere';
        const order = [lt, 'lumiere', 'azure', 'noir'];
        const firstOf = (kind) => {
          for (const n of order) if (t[`${n}_hero_${kind}`]) return t[`${n}_hero_${kind}`];
          return null;
        };
        const isVideoFile = (u) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u || '');
        let heroVideo = firstOf('video');
        let heroImage = heroVideo ? null : firstOf('image');
        if (!heroVideo && !heroImage && t.hero_video_url) {
          if (t.hero_type === 'video' || isVideoFile(t.hero_video_url)) heroVideo = t.hero_video_url;
          else if (t.hero_type === 'image' || !t.hero_type) heroImage = t.hero_video_url;
        }
        let heroSlides = [];
        try {
          const raw = t.hero_slides ? (Array.isArray(t.hero_slides) ? t.hero_slides : JSON.parse(t.hero_slides)) : [];
          heroSlides = Array.isArray(raw) ? raw.filter(x => x && x.url) : [];
        } catch { heroSlides = []; }
        const ov = parseFloat(t.hero_overlay_opacity);
        const heroOverlay = Number.isFinite(ov) ? Math.min(Math.max(ov, 0), 0.95) : 0.45;

        if (d?.hotel) {
          setHotel({
            ...d.hotel,
            hero_video_path: heroVideo,
            hero_image_path: heroImage,
            hero_slides: heroSlides,
            hero_overlay: heroOverlay,
            hero_type: heroSlides.length ? 'slides' : heroVideo ? 'video' : heroImage ? 'image' : null,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(hardTimeout);
        setReady(true);
      });

    return () => clearTimeout(hardTimeout);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, hotel, ready }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
