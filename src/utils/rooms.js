// src/utils/rooms.js
// The website API (/api/rooms) returns ROOM CATEGORIES. `images` is an array of path strings,
// and `availability` is only set when check_in/check_out were sent.
export const roomName   = r => r?.name || r?.category_name || 'Room';
export const roomPrice  = r => parseFloat(r?.base_price ?? r?.price_per_night ?? 0) || 0;
export const roomImages = r => (r?.images || []).map(i => (typeof i === 'string' ? i : i?.image_path)).filter(Boolean);
export const roomAvailable = r => (r?.availability ? Number(r.availability.available_rooms) > 0 : true);
export const roomSoldOut   = r => !!r?.availability && Number(r.availability.available_rooms) <= 0;

export const todayStr = (offsetDays = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
