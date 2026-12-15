// src/screens/booking/BookingStep3Screen.js — Step 3 of 4: Payment method
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useBooking } from '../../context/BookingContext';
import QuoteSummary from '../../components/booking/QuoteSummary';
import PaymentInstructions from '../../components/booking/PaymentInstructions';
import { paymentOptions, tempInvoiceRef } from '../../utils/booking';

export default function BookingStep3Screen({ navigation }) {
  const { theme, hotel, appConfig } = useTheme();
  const { booking, updateBooking } = useBooking();
  const quote = booking.quote;
  const options = useMemo(() => paymentOptions(hotel, appConfig?.features || {}), [hotel, appConfig?.features]);
  const method = options.some(o => o.value === booking.paymentMethod) ? booking.paymentMethod : options[0]?.value;

  useEffect(() => { if (method && method !== booking.paymentMethod) updateBooking({ paymentMethod: method }); }, [method]);

  const ref = tempInvoiceRef(booking.selectedRooms?.[0]?.room_id);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Text style={styles.backText}>←</Text></TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerStep}>STEP 3 OF 4</Text>
          <Text style={styles.headerTitle}>Payment</Text>
        </View>
        <View style={styles.stepDots}>
          {[1, 2, 3, 4].map(i => <View key={i} style={[styles.stepDot, { backgroundColor: i <= 3 ? theme.secondary : 'rgba(255,255,255,0.3)' }, i === 3 && { width: 20 }]} />)}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>💳 How would you like to pay?</Text>
          {options.length === 0 ? (
            <Text style={{ color: theme.textLight }}>The hotel has not enabled any payment method yet. Please contact the hotel to book.</Text>
          ) : options.map(o => {
            const on = method === o.value;
            return (
              <TouchableOpacity key={o.value} activeOpacity={0.85} onPress={() => updateBooking({ paymentMethod: o.value })}
                style={[styles.opt, { borderColor: on ? theme.primary : theme.border, backgroundColor: on ? theme.primary + '0c' : theme.white }]}>
                <Text style={{ fontSize: 24 }}>{o.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optLabel, { color: theme.primary }]}>{o.label}</Text>
                  <Text style={[styles.optDesc, { color: theme.textLight }]}>{o.desc}</Text>
                </View>
                <View style={[styles.radio, { borderColor: on ? theme.primary : '#cbd5e1' }]}>{on && <View style={[styles.radioDot, { backgroundColor: theme.primary }]} />}</View>
              </TouchableOpacity>
            );
          })}
          <PaymentInstructions hotel={hotel} method={method} reference={ref} total={quote?.total} holdMinutes={quote?.hold_minutes} theme={theme} />
        </View>

        <QuoteSummary quote={quote} selectedRooms={booking.selectedRooms} theme={theme} />

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: method ? theme.primary : theme.border }, method && styles.shadow]}
          disabled={!method} onPress={() => navigation.navigate('Step4')} activeOpacity={0.85}>
          <Text style={[styles.nextBtnText, { color: method ? theme.secondary : theme.textLight }]}>Review booking →</Text>
        </TouchableOpacity>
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
  card: { borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 14 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 14, padding: 14, marginBottom: 10 },
  optLabel: { fontSize: 14.5, fontWeight: '800' },
  optDesc: { fontSize: 12, marginTop: 2, lineHeight: 17 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6 },
  nextBtn: { borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  shadow: { shadowColor: '#1a3c2e', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  nextBtnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
});
