// src/screens/booking/BookingStep1Screen.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import KeyboardView from '../../components/ui/KeyboardView';
import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, ActivityIndicator, Image, TextInput,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useBooking, formatPrice } from '../../context/BookingContext';
import api, { errMsg } from '../../services/api';
import { imgUrl } from '../../services/config';
import { roomImages, todayStr, addDaysStr, plural, guestsText } from '../../utils/rooms';

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const addDays = addDaysStr;

function fmtDisplay(str) {
  if (!str) return null;
  const d = new Date(str + 'T00:00:00');
  return `${d.getDate()} ${MONTHS_FULL[d.getMonth()].slice(0,3)} ${d.getFullYear()}`;
}

function StepDots({ current, theme }) {
  return (
    <View style={sdStyles.row}>
      {[1,2,3,4].map(i => (
        <View key={i} style={[
          sdStyles.dot,
          { backgroundColor: i <= current ? theme.secondary : 'rgba(255,255,255,0.3)' },
          i === current && sdStyles.dotActive,
        ]} />
      ))}
    </View>
  );
}
const sdStyles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 6, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 20 },
});

// Unified range calendar — shows check-in/out tabs, highlights range, auto-fills checkout
export function RangePicker({ checkIn, checkOut, onCheckIn, onCheckOut, theme }) {
  const [show, setShow]       = useState(false);
  const [picking, setPicking] = useState('in');
  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const toStr = (y, m, d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const today0  = toStr(today.getFullYear(), today.getMonth(), today.getDate());
  const first   = new Date(year, month, 1).getDay();
  const daysInM = new Date(year, month + 1, 0).getDate();
  const cells   = Array(first).fill(null).concat(Array.from({ length: daysInM }, (_, i) => i + 1));

  const isDisabled = d => {
    if (!d) return true;
    const s = toStr(year, month, d);
    return picking === 'in' ? s < today0 : s <= (checkIn || today0);
  };
  const isCheckIn  = d => d && toStr(year, month, d) === checkIn;
  const isCheckOut = d => d && toStr(year, month, d) === checkOut;
  const inRange    = d => {
    if (!d || !checkIn || !checkOut) return false;
    const s = toStr(year, month, d);
    return s > checkIn && s < checkOut;
  };
  const isToday = d => d && toStr(year, month, d) === today0;

  const prevM = () => month === 0 ? (setMonth(11), setYear(y => y-1)) : setMonth(m => m-1);
  const nextM = () => month === 11 ? (setMonth(0), setYear(y => y+1)) : setMonth(m => m+1);

  const handleDay = (d) => {
    const s = toStr(year, month, d);
    if (picking === 'in') {
      onCheckIn(s);
      onCheckOut(addDays(s, 1)); // FIX: auto-fill next day
      setPicking('out');
    } else {
      onCheckOut(s);
      setShow(false);
      setPicking('in');
    }
  };

  const open = (mode) => { setPicking(mode); setShow(true); };

  return (
    <>
      {/* Display row */}
      <View style={rpStyles.row}>
        <TouchableOpacity
          style={[rpStyles.dateBtn, { borderColor: checkIn ? theme.primary : theme.border, backgroundColor: theme.white }]}
          onPress={() => open('in')}
        >
          <Text style={rpStyles.dateBtnLabel}>CHECK-IN</Text>
          <Text style={[rpStyles.dateBtnVal, { color: checkIn ? theme.primary : theme.textLight }]}>
            {fmtDisplay(checkIn) || 'Select date'}
          </Text>
        </TouchableOpacity>

        <View style={rpStyles.arrowWrap}>
          <Text style={{ color: theme.textLight, fontSize: 18 }}>→</Text>
        </View>

        <TouchableOpacity
          style={[rpStyles.dateBtn, { borderColor: checkOut ? theme.primary : theme.border, backgroundColor: theme.white }]}
          onPress={() => open('out')}
        >
          <Text style={rpStyles.dateBtnLabel}>CHECK-OUT</Text>
          <Text style={[rpStyles.dateBtnVal, { color: checkOut ? theme.primary : theme.textLight }]}>
            {fmtDisplay(checkOut) || 'Select date'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={show} transparent animationType="slide">
        <View style={rpStyles.overlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setShow(false)} />
          <View style={[rpStyles.sheet, { backgroundColor: theme.white }]}>

            {/* Tab selector */}
            <View style={[rpStyles.tabs, { borderColor: theme.border }]}>
              {[
                { key: 'in', label: 'CHECK-IN', val: fmtDisplay(checkIn) },
                { key: 'out', label: 'CHECK-OUT', val: fmtDisplay(checkOut) },
              ].map((t, i) => (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    rpStyles.tab,
                    i === 0 && { borderRightWidth: 1, borderRightColor: theme.border },
                    picking === t.key && { backgroundColor: theme.primary },
                  ]}
                  onPress={() => setPicking(t.key)}
                >
                  <Text style={[rpStyles.tabLabel, { color: picking === t.key ? theme.secondary : theme.textLight }]}>
                    {t.label}
                  </Text>
                  <Text style={[rpStyles.tabVal, { color: picking === t.key ? '#fff' : theme.primary }]}>
                    {t.val || '—'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Month nav */}
            <View style={rpStyles.monthRow}>
              <TouchableOpacity onPress={prevM} style={rpStyles.navBtn}>
                <Text style={rpStyles.navTxt}>‹</Text>
              </TouchableOpacity>
              <Text style={[rpStyles.monthTitle, { color: theme.primary }]}>
                {MONTHS_FULL[month]} {year}
              </Text>
              <TouchableOpacity onPress={nextM} style={rpStyles.navBtn}>
                <Text style={rpStyles.navTxt}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Day headers */}
            <View style={rpStyles.daysRow}>
              {DAYS.map(d => (
                <Text key={d} style={[rpStyles.dayHdr, { color: theme.textLight }]}>{d}</Text>
              ))}
            </View>

            {/* Grid */}
            <View style={rpStyles.grid}>
              {cells.map((d, i) => {
                const ci = isCheckIn(d), co = isCheckOut(d), ir = inRange(d);
                const dis = isDisabled(d), tod = isToday(d);
                return (
                  <TouchableOpacity
                    key={i}
                    disabled={dis}
                    onPress={() => d && handleDay(d)}
                    style={[
                      rpStyles.cell,
                      ir  && { backgroundColor: theme.primary + '20' },
                      (ci || co) && { backgroundColor: theme.primary },
                      ci && rpStyles.cellRoundLeft,
                      co && rpStyles.cellRoundRight,
                      (!ci && !co) && { borderRadius: 999 },
                    ]}
                  >
                    {tod && !ci && !co && (
                      <View style={[rpStyles.todayDot, { backgroundColor: theme.secondary }]} />
                    )}
                    <Text style={[
                      rpStyles.cellTxt,
                      { color: theme.text },
                      (ci || co) && { color: '#fff', fontWeight: '800' },
                      ir  && { color: theme.primary, fontWeight: '600' },
                      dis && { color: '#d1d5db' },
                    ]}>
                      {d || ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[rpStyles.doneBtn, { backgroundColor: theme.primary }]}
              onPress={() => setShow(false)}
            >
              <Text style={[rpStyles.doneTxt, { color: theme.secondary }]}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const rpStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  dateBtn: { flex: 1, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  dateBtnLabel: { fontSize: 9, fontWeight: '800', color: '#9ca3af', letterSpacing: 1.5, marginBottom: 5 },
  dateBtnVal: { fontSize: 13, fontWeight: '700' },
  arrowWrap: { justifyContent: 'center', paddingBottom: 2 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: 36 },
  tabs: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, margin: 16, overflow: 'hidden' },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1.5, marginBottom: 5 },
  tabVal: { fontSize: 14, fontWeight: '700' },
  monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10 },
  navBtn: { padding: 8 },
  navTxt: { fontSize: 28, color: '#374151' },
  monthTitle: { fontSize: 17, fontWeight: '800' },
  daysRow: { flexDirection: 'row', paddingHorizontal: 10, marginBottom: 4 },
  dayHdr: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10 },
  cell: { width: `${100/7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  cellRoundLeft:  { borderTopLeftRadius: 999, borderBottomLeftRadius: 999 },
  cellRoundRight: { borderTopRightRadius: 999, borderBottomRightRadius: 999 },
  cellTxt: { fontSize: 14 },
  todayDot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2 },
  doneBtn: { margin: 16, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  doneTxt: { fontSize: 15, fontWeight: '800' },
});

export function Counter({ label, sub, value, onChange, min = 0, max = 10, theme }) {
  return (
    <View style={ctrStyles.wrap}>
      <View style={{ flex: 1 }}>
        <Text style={[ctrStyles.label, { color: theme.text }]}>{label}</Text>
        {sub && <Text style={[ctrStyles.sub, { color: theme.textLight }]}>{sub}</Text>}
      </View>
      <View style={ctrStyles.row}>
        <TouchableOpacity
          style={[ctrStyles.btn, { backgroundColor: theme.background, borderColor: theme.border }, value <= min && { opacity: 0.35 }]}
          onPress={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
        >
          <Text style={[ctrStyles.btnTxt, { color: theme.primary }]}>−</Text>
        </TouchableOpacity>
        <Text style={[ctrStyles.val, { color: theme.primary }]}>{value}</Text>
        <TouchableOpacity
          style={[ctrStyles.btn, { backgroundColor: theme.primary }]}
          onPress={() => onChange(Math.min(max, value + 1))}
        >
          <Text style={[ctrStyles.btnTxt, { color: '#fff' }]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
const ctrStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  label: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 12, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  btn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  btnTxt: { fontSize: 22, fontWeight: '600', lineHeight: 24 },
  val: { fontSize: 22, fontWeight: '800', minWidth: 32, textAlign: 'center' },
});


const PAGE = 6;
const MAX_ROOMS = 10;

function RoomOption({ room, added, onToggle, theme }) {
  const url = imgUrl(roomImages(room)[0]);
  return (
    <View style={[roStyles.card, { backgroundColor: theme.white, borderColor: added ? theme.primary : theme.border }]}>
      {url
        ? <Image source={{ uri: url }} style={roStyles.img} />
        : <View style={[roStyles.img, { backgroundColor: theme.primary + '14', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 28 }}>🛏</Text></View>}
      <View style={roStyles.info}>
        <Text style={[roStyles.title, { color: theme.primary }]} numberOfLines={1}>Room {room.room_number}</Text>
        <Text style={[roStyles.sub, { color: theme.textLight }]} numberOfLines={1}>
          {room.category_name}{room.floor ? ` · Floor ${room.floor}` : ''}
        </Text>
        <Text style={[roStyles.sub, { color: theme.textLight }]} numberOfLines={1}>
          👥 up to {room.max_occupancy || room.max_adults}{room.bed_type ? ` · 🛏 ${room.bed_type}` : ''}
        </Text>
        <Text style={[roStyles.price, { color: theme.primary }]}>
          {formatPrice(room.subtotal)} <Text style={[roStyles.per, { color: theme.textLight }]}>· {plural(room.nights, 'night')}</Text>
        </Text>
      </View>
      <TouchableOpacity
        onPress={onToggle}
        style={[roStyles.btn, added ? { backgroundColor: '#fee2e2' } : { backgroundColor: theme.primary }]}
        activeOpacity={0.85}
      >
        <Text style={[roStyles.btnTxt, { color: added ? '#b91c1c' : theme.secondary }]}>{added ? 'Remove' : 'Add'}</Text>
      </TouchableOpacity>
    </View>
  );
}
const roStyles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, marginBottom: 10, overflow: 'hidden', paddingRight: 10 },
  img: { width: 84, height: 96 },
  info: { flex: 1, paddingHorizontal: 12, paddingVertical: 8 },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 11.5, marginTop: 2 },
  price: { fontSize: 14, fontWeight: '800', marginTop: 5 },
  per: { fontSize: 11, fontWeight: '500' },
  btn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  btnTxt: { fontSize: 12, fontWeight: '800' },
});

function Stepper({ label, value, min, max, onChange, theme }) {
  return (
    <View style={bkStyles.stepper}>
      <Text style={[bkStyles.stepLabel, { color: theme.textLight }]}>{label}</Text>
      <TouchableOpacity style={[bkStyles.stepBtn, { borderColor: theme.border }, value <= min && { opacity: 0.35 }]} disabled={value <= min} onPress={() => onChange(value - 1)}>
        <Text style={{ color: theme.primary, fontSize: 16, fontWeight: '700' }}>−</Text>
      </TouchableOpacity>
      <Text style={[bkStyles.stepVal, { color: theme.primary }]}>{value}</Text>
      <TouchableOpacity style={[bkStyles.stepBtn, { borderColor: theme.border }, value >= max && { opacity: 0.35 }]} disabled={value >= max} onPress={() => onChange(value + 1)}>
        <Text style={{ color: theme.primary, fontSize: 16, fontWeight: '700' }}>+</Text>
      </TouchableOpacity>
    </View>
  );
}
const bkStyles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepLabel: { fontSize: 11, fontWeight: '700', marginRight: 2 },
  stepBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepVal: { fontSize: 14, fontWeight: '800', minWidth: 16, textAlign: 'center' },
});

export default function BookingStep1Screen({ navigation, route }) {
  const { theme, hotel, appConfig } = useTheme();
  const promoEnabled = appConfig?.features?.promo_codes !== false;
  const { booking, updateBooking, nights } = useBooking();
  useEffect(() => {
    if (appConfig?.features?.guest_booking === false || appConfig?.maintenance?.enabled) {
      Alert.alert('Bookings temporarily unavailable', appConfig?.maintenance?.message || 'Online booking is currently unavailable. Please contact the hotel.');
      navigation.goBack();
    }
  }, [appConfig?.features?.guest_booking, appConfig?.maintenance?.enabled]);
  const [rooms, setRooms]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [quoting, setQuoting]   = useState(false);
  const [promoBusy, setPromoBusy] = useState(false);
  const [promo, setPromo]       = useState(booking.promoCode || '');
  const [error, setError]       = useState('');
  const [notice, setNotice]     = useState('');
  const [catFilter, setCatFilter] = useState(route?.params?.categoryName || 'all');
  const [shown, setShown]       = useState(PAGE);
  const selected = booking.selectedRooms || [];
  const bookingOff = hotel?.booking_system_enabled !== undefined && Number(hotel.booking_system_enabled) === 0;

  // Opened from a room-detail page ("Book Now"): start with sensible dates (tonight → tomorrow).
  useEffect(() => {
    const patch = {};
    if (!booking.checkIn || booking.checkIn < todayStr(0)) { patch.checkIn = todayStr(0); patch.checkOut = todayStr(1); }
    else if (!booking.checkOut || booking.checkOut <= booking.checkIn) patch.checkOut = addDays(booking.checkIn, 1);
    if (Object.keys(patch).length) updateBooking(patch);
  }, []);

  const datesOk = !!(booking.checkIn && booking.checkOut && booking.checkIn < booking.checkOut);

  // Physical rooms that are free for these dates AND fit the guests (same endpoint as the website).
  useEffect(() => {
    if (!datesOk) { setRooms([]); return; }
    let alive = true;
    setLoading(true);
    api.get('/rooms/available', { params: {
      check_in: booking.checkIn, check_out: booking.checkOut,
      adults: booking.adults || 1, children: booking.children || 0,
    } })
      .then(r => {
        if (!alive) return;
        const list = r.data?.rooms || [];
        setRooms(list);
        setShown(PAGE);
        // Drop selected rooms that are no longer offered for the new dates / guests.
        const keep = (booking.selectedRooms || []).filter(s => list.some(x => x.id === s.room_id));
        if (keep.length !== (booking.selectedRooms || []).length) {
          setNotice('Some rooms you selected are not available for the new dates or guests and were removed.');
          updateBooking({ selectedRooms: keep, quote: null });
        }
      })
      .catch(e => { if (alive) { setRooms([]); setError(errMsg(e, 'Could not load available rooms.')); } })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [booking.checkIn, booking.checkOut, booking.adults, booking.children]);

  const categories = useMemo(() => [...new Set(rooms.map(r => r.category_name))], [rooms]);
  const activeCat  = catFilter !== 'all' && categories.includes(catFilter) ? catFilter : 'all';   // a pre-selected type that is sold out → show everything
  const filtered   = activeCat === 'all' ? rooms : rooms.filter(r => r.category_name === activeCat);
  const visible    = filtered.slice(0, shown);

  const setSelected = (next) => updateBooking({ selectedRooms: next, quote: null });

  const addRoom = (room) => {
    if (selected.some(s => s.room_id === room.id)) return;
    if (selected.length >= MAX_ROOMS) { setError(`You can book up to ${MAX_ROOMS} rooms in one reservation.`); return; }
    setError(''); setNotice('');
    setSelected([...selected, {
      room_id: room.id, room_number: room.room_number, category_name: room.category_name, category_id: room.category_id,
      adults: Math.min(booking.adults || 1, Number(room.max_adults) || 1), children: 0,
      max_adults: Number(room.max_adults) || 1, max_children: Number(room.max_children) || 0,
      max_occupancy: Number(room.max_occupancy || room.max_adults) || 1,
      subtotal: room.subtotal, nights: room.nights, average_rate: room.average_rate, images: room.images,
    }]);
  };
  // Opened from a room card on the category page: add that physical room once it appears in the available list.
  const preselected = React.useRef(false);
  useEffect(() => {
    const id = route?.params?.roomId;
    if (!id || preselected.current || !rooms.length) return;
    const hit = rooms.find(r => Number(r.id) === Number(id));
    preselected.current = true;
    if (hit) addRoom(hit);
    else setNotice('That room is not available for the selected dates. Please choose another room or change your dates.');
  }, [rooms]);
  const removeRoom = id => setSelected(selected.filter(s => s.room_id !== id));
  const setGuests = (id, field, value) => setSelected(selected.map(s => {
    if (s.room_id !== id) return s;
    const u = { ...s, [field]: value };
    if (u.adults + u.children > u.max_occupancy) {
      if (field === 'adults') u.children = Math.max(0, u.max_occupancy - u.adults);
      else u.adults = Math.max(1, u.max_occupancy - u.children);
    }
    return u;
  }));

  const getQuote = async (promoCode) => {
    const { data } = await api.post('/bookings/quote', {
      check_in_date: booking.checkIn, check_out_date: booking.checkOut,
      rooms: selected.map(s => ({ room_id: s.room_id, adults: s.adults, children: s.children })),
      promo_code: promoCode || undefined,
    });
    if (!data?.available) throw new Error('One or more selected rooms are no longer available. Please refresh your selection.');
    updateBooking({ quote: data, promoCode: data.promo ? (promoCode || '') : '' });
    return data;
  };

  const applyPromo = async () => {
    if (promoBusy || !selected.length) { if (!selected.length) setError('Add a room first, then apply your promo code.'); return; }
    setPromoBusy(true); setError(''); setNotice('');
    try { const q = await getQuote(promo.trim()); setNotice(q.promo ? `Promo code applied.` : 'Promo code removed.'); }
    catch (e) { setError(errMsg(e, 'Could not apply that promo code.')); }
    finally { setPromoBusy(false); }
  };

  const next = async () => {
    if (quoting) return;
    if (!selected.length) { setError('Add at least one room to continue.'); return; }
    setQuoting(true); setError(''); setNotice('');
    try {
      await getQuote(promo.trim());
      navigation.navigate('Step2');
    } catch (e) { setError(errMsg(e, 'Could not price this selection.')); }
    finally { setQuoting(false); }
  };

  const totalGuests = selected.reduce((n, s) => n + s.adults + s.children, 0);
  const estSubtotal = selected.reduce((n, s) => n + Number(s.subtotal || 0), 0);
  const canProceed  = datesOk && selected.length > 0 && !bookingOff;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.getParent()?.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerStep}>STEP 1 OF 4</Text>
          <Text style={styles.headerTitle}>Dates & Rooms</Text>
        </View>
        <StepDots current={1} theme={theme} />
      </View>

      <KeyboardView>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 140 }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {bookingOff && (
          <View style={[styles.alert, { backgroundColor: '#fee2e2' }]}>
            <Text style={{ color: '#991b1b', fontWeight: '700' }}>
              {hotel?.maintenance_message || 'Online booking is temporarily unavailable. Please try again later.'}
            </Text>
          </View>
        )}
        {!!error && <View style={[styles.alert, { backgroundColor: '#fee2e2' }]}><Text style={{ color: '#991b1b' }}>{error}</Text></View>}
        {!!notice && <View style={[styles.alert, { backgroundColor: '#e0f2fe' }]}><Text style={{ color: '#075985' }}>{notice}</Text></View>}

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>📅 Stay Dates</Text>
          <RangePicker
            checkIn={booking.checkIn}
            checkOut={booking.checkOut}
            onCheckIn={v => updateBooking({ checkIn: v, quote: null })}
            onCheckOut={v => updateBooking({ checkOut: v, quote: null })}
            theme={theme}
          />
          {nights > 0 && (
            <View style={[styles.nightsBadge, { backgroundColor: theme.primary }]}>
              <Text style={[styles.nightsText, { color: theme.secondary }]}>🌙 {plural(nights, 'night')} stay</Text>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>👥 Guests per room</Text>
          <Text style={[styles.hintSmall, { color: theme.textLight }]}>Only rooms that fit this many guests are shown. You can fine-tune guests for each room below.</Text>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <Counter label="Adults"   sub="Age 13+"   value={booking.adults}   onChange={v => updateBooking({ adults: v })}   min={1} max={10} theme={theme} />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <Counter label="Children" sub="Under 13"  value={booking.children} onChange={v => updateBooking({ children: v })} min={0} max={10} theme={theme} />
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>🛏 Choose your rooms</Text>
          {!datesOk ? (
            <View style={[styles.hintBox, { backgroundColor: theme.background }]}>
              <Text style={[styles.hint, { color: theme.textLight }]}>Select check-in and check-out dates above to see available rooms</Text>
            </View>
          ) : loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={theme.primary} size="small" />
              <Text style={[styles.loadingText, { color: theme.textLight }]}>Checking availability…</Text>
            </View>
          ) : rooms.length === 0 ? (
            <View style={[styles.noRooms, { backgroundColor: '#fef3c7' }]}>
              <Text style={styles.noRoomsText}>⚠️ No rooms available for {guestsText(booking.adults || 1, booking.children || 0)} on these dates</Text>
              <Text style={[styles.noRoomsSub, { color: '#92400e' }]}>Try different dates or fewer guests</Text>
            </View>
          ) : (
            <>
              {categories.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {['all', ...categories].map(c => (
                    <TouchableOpacity key={c} onPress={() => { setCatFilter(c); setShown(PAGE); }}
                      style={[styles.chip, { borderColor: theme.border, backgroundColor: activeCat === c ? theme.primary : theme.white }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: activeCat === c ? theme.secondary : theme.text }}>
                        {c === 'all' ? `All (${rooms.length})` : `${c} (${rooms.filter(r => r.category_name === c).length})`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              <Text style={[styles.hintSmall, { color: theme.textLight }]}>
                Showing {visible.length} of {filtered.length} available room{filtered.length === 1 ? '' : 's'} · prices are for the whole stay
              </Text>
              {visible.map(r => (
                <RoomOption key={r.id} room={r} theme={theme}
                  added={selected.some(s => s.room_id === r.id)}
                  onToggle={() => selected.some(s => s.room_id === r.id) ? removeRoom(r.id) : addRoom(r)} />
              ))}
              {filtered.length > shown && (
                <TouchableOpacity style={[styles.moreBtn, { borderColor: theme.primary }]} onPress={() => setShown(n => n + PAGE)}>
                  <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 13 }}>Load more rooms ({filtered.length - shown} more)</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {selected.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            <Text style={[styles.cardTitle, { color: theme.primary }]}>Your selection ({selected.length}/{MAX_ROOMS}) · {plural(totalGuests, 'guest')}</Text>
            {selected.map(s => (
              <View key={s.room_id} style={[styles.basketRow, { borderColor: theme.border }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', color: theme.primary }}>Room {s.room_number}</Text>
                    <Text style={{ fontSize: 12, color: theme.textLight }}>{s.category_name} · {formatPrice(s.subtotal)}</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeRoom(s.room_id)}><Text style={{ color: '#b91c1c', fontWeight: '700', fontSize: 12 }}>Remove</Text></TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 18, marginTop: 10 }}>
                  <Stepper label="Adults" value={s.adults} min={1} max={Math.min(s.max_adults, s.max_occupancy - s.children)} onChange={v => setGuests(s.room_id, 'adults', v)} theme={theme} />
                  <Stepper label="Children" value={s.children} min={0} max={Math.min(s.max_children, s.max_occupancy - s.adults)} onChange={v => setGuests(s.room_id, 'children', v)} theme={theme} />
                </View>
              </View>
            ))}

            {promoEnabled && <><Text style={[styles.fieldLabel, { color: theme.textLight }]}>PROMO CODE</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.promoInput, { borderColor: theme.border, color: theme.text }]}
                value={promo} onChangeText={setPromo} placeholder="Enter code (optional)" placeholderTextColor="#9ca3af"
                autoCapitalize="characters" autoCorrect={false}
              />
              <TouchableOpacity style={[styles.applyBtn, { backgroundColor: theme.primary }, promoBusy && { opacity: 0.6 }]} onPress={applyPromo} disabled={promoBusy}>
                {promoBusy ? <ActivityIndicator color={theme.secondary} size="small" /> : <Text style={{ color: theme.secondary, fontWeight: '800', fontSize: 13 }}>Apply</Text>}
              </TouchableOpacity>
            </View></>}

            <View style={[styles.selectedBox, { borderColor: theme.primary, backgroundColor: theme.primary + '08' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.selectedTitle, { color: theme.primary }]}>Rooms subtotal</Text>
                <Text style={[styles.selectedSub, { color: theme.textLight }]}>Taxes & service charge are shown at the last step</Text>
              </View>
              <Text style={[styles.selectedTotal, { color: theme.primary }]}>{formatPrice(estSubtotal)}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: canProceed ? theme.primary : theme.border }, canProceed && styles.nextBtnActive]}
          onPress={next}
          disabled={!canProceed || quoting}
          activeOpacity={0.85}
        >
          {quoting
            ? <ActivityIndicator color={theme.secondary} />
            : <Text style={[styles.nextBtnText, { color: canProceed ? theme.secondary : theme.textLight }]}>Continue to Guest Details →</Text>}
        </TouchableOpacity>
      </ScrollView>
      </KeyboardView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 4 },
  backText: { color: '#fff', fontSize: 22 },
  headerStep: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '700', letterSpacing: 2 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  content: { padding: 16, gap: 14, paddingBottom: 48 },
  alert: { borderRadius: 12, padding: 12 },
  card: { borderRadius: 18, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 4 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 14 },
  nightsBadge: { borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 14 },
  nightsText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  divider: { height: 1 },
  hintBox: { borderRadius: 12, padding: 16 },
  hint: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  hintSmall: { fontSize: 12, marginBottom: 10, lineHeight: 17 },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  loadingText: { fontSize: 13 },
  noRooms: { borderRadius: 12, padding: 14, alignItems: 'center' },
  noRoomsText: { color: '#92400e', fontSize: 14, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
  noRoomsSub: { fontSize: 12 },
  chip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  moreBtn: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  basketRow: { borderBottomWidth: 1, paddingBottom: 12, marginBottom: 12 },
  fieldLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 7, marginTop: 4 },
  promoInput: { flex: 1, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  applyBtn: { borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', minWidth: 72 },
  selectedBox: { flexDirection: 'row', alignItems: 'center', marginTop: 14, borderRadius: 14, padding: 14, borderWidth: 1.5 },
  selectedTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  selectedSub: { fontSize: 11 },
  selectedTotal: { fontSize: 20, fontWeight: '800' },
  nextBtn: { borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 4 },
  nextBtnActive: { shadowColor: '#1a3c2e', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  nextBtnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
});
