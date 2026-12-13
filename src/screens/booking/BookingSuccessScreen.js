// src/screens/booking/BookingSuccessScreen.js — booking created: reference, payment hold, QR, proof upload
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Share } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { fmtNPR } from '../../context/BookingContext';
import api from '../../services/api';
import HoldTimer from '../../components/booking/HoldTimer';
import ProofUploader from '../../components/booking/ProofUploader';
import PaymentInstructions from '../../components/booking/PaymentInstructions';
import { fmtDate, plural, payLabel } from '../../utils/rooms';

export default function BookingSuccessScreen({ navigation, route }) {
  const { theme, hotel } = useTheme();
  const { user } = useAuth();
  const created = route.params?.booking || {};
  const extra   = route.params?.extra || {};
  const reference = created.booking_reference;

  const [b, setB] = useState(null);                 // fresh copy from GET /bookings/:ref
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try { const r = await api.get(`/bookings/${reference}`); setB(r.data); } catch {}
    setLoading(false);
  }, [reference]);
  useEffect(() => { refresh(); }, [refresh]);

  // Fall back to the create-response while the refreshed copy is loading (or if it fails)
  const view = b || { ...created, guest_first_name: '', guest_last_name: '', guest_email: extra.guest_email, payment_method: created.payment_method, rooms: created.rooms || [] };
  const method = view.payment_method;
  const isProofMethod = ['qr_transfer', 'bank_transfer', 'card'].includes(method);
  const unpaid = view.payment_status === 'unpaid' && view.status !== 'cancelled';
  const cancelled = view.status === 'cancelled';
  const secondsLeft = view.hold_seconds_left == null ? null : Number(view.hold_seconds_left);

  const goBookings = () => navigation.getParent()?.navigate('Main', { screen: 'Bookings' });
  const goHome = () => navigation.getParent()?.goBack();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: theme.primary }]}>
          <View style={styles.tick}><Text style={{ fontSize: 34, color: '#065f46', fontWeight: '800' }}>✓</Text></View>
          <Text style={styles.title}>Booking received!</Text>
          <Text style={styles.sub}>Thank you for choosing {hotel?.name || 'us'}. Your reservation is pending confirmation.</Text>
          <View style={[styles.refBox, { borderColor: theme.secondary }]}>
            <Text style={styles.refLabel}>BOOKING REFERENCE</Text>
            <Text style={[styles.ref, { color: theme.secondary }]} selectable>{reference}</Text>
            <Text style={styles.refTotal}>Total: {fmtNPR(view.total_amount)}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          {loading && <ActivityIndicator color={theme.primary} style={{ marginBottom: 10 }} />}
          {[
            ['Guest', b ? `${b.guest_first_name} ${b.guest_last_name}` : null],
            ['Rooms', (view.rooms || []).map(r => `Room ${r.room_number} · ${r.category_name}`).join('\n') || view.room_name],
            ['Check-in', fmtDate(view.check_in_date)],
            ['Check-out', fmtDate(view.check_out_date)],
            ['Nights', view.nights],
            ['Payment', payLabel(method)],
          ].filter(([, v]) => v !== null && v !== undefined && v !== '').map(([l, v]) => (
            <View key={l} style={styles.row}><Text style={styles.rowL}>{l}</Text><Text style={[styles.rowV, { color: theme.text }]}>{String(v)}</Text></View>
          ))}
        </View>

        {unpaid && isProofMethod && view.hold_expires_at && <HoldTimer secondsLeft={secondsLeft} onExpire={refresh} />}

        {cancelled && (
          <View style={[styles.note, { backgroundColor: '#fee2e2' }]}>
            <Text style={{ color: '#991b1b', fontWeight: '800' }}>This reservation is no longer active.</Text>
            <Text style={{ color: '#991b1b', fontSize: 12, marginTop: 4 }}>The payment hold may have expired. Please contact the hotel before making another payment.</Text>
          </View>
        )}

        {method === 'qr_transfer' && !cancelled && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            <Text style={[styles.cardTitle, { color: theme.primary }]}>📱 Complete your payment</Text>
            <PaymentInstructions hotel={hotel} method="qr_transfer" reference={reference} total={view.total_amount} holdMinutes={null} theme={theme} />
          </View>
        )}

        {isProofMethod && unpaid && !cancelled && (
          <ProofUploader reference={reference} bookingId={view.booking_id || view.id} theme={theme} onUploaded={refresh} />
        )}

        {view.payment_status === 'proof_submitted' && (
          <View style={[styles.note, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', borderWidth: 1 }]}>
            <Text style={{ color: '#065f46', fontSize: 13, lineHeight: 19 }}>Payment proof received. The payment hold is paused while hotel staff verify your receipt (usually within 24 hours).</Text>
          </View>
        )}

        {extra.guest_account_created && (
          <View style={[styles.note, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1 }]}>
            <Text style={{ color: '#1e40af', fontWeight: '800', marginBottom: 6 }}>🎉 Your account has been created!</Text>
            {extra.password_was_generated && extra.temp_password ? (
              <Text style={{ color: '#1e40af', fontSize: 13, lineHeight: 20 }}>
                Email: {extra.guest_email}{'\n'}Temporary password: <Text style={{ fontWeight: '800' }} selectable>{extra.temp_password}</Text>{'\n'}
                <Text style={{ fontSize: 11.5 }}>Shown only once — please change it after signing in.</Text>
              </Text>
            ) : (
              <Text style={{ color: '#1e40af', fontSize: 13, lineHeight: 20 }}>Sign in with {extra.guest_email} and the password you chose to follow this booking.</Text>
            )}
          </View>
        )}

        <Text style={{ textAlign: 'center', color: theme.textLight, fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>
          A confirmation email has been sent to {view.guest_email || extra.guest_email}. Our team will confirm your booking within 24 hours.
        </Text>

        <View style={{ gap: 10, marginTop: 18 }}>
          {user
            ? <TouchableOpacity style={[styles.btn, { backgroundColor: theme.primary }]} onPress={goBookings}><Text style={[styles.btnTxt, { color: theme.secondary }]}>View my bookings</Text></TouchableOpacity>
            : <TouchableOpacity style={[styles.btn, { backgroundColor: theme.primary }]} onPress={() => navigation.getParent()?.navigate('Login')}><Text style={[styles.btnTxt, { color: theme.secondary }]}>Sign in to track this booking</Text></TouchableOpacity>}
          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.white, borderWidth: 1.5, borderColor: theme.primary }]} onPress={() => Share.share({ message: `My booking at ${hotel?.name || 'the hotel'}: ${reference}` }).catch(() => {})}>
            <Text style={[styles.btnTxt, { color: theme.primary }]}>Share reference</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={goHome} style={{ alignItems: 'center', padding: 10 }}><Text style={{ color: theme.primary, fontWeight: '700' }}>Back to home</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 48 },
  hero: { paddingTop: 70, paddingBottom: 28, paddingHorizontal: 22, alignItems: 'center', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, marginBottom: 16 },
  tick: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.8)', fontSize: 13.5, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  refBox: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', marginTop: 18, alignSelf: 'stretch' },
  refLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, letterSpacing: 2.4 },
  ref: { fontSize: 26, fontWeight: '800', letterSpacing: 2, marginTop: 4 },
  refTotal: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, marginTop: 4 },
  card: { marginHorizontal: 16, borderRadius: 16, padding: 16, marginTop: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  rowL: { color: '#6b7280', fontSize: 13 },
  rowV: { fontWeight: '700', fontSize: 13, maxWidth: '65%', textAlign: 'right' },
  note: { marginHorizontal: 16, borderRadius: 12, padding: 14, marginTop: 14 },
  btn: { marginHorizontal: 16, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnTxt: { fontWeight: '800', fontSize: 15 },
});
