// src/components/booking/PaymentInstructions.js
// "How to pay" block — same content as the website's PaymentInstructions (QR + bank details).
import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, Modal, StyleSheet, Pressable } from 'react-native';
import { imgUrl } from '../../services/config';
import { fmtNPR } from '../../context/BookingContext';

export function QRModal({ visible, onClose, uri, reference, amount, theme }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => {}}>
          <Text style={[s.title, { color: theme.primary }]}>📱 Scan to Pay</Text>
          <Text style={s.sub}>Open your banking app or e-wallet and scan the QR code</Text>
          {uri ? <Image source={{ uri }} style={s.qrBig} resizeMode="contain" /> : null}
          {reference ? (
            <View style={[s.refBox, { borderColor: theme.primary }]}>
              <Text style={s.refLabel}>PAYMENT REFERENCE</Text>
              <Text style={[s.ref, { color: theme.primary }]} selectable>{reference}</Text>
              {amount != null && <Text style={s.amount}>Amount: <Text style={{ color: theme.secondary, fontWeight: '800' }}>{fmtNPR(amount)}</Text></Text>}
            </View>
          ) : null}
          <TouchableOpacity style={[s.closeBtn, { backgroundColor: theme.primary }]} onPress={onClose}>
            <Text style={{ color: theme.secondary, fontWeight: '800' }}>Close</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function PaymentInstructions({ hotel, method, reference, total, holdMinutes, theme, compact }) {
  const [showQR, setShowQR] = useState(false);
  if (method === 'cash') {
    return <Text style={[s.note, { color: theme.textLight }]}>Nothing to pay now. Settle your bill at the front desk when you arrive.</Text>;
  }
  if (method === 'card') {
    return <Text style={[s.note, { color: theme.textLight }]}>Card payment is completed online once the hotel confirms your booking.</Text>;
  }
  if (method !== 'qr_transfer') return null;

  const qr = hotel?.qr_code_image_path ? imgUrl(hotel.qr_code_image_path) : null;
  const bank = [['Bank', hotel?.qr_bank_name], ['Account name', hotel?.qr_account_name], ['Account number', hotel?.qr_account_number]].filter(([, v]) => v);
  return (
    <View style={[s.box, { borderColor: theme.border, backgroundColor: theme.background }]}>
      <Text style={[s.how, { color: theme.primary }]}>How to pay</Text>
      <Text style={[s.step, { color: theme.text }]}>1. {hotel?.qr_payment_instructions || 'Scan the QR code with your banking app or e-wallet.'}</Text>
      {reference ? <Text style={[s.step, { color: theme.text }]}>2. Use <Text style={{ fontWeight: '800', color: theme.primary }}>{reference}</Text> as the payment reference.</Text> : null}
      <Text style={[s.step, { color: theme.text }]}>
        {reference ? '3' : '2'}. Pay <Text style={{ fontWeight: '800' }}>{fmtNPR(total)}</Text>, then upload your payment proof after booking
        {holdMinutes ? ` — within ${holdMinutes} minutes, before the room hold expires.` : ' before the room hold expires.'}
      </Text>
      {bank.length > 0 && (
        <View style={s.bank}>
          {bank.map(([k, v]) => (
            <View key={k} style={s.bankRow}><Text style={s.bankK}>{k}</Text><Text style={[s.bankV, { color: theme.text }]} selectable>{v}</Text></View>
          ))}
        </View>
      )}
      {qr ? (
        <TouchableOpacity onPress={() => setShowQR(true)} style={[s.qrWrap, { borderColor: theme.primary }]} activeOpacity={0.85}>
          <Image source={{ uri: qr }} style={compact ? s.qrSmall : s.qr} resizeMode="contain" />
          <Text style={s.tap}>👆 Tap to enlarge & scan</Text>
        </TouchableOpacity>
      ) : (
        <Text style={[s.note, { color: theme.textLight, marginTop: 8 }]}>The hotel has not uploaded a QR code yet — use the bank details above.</Text>
      )}
      <QRModal visible={showQR} onClose={() => setShowQR(false)} uri={qr} reference={reference} amount={total} theme={theme} />
    </View>
  );
}

const s = StyleSheet.create({
  note: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  box: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 10 },
  how: { fontSize: 13, fontWeight: '800', marginBottom: 6 },
  step: { fontSize: 12.5, lineHeight: 19, marginBottom: 3 },
  bank: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#e5e7eb', paddingTop: 8 },
  bankRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  bankK: { fontSize: 12, color: '#6b7280' },
  bankV: { fontSize: 12.5, fontWeight: '700', maxWidth: '65%', textAlign: 'right' },
  qrWrap: { alignSelf: 'center', marginTop: 12, backgroundColor: '#fff', padding: 10, borderRadius: 14, borderWidth: 2, alignItems: 'center' },
  qr: { width: 170, height: 170 },
  qrSmall: { width: 120, height: 120 },
  tap: { fontSize: 11, color: '#6b7280', marginTop: 6 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { backgroundColor: '#fff', borderRadius: 20, padding: 20, width: '100%', maxWidth: 420, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 12.5, color: '#6b7280', marginTop: 4, marginBottom: 14, textAlign: 'center' },
  qrBig: { width: 280, height: 280 },
  refBox: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 10, padding: 12, marginTop: 14, alignSelf: 'stretch', alignItems: 'center' },
  refLabel: { fontSize: 10, letterSpacing: 1.2, color: '#9ca3af' },
  ref: { fontSize: 22, fontWeight: '800', letterSpacing: 1.5, marginTop: 4 },
  amount: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  closeBtn: { marginTop: 16, alignSelf: 'stretch', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
});
