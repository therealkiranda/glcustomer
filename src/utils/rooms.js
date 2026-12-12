// src/utils/rooms.js
// GET /api/rooms returns ROOM CATEGORIES (`images` = array of path strings; `availability` only when dates are sent).
// GET /api/rooms/available returns individual physical ROOMS with a stay price already worked out.
export const roomName   = r => r?.name || r?.category_name || 'Room';
export const roomPrice  = r => parseFloat(r?.base_price ?? r?.average_rate ?? r?.current_price ?? 0) || 0;
export const roomImages = r => (r?.images || []).map(i => (typeof i === 'string' ? i : i?.image_path)).filter(Boolean);
export const roomAvailable = r => (r?.availability ? Number(r.availability.available_rooms) > 0 : true);
export const roomSoldOut   = r => !!r?.availability && Number(r.availability.available_rooms) <= 0;

// "YYYY-MM-DD" in the device's local time (never toISOString → that shifts the day in UTC+5:45).
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayStr = (offsetDays = 0) => { const d = new Date(); d.setDate(d.getDate() + offsetDays); return ymd(d); };
export const addDaysStr = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
export const fmtDate = s => {
  if (!s) return '—';
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
};
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const guestsText = (a, c) => `${plural(a, 'adult')}${c > 0 ? `, ${plural(c, 'child').replace('childs', 'children')}` : ''}`;

export const PAYMENT_LABELS = {
  cash: 'Pay at hotel', qr_transfer: 'QR / Bank transfer', card: 'Card (online)', bank_transfer: 'Bank transfer',
};
export const payLabel = m => PAYMENT_LABELS[m] || String(m || '—').replace(/_/g, ' ');
