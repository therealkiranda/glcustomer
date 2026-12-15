import { API_ORIGIN } from './config';

export function isFeatureEnabled(config, key, fallback = true) {
  const value = config?.features?.[key];
  return typeof value === 'boolean' ? value : fallback;
}

export function appAssetUrl(path) {
  if (!path || typeof path !== 'string') return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}/${path.replace(/^\/+/, '')}`;
}

export function getHomeSections(config) {
  const defaults = [
    { id: 'search', title: 'Find your stay', enabled: true },
    { id: 'featured_rooms', title: 'Featured Rooms', enabled: true },
    { id: 'amenities', title: 'Amenities', enabled: true },
    { id: 'reviews', title: 'Guest Reviews', enabled: true },
    { id: 'blog', title: 'Stories & updates', enabled: true },
  ];
  const configured = Array.isArray(config?.home_sections) && config.home_sections.length ? config.home_sections : defaults;
  return configured.filter(section => section && section.enabled !== false);
}
