// src/screens/booking/BookingStep2Screen.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, Alert,
  TouchableOpacity, Modal, FlatList, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useBooking, formatPrice } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';

const ID_TYPES = ['Passport','Citizenship','Driving Licence','Voter ID','Other'];

// Nationality → dial code map
const NATIONALITY_DIAL = {
  'Nepali': '+977', 'Indian': '+91', 'Chinese': '+86', 'American': '+1', 'British': '+44',
  'Australian': '+61', 'German': '+49', 'French': '+33', 'Japanese': '+81', 'Korean': '+82',
  'Canadian': '+1', 'Singaporean': '+65', 'Bangladeshi': '+880', 'Pakistani': '+92', 'Sri Lankan': '+94',
  'Bhutanese': '+975', 'Thai': '+66', 'Malaysian': '+60', 'Emirati': '+971', 'Qatari': '+974',
  'Italian': '+39', 'Spanish': '+34', 'Dutch': '+31', 'Swiss': '+41', 'Russian': '+7',
  'Israeli': '+972', 'Brazilian': '+55', 'New Zealander': '+64', 'Other': '+',
};

const NATIONALITIES = Object.keys(NATIONALITY_DIAL);

function Field({ label, value, onChange, placeholder, keyboard = 'default', secure = false, theme }) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.textLight }]}>{label}</Text>
      <TextInput
        style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.white }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        keyboardType={keyboard}
        secureTextEntry={secure}
        autoCapitalize={keyboard === 'email-address' ? 'none' : 'sentences'}
      />
    </View>
  );
}

function PhoneField({ value, onChange, theme }) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.textLight }]}>PHONE *</Text>
      <View style={[styles.phoneWrap, { borderColor: theme.border, backgroundColor: theme.white }]}>
        <TextInput
          style={[styles.phoneInput, { color: theme.text }]}
          value={value}
          onChangeText={onChange}
          placeholder="+977 98XXXXXXXX"
          placeholderTextColor="#9ca3af"
          keyboardType="phone-pad"
        />
      </View>
    </View>
  );
}

function DropdownField({ label, value, options, onChange, theme }) {
  const [show, setShow] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.textLight }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.dropdown, { borderColor: theme.border, backgroundColor: theme.white }]}
        onPress={() => setShow(true)}
      >
        <Text style={[styles.dropdownText, { color: value ? theme.text : '#9ca3af' }]}>{value || 'Select…'}</Text>
        <Text style={{ color: theme.textLight, fontSize: 14 }}>▾</Text>
      </TouchableOpacity>
      <Modal visible={show} transparent animationType="slide">
        <TouchableOpacity style={styles.dropOverlay} activeOpacity={1} onPress={() => setShow(false)}>
          <View style={[styles.dropCard, { backgroundColor: theme.white }]}>
            <View style={[styles.dropHandle, { backgroundColor: theme.border }]} />
            <Text style={[styles.dropTitle, { color: theme.primary }]}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={i => i}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.dropItem, { borderBottomColor: theme.border }, item === value && { backgroundColor: theme.primary + '10' }]}
                  onPress={() => { onChange(item); setShow(false); }}
                >
                  <Text style={[styles.dropItemText, { color: theme.text }, item === value && { color: theme.primary, fontWeight: '700' }]}>
                    {item}
                  </Text>
                  {item === value && <Text style={[styles.dropCheck, { color: theme.primary }]}>✓</Text>}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d\s-]{7,20}$/;

function validateGuest(g, user, pw, pw2) {
  const e = {};
  if (!g.first_name?.trim()) e.first_name = 'Please enter your first name';
  if (!g.last_name?.trim()) e.last_name = 'Please enter your last name';
  if (!g.email?.trim()) e.email = 'Please enter your email address';
  else if (!EMAIL_RE.test(g.email.trim())) e.email = 'This email address does not look right';
  const phoneDigits = (g.phone || '').replace(/[^\d]/g, '');
  if (!phoneDigits || (g.phone || '').trim().replace(/[+\s]/g, '').length < 7 || !PHONE_RE.test(g.phone.trim())) e.phone = 'Enter a phone number (7–20 digits)';
  if (!user) {
    if (pw.length < 8) e.password = 'Choose a password of at least 8 characters';
    if (pw2 !== pw) e.password2 = 'Passwords do not match';
  }
  return e;
}

function ErrText({ msg }) { return msg ? <Text style={{ color: '#dc2626', fontSize: 12, marginTop: -8, marginBottom: 10 }}>{msg}</Text> : null; }

export default function BookingStep2Screen({ navigation }) {
  const { theme, appConfig }  = useTheme();
  const { booking, updateBooking } = useBooking();
  const labels = appConfig?.labels || {};
  const { user }   = useAuth();

  const saved = booking.guestDetails || {};
  const [form, setForm] = useState({
    first_name:       saved.first_name  ?? user?.first_name  ?? '',
    last_name:        saved.last_name   ?? user?.last_name   ?? '',
    email:            saved.email       ?? user?.email       ?? '',
    phone:            saved.phone       ?? user?.phone       ?? '',
    nationality:      saved.nationality ?? user?.nationality ?? 'Nepali',
    id_type:          saved.id_type     ?? 'Citizenship',
    id_number:        saved.id_number   ?? '',
    special_requests: saved.special_requests ?? booking.specialRequests ?? '',
  });
  const [pw, setPw]   = useState(booking.guestPassword || '');
  const [pw2, setPw2] = useState(booking.guestPassword || '');
  const [errors, setErrors] = useState({});

  // The profile may finish loading after this screen opened — fill blanks, never overwrite what the guest typed.
  useEffect(() => {
    if (!user) return;
    setForm(p => ({
      ...p,
      first_name: p.first_name || user.first_name || '',
      last_name:  p.last_name  || user.last_name  || '',
      email:      p.email      || user.email      || '',
      phone:      p.phone      || user.phone      || '',
    }));
  }, [user?.id, user?.phone]);

  // Pre-fill the dial code when the nationality changes and the phone is still empty / just a dial code.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; if (form.phone) return; }
    const dial = NATIONALITY_DIAL[form.nationality] || '+';
    const isJustDial = Object.values(NATIONALITY_DIAL).some(d => form.phone.trim() === d);
    if (!form.phone.trim() || isJustDial) setForm(p => ({ ...p, phone: dial + ' ' }));
  }, [form.nationality]);

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); if (errors[k]) setErrors(e => ({ ...e, [k]: undefined })); };

  const summaryRooms = booking.selectedRooms?.length || 1;
  const summaryGuests = booking.selectedRooms?.length
    ? booking.selectedRooms.reduce((total, room) => total + (Number(room.adults) || 1) + (Number(room.children) || 0), 0)
    : (Number(booking.adults) || 1) + (Number(booking.children) || 0);

  const handleNext = () => {
    const errs = validateGuest(form, user, pw, pw2);
    setErrors(errs);
    if (Object.keys(errs).length) { Alert.alert('Please check your details', Object.values(errs)[0]); return; }
    updateBooking({
      guestDetails: { ...form, first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() },
      specialRequests: form.special_requests,
      guestPassword: user ? '' : pw,
    });
    navigation.navigate('Step3');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />

      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerStep}>STEP 2 OF 4</Text>
          <Text style={styles.headerTitle}>Guest Details</Text>
        </View>
        <View style={styles.stepDots}>
          {[1,2,3,4].map(i => (
            <View key={i} style={[styles.stepDot, { backgroundColor: i <= 2 ? theme.secondary : 'rgba(255,255,255,0.3)' }, i === 2 && { width: 20 }]} />
          ))}
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 140 }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.bookingSummary}>
          <Text style={[styles.summaryEyebrow, { color: theme.textLight }]}>{labels.booking_summary || 'Booking summary'}</Text>
          <Text style={[styles.summaryMain, { color: theme.primary }]}>{booking.checkIn || 'Check-in not selected'}  ·  {booking.checkOut || 'Check-out not selected'}</Text>
          <Text style={[styles.summarySub, { color: theme.textLight }]}>{summaryRooms} room(s) · {summaryGuests} guest(s)</Text>
          {booking.quote?.total != null && <Text style={[styles.summaryTotal, { color: theme.primary }]}>Total · {formatPrice(booking.quote.total)}</Text>}
        </View>
        {!user && (
          <TouchableOpacity onPress={() => navigation.getParent()?.navigate('Login')} activeOpacity={0.85} style={[styles.returningCard, { backgroundColor: '#fbf5e9', borderColor: theme.secondary + '70' }]}>
            <View style={[styles.returningIcon, { backgroundColor: theme.secondary + '28' }]}><Text style={{ fontSize: 17 }}>🔐</Text></View>
            <View style={{ flex: 1 }}><Text style={[styles.returningTitle, { color: theme.primary }]}>{labels.returning_guest || 'Returning guest?'}</Text><Text style={[styles.returningSub, { color: '#756b5a' }]}>Sign in to quickly fill your details.</Text></View>
            <Text style={[styles.signInAction, { color: theme.primary }]}>{labels.sign_in || 'Sign in'} →</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>👤 Lead Guest</Text>
          <View style={styles.row}>
            <View style={styles.half}>
              <Field label="FIRST NAME *" value={form.first_name} onChange={v => set('first_name', v)} placeholder="John" theme={theme} />
              <ErrText msg={errors.first_name} />
            </View>
            <View style={styles.half}>
              <Field label="LAST NAME *"  value={form.last_name}  onChange={v => set('last_name', v)}  placeholder="Doe" theme={theme} />
              <ErrText msg={errors.last_name} />
            </View>
          </View>
          <Field label="EMAIL *" value={form.email} onChange={v => set('email', v)} placeholder="john@email.com" keyboard="email-address" theme={theme} />
          <ErrText msg={errors.email} />
          <DropdownField label="NATIONALITY" value={form.nationality} options={NATIONALITIES} onChange={v => set('nationality', v)} theme={theme} />
          <PhoneField value={form.phone} onChange={v => set('phone', v)} theme={theme} />
          <ErrText msg={errors.phone} />
        </View>

        {!user && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            <Text style={[styles.cardTitle, { color: theme.primary }]}>🔒 Create your account</Text>
            <Text style={{ fontSize: 12, color: theme.textLight, marginBottom: 12, lineHeight: 17 }}>
              We create an account with this email so you can see and manage this booking later.
            </Text>
            <Field label="PASSWORD *" value={pw} onChange={setPw} placeholder="At least 8 characters" secure theme={theme} />
            <ErrText msg={errors.password} />
            <Field label="CONFIRM PASSWORD *" value={pw2} onChange={setPw2} placeholder="Repeat password" secure theme={theme} />
            <ErrText msg={errors.password2} />
          </View>
        )}

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>🪪 ID (optional)</Text>
          <DropdownField label="ID TYPE" value={form.id_type} options={ID_TYPES} onChange={v => set('id_type', v)} theme={theme} />
          <Field label="ID NUMBER" value={form.id_number} onChange={v => set('id_number', v)} placeholder="Enter your ID number" theme={theme} />
        </View>

        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>📝 Special Requests</Text>
          <TextInput
            style={[styles.input, styles.textarea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.white }]}
            value={form.special_requests}
            onChangeText={v => set('special_requests', v)}
            placeholder="Any special requests, dietary requirements, room preferences…"
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={1000}
          />
        </View>

        <TouchableOpacity style={[styles.nextBtn, { backgroundColor: theme.primary }, styles.nextBtnShadow]} onPress={handleNext} activeOpacity={0.85}>
          <Text style={[styles.nextBtnText, { color: theme.secondary }]}>Continue to Payment →</Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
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
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  card: { borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  bookingSummary: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#ece8df' },
  summaryEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase', marginBottom: 5 },
  summaryMain: { fontSize: 14, fontWeight: '800' },
  summarySub: { fontSize: 12, marginTop: 4 },
  summaryTotal: { fontSize: 13, fontWeight: '800', marginTop: 7 },
  returningCard: { borderWidth: 1, borderRadius: 15, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  returningIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  returningTitle: { fontSize: 13, fontWeight: '800' },
  returningSub: { fontSize: 11, marginTop: 3 },
  signInAction: { fontSize: 12, fontWeight: '800' },
  cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 7, textTransform: 'uppercase' },
  input: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 14 },
  textarea: { minHeight: 100, paddingTop: 12 },
  phoneWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, overflow: 'hidden' },
  phoneInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 13, fontSize: 14 },
  dropdown: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13 },
  dropdownText: { fontSize: 14 },
  dropOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  dropCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '65%', paddingBottom: 36 },
  dropHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  dropTitle: { fontSize: 15, fontWeight: '800', paddingHorizontal: 20, paddingVertical: 14 },
  dropItem: { paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropItemText: { fontSize: 15 },
  dropCheck: { fontSize: 16, fontWeight: '700' },
  nextBtn: { borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 8 },
  nextBtnShadow: { shadowColor: '#1a3c2e', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  nextBtnText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
});
