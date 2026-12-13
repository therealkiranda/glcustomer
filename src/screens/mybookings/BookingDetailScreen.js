// src/screens/mybookings/BookingDetailScreen.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import KeyboardView from '../../components/ui/KeyboardView';
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Alert, ActivityIndicator, TextInput, Linking,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { fmtNPR } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/ui/StatusBadge';
import api, { errMsg } from '../../services/api';
import HoldTimer from '../../components/booking/HoldTimer';
import ProofUploader from '../../components/booking/ProofUploader';
import PaymentInstructions from '../../components/booking/PaymentInstructions';
import { fmtDate, plural, guestsText, payLabel } from '../../utils/rooms';

function Row({ label, value, highlight }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, highlight && styles.rowHighlight]}>{value}</Text>
    </View>
  );
}

function StarInput({ rating, onChange }) {
  return (
    <View style={styles.starsRow}>
      {[1,2,3,4,5].map(i => (
        <TouchableOpacity key={i} onPress={() => onChange(i)} style={styles.starBtn}>
          <Text style={[styles.star, { color: i <= rating ? '#f59e0b' : '#d1d5db' }]}>★</Text>
        </TouchableOpacity>
      ))}
      <Text style={styles.ratingLabel}>
        {['','Poor','Fair','Good','Great','Excellent'][rating]}
      </Text>
    </View>
  );
}

export default function BookingDetailScreen({ route, navigation }) {
  const { booking: initial } = route.params;
  const { theme, hotel } = useTheme();
  const { user }         = useAuth();

  const [b, setB]                       = useState(initial);
  const [cancelling]                    = useState(false);
  const [rating, setRating]             = useState(5);
  const [reviewText, setReviewText]     = useState('');
  const [reviewDone, setReviewDone]     = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editing, setEditing]           = useState(false);
  const [saving, setSaving]             = useState(false);
  const [form, setForm]                 = useState({});

  // The list endpoint is a summary — load the full booking (rooms, price split, payment hold).
  const refresh = useCallback(async () => {
    try {
      const r = await api.get(`/bookings/${initial.booking_reference}`);
      setB(prev => ({ ...prev, ...r.data }));
    } catch {}
  }, [initial.booking_reference]);
  useEffect(() => { refresh(); }, [refresh]);

  const canCancel  = ['pending', 'confirmed'].includes(b.status);
  const canReview  = b.status === 'checked_out' && !reviewDone;
  const isProofMethod = ['qr_transfer', 'bank_transfer', 'card'].includes(b.payment_method);
  const needsProof = isProofMethod && b.payment_status === 'unpaid' && !['cancelled', 'no_show'].includes(b.status);
  const amount     = b.total_amount ? Number(b.total_amount) : null;
  const rooms      = b.rooms || [];
  const hoursToCheckIn = b.check_in_date ? (new Date(String(b.check_in_date).slice(0, 10) + 'T00:00:00') - Date.now()) / 3600000 : 0;
  const canModify  = ['pending', 'confirmed'].includes(b.status) && hoursToCheckIn > 24;

  const startEdit = () => {
    setForm({
      guest_first_name: b.guest_first_name || '', guest_last_name: b.guest_last_name || '',
      guest_phone: b.guest_phone || '', special_requests: b.special_requests || '',
    });
    setEditing(true);
  };
  const saveEdit = async () => {
    if (!form.guest_first_name.trim() || !form.guest_last_name.trim()) { Alert.alert('Name required', 'Please enter first and last name.'); return; }
    setSaving(true);
    try {
      await api.put(`/bookings/${b.booking_reference}/modify`, {
        guest_first_name: form.guest_first_name.trim(), guest_last_name: form.guest_last_name.trim(),
        guest_phone: form.guest_phone.trim(), special_requests: form.special_requests.trim(),
      });
      setEditing(false);
      await refresh();
      Alert.alert('✅ Saved', 'Your booking details were updated.');
    } catch (e) { Alert.alert('Could not update', errMsg(e)); }
    finally { setSaving(false); }
  };

  // The website has no customer self-cancel endpoint (cancellations are handled by the hotel
  // from the admin panel), so the app guides the guest to contact the hotel instead.
  const handleCancel = () => {
    const buttons = [];
    if (hotel?.phone) buttons.push({ text: `Call ${hotel.phone}`, onPress: () => Linking.openURL(`tel:${hotel.phone.replace(/\s+/g, '')}`) });
    const mail = hotel?.email_reservations || hotel?.email;
    if (mail) buttons.push({ text: 'Email hotel', onPress: () => Linking.openURL(`mailto:${mail}?subject=${encodeURIComponent(`Cancellation request ${b.booking_reference}`)}`) });
    buttons.push({ text: 'Close', style: 'cancel' });
    Alert.alert(
      'Request Cancellation',
      `To cancel booking #${b.booking_reference}, please contact the hotel.` +
        (hotel?.cancellation_policy ? `\n\n${hotel.cancellation_policy}` : ''),
      buttons,
    );
  };

  const handleReview = async () => {
    if (!reviewText.trim()) {
      Alert.alert('Review Required', 'Please write a short review before submitting.');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post('/public/reviews', {
        booking_id:     b.id,
        guest_name:     `${b.guest_first_name || user?.first_name || ''} ${b.guest_last_name || user?.last_name || ''}`.trim() || 'Guest',
        rating_overall: rating,
        comment:        reviewText.trim(),
      });
      setReviewDone(true);
      Alert.alert('Thank You! 🙏', 'Your review has been submitted and will appear after approval.');
    } catch {
      Alert.alert('Error', 'Could not submit review. Please try again.');
    } finally { setSubmittingReview(false); }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />

      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
        <StatusBadge status={b.status} />
      </View>

      <KeyboardView>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 140 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">

        {/* Reference Hero */}
        <View style={[styles.heroCard, { backgroundColor: theme.primary }]}>
          <Text style={[styles.heroLabel, { color: 'rgba(255,255,255,0.6)' }]}>BOOKING REFERENCE</Text>
          <Text style={[styles.heroRef, { color: theme.secondary }]} selectable>#{b.booking_reference}</Text>
          <Text style={[styles.heroRoom, { color: '#fff' }]}>
            {rooms.length > 1 ? `${rooms.length} rooms` : (rooms[0] ? `Room ${rooms[0].room_number} · ${rooms[0].category_name}` : (b.room_name || 'Room'))}
          </Text>
        </View>

        {needsProof && b.hold_expires_at && <HoldTimer secondsLeft={b.hold_seconds_left == null ? null : Number(b.hold_seconds_left)} onExpire={refresh} />}

        {/* Stay Details */}
        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>📅 Stay Details</Text>
          <Row label="Check-in"    value={fmtDate(b.check_in_date)} />
          <Row label="Check-out"   value={fmtDate(b.check_out_date)} />
          <Row label="Duration"    value={plural(Number(b.nights) || 0, 'night')} />
          <Row label="Guests"      value={guestsText(Number(b.adults) || 1, Number(b.children) || 0)} />
          {rooms.map((r, i) => (
            <Row key={r.booking_room_id ?? r.room_id ?? i} label={`Room ${r.room_number}`} value={`${r.category_name}${r.adults ? ` · ${guestsText(r.adults, r.children || 0)}` : ''}`} />
          ))}
          {!!b.special_requests && <Row label="Requests" value={b.special_requests} />}
        </View>

        {/* Guest + edit */}
        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: editing ? 8 : 0 }}>
            <Text style={[styles.cardTitle, { color: theme.primary, marginBottom: editing ? 0 : 6 }]}>👤 Guest</Text>
            {canModify && !editing && <TouchableOpacity onPress={startEdit}><Text style={{ color: theme.primary, fontWeight: '800', fontSize: 13 }}>Edit</Text></TouchableOpacity>}
          </View>
          {editing ? (
            <>
              {[['First name', 'guest_first_name'], ['Last name', 'guest_last_name'], ['Phone', 'guest_phone'], ['Special requests', 'special_requests']].map(([label, k]) => (
                <View key={k} style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1, color: theme.textLight, marginBottom: 5 }}>{label.toUpperCase()}</Text>
                  <TextInput
                    style={[styles.reviewInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.background, minHeight: k === 'special_requests' ? 80 : 0, marginBottom: 0, paddingVertical: 10 }]}
                    value={form[k]} onChangeText={v => setForm(p => ({ ...p, [k]: v }))}
                    keyboardType={k === 'guest_phone' ? 'phone-pad' : 'default'} multiline={k === 'special_requests'} textAlignVertical={k === 'special_requests' ? 'top' : 'center'}
                  />
                </View>
              ))}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity style={[styles.uploadBtn, { flex: 1, borderColor: theme.border }]} onPress={() => setEditing(false)} disabled={saving}><Text style={{ color: theme.textLight, fontWeight: '700' }}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.uploadBtn, { flex: 1, borderColor: theme.primary, backgroundColor: theme.primary }]} onPress={saveEdit} disabled={saving}>
                  {saving ? <ActivityIndicator color={theme.secondary} /> : <Text style={{ color: theme.secondary, fontWeight: '800' }}>Save</Text>}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Row label="Name"  value={`${b.guest_first_name || ''} ${b.guest_last_name || ''}`.trim()} />
              <Row label="Email" value={b.guest_email} />
              <Row label="Phone" value={b.guest_phone} />
              {!canModify && ['pending', 'confirmed'].includes(b.status) && (
                <Text style={{ fontSize: 11.5, color: theme.textLight, marginTop: 8 }}>Changes are only possible up to 24 hours before check-in — please contact the hotel.</Text>
              )}
            </>
          )}
        </View>

        {/* Payment */}
        <View style={[styles.card, { backgroundColor: theme.white }]}>
          <Text style={[styles.cardTitle, { color: theme.primary }]}>💳 Payment</Text>
          <Row label="Method"    value={payLabel(b.payment_method)} />
          <Row label="Status"    value={(b.payment_status || '—').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())} />
          {Number(b.subtotal) > 0 && <Row label="Subtotal" value={fmtNPR(b.subtotal)} />}
          {Number(b.discount_amount) > 0 && <Row label="Discount" value={`− ${fmtNPR(b.discount_amount)}`} />}
          {Number(b.taxes) > 0 && <Row label="VAT" value={fmtNPR(b.taxes)} />}
          {Number(b.service_charge) > 0 && <Row label="Service charge" value={fmtNPR(b.service_charge)} />}
          {amount != null && <Row label="Total" value={fmtNPR(amount)} highlight />}
        </View>

        {/* Pay + upload proof */}
        {needsProof && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            {b.payment_method === 'qr_transfer' && (
              <PaymentInstructions hotel={hotel} method="qr_transfer" reference={b.booking_reference} total={amount} theme={theme} />
            )}
            <ProofUploader reference={b.booking_reference} bookingId={b.id} theme={theme} onUploaded={() => { refresh(); Alert.alert('✅ Uploaded', 'Payment proof uploaded. We will verify it within 24 hours.'); }} />
          </View>
        )}
        {b.payment_status === 'proof_submitted' && (
          <View style={[styles.card, { backgroundColor: '#ecfdf5' }]}>
            <Text style={{ color: '#065f46', fontSize: 13, lineHeight: 19 }}>Payment proof received — hotel staff are verifying your receipt.</Text>
          </View>
        )}

        {/* Review */}
        {canReview && (
          <View style={[styles.card, { backgroundColor: theme.white }]}>
            <Text style={[styles.cardTitle, { color: theme.primary }]}>⭐ Leave a Review</Text>
            <Text style={[styles.reviewSub, { color: theme.textLight }]}>How was your stay?</Text>
            <StarInput rating={rating} onChange={setRating} />

            {/* Fix: proper TextInput instead of <Text> */}
            <TextInput
              style={[styles.reviewInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.background }]}
              value={reviewText}
              onChangeText={setReviewText}
              placeholder="Share your experience at the hotel…"
              placeholderTextColor={theme.textLight}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.reviewBtn, { backgroundColor: theme.primary }, submittingReview && { opacity: 0.6 }]}
              onPress={handleReview}
              disabled={submittingReview}
            >
              {submittingReview
                ? <ActivityIndicator color={theme.secondary} />
                : <Text style={[styles.reviewBtnText, { color: theme.secondary }]}>Submit Review</Text>
              }
            </TouchableOpacity>
          </View>
        )}

        {reviewDone && (
          <View style={[styles.card, styles.reviewDoneCard]}>
            <Text style={styles.reviewDoneText}>⭐ Review submitted — pending approval. Thank you!</Text>
          </View>
        )}

        {/* Cancel */}
        {canCancel && (
          <TouchableOpacity
            style={[styles.cancelBtn, cancelling && { opacity: 0.6 }]}
            onPress={handleCancel}
            disabled={cancelling}
          >
            {cancelling
              ? <ActivityIndicator color="#dc2626" />
              : <>
                  <Text style={styles.cancelBtnText}>Request Cancellation</Text>
                  <Text style={styles.cancelBtnSub}>Contact the hotel to cancel</Text>
                </>
            }
          </TouchableOpacity>
        )}

        <View style={{ height: 50 }} />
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
  headerTitle: { flex: 1, color: '#fff', fontSize: 18, fontWeight: '700' },
  content: { padding: 16, gap: 12 },
  heroCard: { borderRadius: 18, padding: 22, alignItems: 'center' },
  heroLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 2, marginBottom: 6 },
  heroRef: { fontSize: 28, fontWeight: '800', letterSpacing: 2, marginBottom: 8 },
  heroRoom: { fontSize: 18, fontWeight: '700' },
  card: { borderRadius: 18, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  rowLabel: { fontSize: 13, color: '#6b7280' },
  rowValue: { fontSize: 13, fontWeight: '600', color: '#1e293b', maxWidth: '60%', textAlign: 'right' },
  rowHighlight: { fontSize: 16, fontWeight: '800', color: '#1a3c2e' },
  proofHint: { fontSize: 13, lineHeight: 20, marginBottom: 14 },
  proofPreview: { width: '100%', height: 170, borderRadius: 12, marginBottom: 12 },
  uploadBtn: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  uploadBtnText: { fontSize: 14, fontWeight: '700' },
  reviewSub: { fontSize: 13, marginBottom: 14 },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  starBtn: { padding: 4 },
  star: { fontSize: 34 },
  ratingLabel: { fontSize: 14, fontWeight: '700', color: '#f59e0b', marginLeft: 8 },
  reviewInput: {
    borderWidth: 1.5, borderRadius: 14, padding: 14,
    minHeight: 110, fontSize: 14, lineHeight: 22, marginBottom: 14,
  },
  reviewBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  reviewBtnText: { fontSize: 14, fontWeight: '800' },
  reviewDoneCard: { backgroundColor: '#f0fdf4', alignItems: 'center' },
  reviewDoneText: { color: '#065f46', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  cancelBtn: {
    borderWidth: 1.5, borderColor: '#dc2626', borderRadius: 16,
    paddingVertical: 18, alignItems: 'center', backgroundColor: '#fff5f5',
  },
  cancelBtnText: { color: '#dc2626', fontSize: 15, fontWeight: '800' },
  cancelBtnSub: { color: '#ef4444', fontSize: 11, marginTop: 4 },
});
