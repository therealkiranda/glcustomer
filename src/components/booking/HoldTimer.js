// src/components/booking/HoldTimer.js — "complete payment before your room hold expires" countdown
import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';

export const fmtCountdown = sec => {
  const s = Math.max(0, Math.floor(sec));
  const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

export default function HoldTimer({ secondsLeft, onExpire }) {
  const [left, setLeft] = useState(secondsLeft);
  useEffect(() => { setLeft(secondsLeft); }, [secondsLeft]);
  useEffect(() => {
    if (left == null || left <= 0) return;
    const t = setInterval(() => setLeft(v => (v == null ? v : Math.max(0, v - 1))), 1000);
    return () => clearInterval(t);
  }, [left == null || left <= 0]);
  useEffect(() => { if (left === 0) onExpire?.(); }, [left === 0]);
  if (left == null) return null;
  const expired = left <= 0;
  return (
    <View style={{ backgroundColor: expired ? '#fee2e2' : '#fff7ed', borderColor: expired ? '#fca5a5' : '#fdba74', borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 14 }}>
      <Text style={{ color: expired ? '#991b1b' : '#9a3412', fontWeight: '800', fontSize: 13.5, textAlign: 'center' }}>
        {expired ? 'Payment hold expired' : 'Complete payment before your room hold expires'}
      </Text>
      {!expired && <Text style={{ fontFamily: undefined, fontVariant: ['tabular-nums'], fontSize: 28, fontWeight: '800', color: '#9a3412', marginTop: 4 }}>{fmtCountdown(left)}</Text>}
      <Text style={{ color: '#7c2d12', fontSize: 11.5, marginTop: 4, textAlign: 'center' }}>
        {expired ? 'The room may have been released. Please contact the hotel before paying.' : 'Uploading your payment proof pauses the countdown while the hotel verifies it.'}
      </Text>
    </View>
  );
}
