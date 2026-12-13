// src/screens/booking/BookingStep4Screen.js — Step 4 of 4: Review & confirm
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useState, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useBooking, fmtNPR } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import api, { errMsg } from '../../services/api';
import QuoteSummary from '../../components/booking/QuoteSummary';
import PaymentInstructions from '../../components/booking/PaymentInstructions';
import { paymentOptions, tempInvoiceRef } from '../../utils/booking';
import { fmtDate, plural, guestsText } from '../../utils/rooms';

const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export default function BookingStep4Screen({ navigation }) {
  const { theme, hotel } = useTheme();
  const { booking, updateBooking, resetBooking, nights } = useBooking();
  const { user, loadUser } = useAuth();
  const [agreed, setAgreed]       = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState('');
  const lock = useRef(false);
  const keyRef = useRef(newKey());            // one Idempotency-Key per review → a retry can never create a 2nd booking

  const quote = booking.quote;
  const g = booking.guestDetails || {};
  const rooms = booking.selectedRooms || [];
  const method = booking.paymentMethod;
  const opt = paymentOptions(hotel).find(o => o.value === method);
  const ref = tempInvoiceRef(rooms[0]?.room_id);

  const submit = async () => {
    if (lock.current) return;
    if (!agreed) { setError('Please tick the box to accept the booking terms.'); return; }
    if (!rooms.length || !quote) { setError('Your selection is incomplete. Please go back to step 1.'); return; }
    lock.current = true; setSubmitting(true); setError('');
    try {
      const payload = {
        rooms: rooms.map(r => ({ room_id: r.room_id, adults: r.adults, children: r.children })),
        check_in_date: booking.checkIn, check_out_date: booking.checkOut,
        promo_code: booking.promoCode || undefined,
        payment_method: method,
        special_requests: booking.specialRequests || undefined,
        guest_first_name: g.first_name, guest_last_name: g.last_name, guest_email: g.email, guest_phone: g.phone,
        guest_nationality: g.nationality,
        guest_id_type: g.id_number ? g.id_type : undefined, guest_id_number: g.id_number || undefined,
        invoice_number: ref,
        guest_password: !user && booking.guestPassword?.length >= 8 ? booking.guestPassword : undefined,
      };
      const { data } = await api.post('/bookings/multi', payload, { headers: { 'Content-Type': 'application/json', 'Idempotency-Key': keyRef.current } });
      const extra = {
        guest_account_created: data.guest_account_created, temp_password: data.temp_password,
        password_was_generated: data.password_was_generated, guest_email: g.email,
      };
      resetBooking();
      navigation.replace('Success', { booking: data, extra });
    } catch (e) {
      const status = e.response?.status;
      lock.current = false; setSubmitting(false);
      if (status === 409) {
        keyRef.current = newKey();
        updateBooking({ quote: null });
        Alert.alert('Room just taken', 'A selected room was just taken, so your booking was not created. Please choose your rooms again.',
          [{ text: 'OK', onPress: () => navigation.popToTop() }]);
        return;
      }
      // network drop: keep the same Idempotency-Key → retrying can never create a second booking
      setError(errMsg(e, 'Booking failed. Please try again.'));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} disabled={submitting}><Text style={styles.backText}>←</Text></TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerStep}>STEP 4 OF 4</Text>
          <Text style={styles.headerTitle}>Review & Confirm</Text>
        </View>
        <View style={styles.stepDots}>
          {[1, 2, 3, 4].map(i => <View key={i} style={[styles.stepDot, { backgroundColor: theme.secondary }, i === 4 && { width: 20 }]} />)}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!!error && <View style={styles.err}><Text style={{ color: '#991b1b' }}>{error}</Text></View>}

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>Your stay</Text>
          <View style={styles.facts}>
            <View style={styles.fact}><Text style={styles.factK}>CHECK-IN</Text><Text style={[styles.factV, { color: theme.primary }]}>{fmtDate(booking.checkIn)}</Text></View>
            <View style={styles.fact}><Text style={styles.factK}>CHECK-OUT</Text><Text style={[styles.factV, { color: theme.primary }]}>{fmtDate(booking.checkOut)}</Text></View>
          </View>
          <Text style={{ color: theme.textLight, fontSize: 12, marginBottom: 6 }}>{plural(quote?.nights ?? nights, 'night')}</Text>
          {rooms.map(r => (
            <Text key={r.room_id} style={{ color: theme.text, fontSize: 13.5, marginTop: 3 }}>
              <Text style={{ fontWeight: '800' }}>Room {r.room_number}</Text> · {r.category_name}
              <Text style={{ color: theme.textLight }}> — {guestsText(r.adults, r.children)}</Text>
            </Text>
          ))}
          <TouchableOpacity onPress={() => navigation.popToTop()}><Text style={[styles.link, { color: theme.primary }]}>Change rooms</Text></TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>Guest</Text>
          <Text style={{ fontWeight: '800', color: theme.text }}>{g.first_name} {g.last_name}</Text>
          <Text style={{ color: theme.textLight, fontSize: 12.5, marginTop: 2 }}>{[g.email, g.phone, g.nationality].filter(Boolean).join(' · ')}</Text>
          {!!booking.specialRequests && <Text style={{ color: theme.textLight, fontSize: 12.5, marginTop: 6, fontStyle: 'italic' }}>“{booking.specialRequests}”</Text>}
          <TouchableOpacity onPress={() => navigation.navigate('Step2')}><Text style={[styles.link, { color: theme.primary }]}>Edit</Text></TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>Payment</Text>
          <Text style={{ fontWeight: '800', color: theme.text }}>{opt?.label || method}</Text>
          <PaymentInstructions hotel={hotel} method={method} reference={ref} total={quote?.total} holdMinutes={quote?.hold_minutes} theme={theme} compact />
          <TouchableOpacity onPress={() => navigation.navigate('Step3')}><Text style={[styles.link, { color: theme.primary }]}>Edit</Text></TouchableOpacity>
        </View>

        <QuoteSummary quote={quote} selectedRooms={rooms} theme={theme} title="Price" />

        {!!hotel?.cancellation_policy && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            <Text style={[styles.cardTitle, { color: theme.primary }]}>Cancellation policy</Text>
            <Text style={{ color: theme.textLight, fontSize: 12.5, lineHeight: 18 }}>{hotel.cancellation_policy}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.agree} onPress={() => { setAgreed(a => !a); setError(''); }} activeOpacity={0.8}>
          <View style={[styles.box, { borderColor: theme.primary }, agreed && { backgroundColor: theme.primary }]}>{agreed && <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>✓</Text>}</View>
          <Text style={{ flex: 1, color: theme.text, fontSize: 12.5, lineHeight: 18 }}>
            I have read the booking details above and accept {hotel?.name ? `${hotel.name}’s` : 'the hotel’s'} cancellation policy and terms. A confirmation will be emailed to {g.email}.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: agreed && !submitting ? theme.primary : theme.border }]}
          onPress={submit} disabled={submitting || !agreed} activeOpacity={0.85}>
          {submitting
            ? <ActivityIndicator color={theme.secondary} />
            : <Text style={[styles.nextBtnText, { color: agreed ? theme.secondary : theme.textLight }]}>Confirm booking · {quote ? fmtNPR(quote.total) : ''}</Text>}
        </TouchableOpacity>
        {!agreed && <Text style={{ textAlign: 'center', color: theme.textLight, fontSize: 12 }}>Tick the box above to enable confirmation.</Text>}
      </ScrollView>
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
  stepDots: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 6, alignItems: 'center' },
  stepDot: { width: 8, height: 8, borderRadius: 4 },
  content: { padding: 16, gap: 14, paddingBottom: 48 },
  err: { backgroundColor: '#fee2e2', borderRadius: 12, padding: 12 },
  card: { borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 10 },
  facts: { flexDirection: 'row', gap: 12, marginBottom: 6 },
  fact: { flex: 1 },
  factK: { fontSize: 9.5, letterSpacing: 1.3, color: '#9ca3af', fontWeight: '700' },
  factV: { fontSize: 13, fontWeight: '800', marginTop: 3 },
  link: { fontSize: 12.5, fontWeight: '800', marginTop: 10, textDecorationLine: 'underline' },
  agree: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingHorizontal: 2 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  nextBtn: { borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.4 },
});
