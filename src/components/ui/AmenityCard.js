// Amenity card (photo, name, short text) used on Home and on the amenities list. Everything comes from the website.
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { imgUrl } from '../../services/config';

export const amenityIcon = (a) =>
  (a?.icon && !/^[A-Za-z0-9_-]+$/.test(a.icon)) ? a.icon : '✦';   // lucide names like "UtensilsCrossed" are not drawable here

export default function AmenityCard({ amenity, onPress, style }) {
  const { theme } = useTheme();
  const pic = imgUrl(amenity.image_path);
  const blurb = amenity.short_description || amenity.description || '';
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}
      style={[s.card, { backgroundColor: theme.white, borderColor: theme.border }, style]}>
      {pic
        ? <Image source={{ uri: pic }} style={s.img} />
        : <View style={[s.img, s.ph, { backgroundColor: theme.primary + '14' }]}><Text style={{ fontSize: 40 }}>{amenityIcon(amenity)}</Text></View>}
      <View style={s.body}>
        {!!amenity.category && <Text style={[s.cat, { color: theme.secondary }]}>{String(amenity.category).toUpperCase()}</Text>}
        <Text style={[s.name, { color: theme.primary }]} numberOfLines={2}>{amenity.name}</Text>
        {!!blurb && <Text style={[s.desc, { color: theme.textLight }]} numberOfLines={2}>{blurb}</Text>}
        <Text style={[s.more, { color: theme.primary }]}>View details →</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  img: { width: '100%', height: 150 },
  ph: { alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16 },
  cat: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  name: { fontSize: 19, fontWeight: '800', marginBottom: 6 },
  desc: { fontSize: 13.5, lineHeight: 19 },
  more: { fontSize: 13, fontWeight: '800', marginTop: 10 },
});
