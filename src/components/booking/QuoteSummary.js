// src/components/booking/QuoteSummary.js
// Price breakdown straight from POST /bookings/quote — the server does all the maths.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { fmtNPR } from '../../context/BookingContext';
import { plural, guestsText } from '../../utils/rooms';

function Row({ label, value, bold, green }) {
  return (
    <View style={[s.row, bold && s.boldRow]}>
      <Text style={[s.label, bold && s.boldLabel, green && { color: '#047857' }]}>{label}</Text>
      <Text style={[s.value, bold && s.boldValue, green && { color: '#047857' }]}>{value}</Text>
    </View>
  );
}

export default function QuoteSummary({ quote, selectedRooms = [], theme, title = 'Booking summary' }) {
  if (!quote) return null;
  const lines = quote.rooms?.length ? quote.rooms : selectedRooms;
  return (
    <View style={[s.card, { backgroundColor: theme.white }]}>
      <Text style={[s.title, { color: theme.primary }]}>{title}</Text>
      {lines.map((r, i) => (
        <View key={r.room_id ?? i} style={s.roomLine}>
          <View style={{ flex: 1 }}>
            <Text style={[s.roomName, { color: theme.text }]}>Room {r.room_number} · {r.category_name || r.category}</Text>
            <Text style={[s.roomSub, { color: theme.textLight }]}>
              {guestsText(Number(r.adults) || 1, Number(r.children) || 0)} · {plural(Number(r.nights ?? quote.nights) || 0, 'night')}
              {r.average_rate ? ` · ${fmtNPR(r.average_rate)}/night` : ''}
            </Text>
          </View>
          <Text style={[s.roomPrice, { color: theme.primary }]}>{fmtNPR(r.subtotal)}</Text>
        </View>
      ))}
      <View style={[s.sep, { backgroundColor: theme.border }]} />
      <Row label="Subtotal" value={fmtNPR(quote.subtotal)} />
      {Number(quote.discount) > 0 && <Row green label={`Discount${quote.promo?.code ? ` (${quote.promo.code})` : ''}`} value={`− ${fmtNPR(quote.discount)}`} />}
      {Number(quote.taxes) > 0 && <Row label={`VAT${quote.vat_percent ? ` (${quote.vat_percent}%)` : ''}`} value={fmtNPR(quote.taxes)} />}
      {Number(quote.service_charge) > 0 && <Row label={`Service charge${quote.service_charge_percent ? ` (${quote.service_charge_percent}%)` : ''}`} value={fmtNPR(quote.service_charge)} />}
      <Row bold label="Total" value={fmtNPR(quote.total)} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  title: { fontSize: 14, fontWeight: '800', marginBottom: 12 },
  roomLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  roomName: { fontSize: 13.5, fontWeight: '700' },
  roomSub: { fontSize: 11.5, marginTop: 2 },
  roomPrice: { fontSize: 13.5, fontWeight: '800', marginLeft: 8 },
  sep: { height: 1, marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  boldRow: { paddingTop: 10, marginTop: 4, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  label: { fontSize: 13, color: '#6b7280' },
  value: { fontSize: 13, color: '#1e293b', fontWeight: '600' },
  boldLabel: { fontSize: 15, fontWeight: '800', color: '#1a3c2e' },
  boldValue: { fontSize: 19, fontWeight: '800', color: '#1a3c2e' },
});
