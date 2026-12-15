// Invoice / payment reference — same pattern the website sends: month letter + MM + DD + 2-digit room id (e.g. D120401)
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
export function tempInvoiceRef(roomId) {
  const n = new Date();
  return MONTH_LETTERS[n.getMonth()] + String(n.getMonth() + 1).padStart(2, '0') + String(n.getDate()).padStart(2, '0')
    + String(roomId || '0').padStart(2, '0');
}

// Payment methods the hotel switched on in Admin → Settings → Payments (same rules as the website).
export function paymentOptions(hotel, features = {}) {
  return [
    (features.cash_payment !== false && Number(hotel?.cash_payment_enabled ?? 1)) && { value: 'cash', icon: '💵', label: 'Pay at the hotel', desc: 'Pay when you arrive. Your reservation is held until the hotel confirms it.' },
    (features.qr_payment !== false && Number(hotel?.qr_payment_enabled)) && { value: 'qr_transfer', icon: '📱', label: hotel?.qr_payment_title || 'QR / bank transfer', desc: 'Scan the QR or transfer to the account shown, then upload your payment proof.' },
    (features.online_payment !== false && Number(hotel?.online_payment_enabled)) && { value: 'card', icon: '💳', label: 'Credit card (online)', desc: 'Pay online by card.' },
  ].filter(Boolean);
}
