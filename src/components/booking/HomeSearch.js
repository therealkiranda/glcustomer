// Home-screen search card — mirrors the website's BookingBar (check-in, check-out, nights, adults, children, room type).
// It only fills the booking state and opens booking Step 1; nothing else in the booking flow changes.
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useBooking } from '../../context/BookingContext';
import { RangePicker, Counter } from '../../screens/booking/BookingStep1Screen';
import { todayStr, addDaysStr, plural } from '../../utils/rooms';
import api from '../../services/api';

const nightsBetween = (a, b) => (a && b ? Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5) : 0);

export default function HomeSearch() {
  const { theme, hotel, appConfig } = useTheme();
  const { booking, updateBooking } = useBooking();
  const navigation = useNavigation();
  const [checkIn, setCheckIn]   = useState(booking.checkIn && booking.checkIn >= todayStr(0) ? booking.checkIn : todayStr(0));
  const [checkOut, setCheckOut] = useState(booking.checkOut && booking.checkOut > checkIn ? booking.checkOut : addDaysStr(checkIn, 1));
  const [adults, setAdults]     = useState(booking.adults || 1);
  const [children, setChildren] = useState(booking.children || 0);
  const [types, setTypes]       = useState([]);
  const [type, setType]         = useState('all');
  const [error, setError]       = useState('');

  useEffect(() => {
    let alive = true;
    api.get('/rooms').then(r => {
      const d = Array.isArray(r.data) ? r.data : (r.data?.data || []);
      if (alive) setTypes(d.map(x => ({ id: x.id, name: x.name })).filter(x => x.name));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const nights = nightsBetween(checkIn, checkOut);
  const off = hotel?.booking_system_enabled !== undefined && Number(hotel.booking_system_enabled) === 0;

  const search = () => {
    if (off) { Alert.alert('Online booking unavailable', hotel.maintenance_message || 'Online booking is temporarily unavailable. Please contact the hotel.'); return; }
    if (!checkIn || !checkOut) return setError('Please choose your check-in and check-out dates.');
    if (checkIn < todayStr(0)) return setError('Check-in cannot be in the past.');
    if (nights < 1) return setError('Check-out must be after check-in.');
    setError('');
    updateBooking({ checkIn, checkOut, adults, children, selectedRooms: [], quote: null });
    navigation.navigate('BookingFlow', { screen: 'Step1', params: type === 'all' ? {} : { categoryName: type } });
  };

  return (
    <View style={[s.card, { backgroundColor: theme.white }]}>
      <RangePicker
        checkIn={checkIn} checkOut={checkOut} theme={theme}
        onCheckIn={v => { setCheckIn(v); setError(''); }}
        onCheckOut={v => { setCheckOut(v); setError(''); }}
      />
      {nights > 0 && <Text style={[s.nights, { color: theme.secondary }]}>{plural(nights, 'night')}</Text>}

      <Counter label="Adults" sub="Age 13+" value={adults} onChange={setAdults} min={1} max={6} theme={theme} />
      <Counter label="Children" sub="Under 13" value={children} onChange={setChildren} min={0} max={4} theme={theme} />

      {types.length > 0 && (
        <>
          <Text style={[s.label, { color: theme.textLight }]}>ROOM TYPE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {[{ id: 'all', name: 'all', label: 'Any type' }, ...types.map(t => ({ ...t, label: t.name }))].map(t => {
              const on = type === t.name;
              return (
                <TouchableOpacity key={t.id} onPress={() => setType(t.name)} activeOpacity={0.85}
                  style={[s.chip, { borderColor: on ? theme.primary : theme.border, backgroundColor: on ? theme.primary : theme.white }]}>
                  <Text style={{ color: on ? '#fff' : theme.textLight, fontWeight: '700', fontSize: 13 }}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </>
      )}

      {!!error && <Text style={s.err}>{error}</Text>}
      <TouchableOpacity style={[s.btn, { backgroundColor: theme.primary }]} onPress={search} activeOpacity={0.85}>
        <Text style={[s.btnText, { color: theme.secondary }]}>{(appConfig?.labels?.search_rooms || 'Search rooms').toUpperCase()}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 0, marginTop: 0, marginBottom: 18, borderRadius: 20, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 18, elevation: 8 },
  nights: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginTop: 6, marginBottom: 8 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8 },
  err: { color: '#b91c1c', backgroundColor: '#fee2e2', padding: 8, borderRadius: 8, fontSize: 12.5, marginBottom: 10 },
  btn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnText: { fontSize: 14, fontWeight: '800', letterSpacing: 1.2 },
});
