// Some hotels attach photos to individual rooms instead of the room category. GET /rooms only returns
// category photos, so for categories without any we borrow the first photo of one of their rooms
// (the same data the website's category page shows).
import api from '../services/api';
import { roomImages } from './rooms';

const cache = {};   // slug -> image list (so Home and Rooms don't ask twice)

export async function fillMissingImages(rooms) {
  const missing = rooms.filter(r => r?.slug && roomImages(r).length === 0);
  if (!missing.length) return rooms;
  const found = {};
  await Promise.all(missing.map(async r => {
    if (cache[r.slug]) { if (cache[r.slug].length) found[r.id] = cache[r.slug]; return; }
    try {
      const { data } = await api.get(`/rooms/${r.slug}`);
      const imgs = [...new Set([...roomImages(data), ...(data.individual_rooms || []).flatMap(x => roomImages(x))])];
      cache[r.slug] = imgs;
      if (imgs.length) found[r.id] = imgs;
    } catch {}
  }));
  return rooms.map(r => (found[r.id] ? { ...r, images: found[r.id] } : r));
}
