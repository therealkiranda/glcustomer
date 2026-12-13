// One amenity (GET /public/amenities/:slug).
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, StyleSheet } from 'react-native';
import AppStatusBar from '../../components/ui/AppStatusBar';
import { useTheme } from '../../context/ThemeContext';
import { amenityIcon } from '../../components/ui/AmenityCard';
import api from '../../services/api';
import { imgUrl } from '../../services/config';

export default function AmenityDetailScreen({ route, navigation }) {
  const { theme } = useTheme();
  const [a, setA] = useState(route.params?.amenity || {});

  useEffect(() => {
    const slug = route.params?.amenity?.slug;
    if (!slug) return;
    let alive = true;
    api.get(`/public/amenities/${slug}`).then(r => { if (alive && r.data?.id) setA(prev => ({ ...prev, ...r.data })); }).catch(() => {});
    return () => { alive = false; };
  }, [route.params?.amenity?.slug]);

  const pic = imgUrl(a.image_path);
  const facts = [
    a.opening_hours && ['🕐', 'Opening hours', a.opening_hours],
    a.location && ['📍', 'Location', a.location],
    a.price_info && ['💳', 'Price', a.price_info],
    a.category && ['🏷', 'Category', String(a.category).replace(/^./, c => c.toUpperCase())],
  ].filter(Boolean);

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          {pic
            ? <Image source={{ uri: pic }} style={s.heroImg} />
            : <View style={[s.heroImg, { backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 72 }}>{amenityIcon(a)}</Text></View>}
          <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}><Text style={s.backTxt}>←</Text></TouchableOpacity>
        </View>
        <View style={{ padding: 22 }}>
          <Text style={[s.name, { color: theme.primary }]}>{a.name}</Text>
          {!!a.short_description && <Text style={[s.short, { color: theme.textLight }]}>{a.short_description}</Text>}
          {!!a.description && (
            <View style={[s.card, { backgroundColor: theme.white }]}>
              <Text style={[s.body, { color: theme.text }]}>{a.description}</Text>
            </View>
          )}
          {facts.length > 0 && (
            <View style={[s.card, { backgroundColor: theme.white }]}>
              {facts.map(([icon, label, val]) => (
                <View key={label} style={[s.row, { borderBottomColor: theme.border }]}>
                  <Text style={{ fontSize: 16, width: 28 }}>{icon}</Text>
                  <Text style={[s.label, { color: theme.textLight }]}>{label}</Text>
                  <Text style={[s.val, { color: theme.text }]}>{val}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  hero: { height: 280 },
  heroImg: { width: '100%', height: 280 },
  back: { position: 'absolute', top: 52, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  backTxt: { color: '#fff', fontSize: 20, fontWeight: '700' },
  name: { fontSize: 28, fontWeight: '800', marginBottom: 6 },
  short: { fontSize: 15, marginBottom: 16 },
  card: { borderRadius: 16, padding: 18, marginBottom: 14 },
  body: { fontSize: 15, lineHeight: 24 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1 },
  label: { fontSize: 13, width: 110 },
  val: { flex: 1, fontSize: 14, fontWeight: '600' },
});
