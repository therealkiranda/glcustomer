// All hotel amenities (GET /public/amenities) — opened from "Explore more amenities" on Home.
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import AppStatusBar from '../../components/ui/AppStatusBar';
import { useTheme } from '../../context/ThemeContext';
import AmenityCard from '../../components/ui/AmenityCard';
import api from '../../services/api';

export default function AmenitiesScreen({ navigation }) {
  const { theme } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get('/public/amenities');
      setItems(Array.isArray(data) ? data : (data?.data || data?.amenities || []));
    } catch {}
    setLoading(false); setRefreshing(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />
      <View style={[s.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={s.back}>←</Text>
        </TouchableOpacity>
        <Text style={s.title}>Amenities</Text>
        <Text style={s.sub}>{loading ? 'Loading…' : `${items.length} amenities`}</Text>
      </View>
      {loading
        ? <ActivityIndicator style={{ marginTop: 40 }} color={theme.primary} />
        : <FlatList
            data={items}
            keyExtractor={(a, i) => String(a.id ?? a.slug ?? i)}
            contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
            renderItem={({ item }) => <AmenityCard amenity={item} onPress={() => navigation.navigate('AmenityDetail', { amenity: item })} />}
            ListEmptyComponent={<Text style={{ textAlign: 'center', color: theme.textLight, marginTop: 40 }}>No amenities to show yet.</Text>}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { if (refreshing) return; setRefreshing(true); load(); }} tintColor={theme.primary} />}
          />}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 20 },
  back: { color: '#fff', fontSize: 24, marginBottom: 10 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 4 },
});
