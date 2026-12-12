// src/context/BookingContext.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
//
// Website v1.0.2.x is NPR-only (no currency switcher, no exchange-rate endpoint).
// All amounts coming from the API are Nepalese Rupees. Totals, taxes and service charge
// are calculated by the SERVER (POST /bookings/quote) — the app never computes them itself.
import React, { createContext, useState, useContext, useCallback, useMemo } from 'react';

export const BookingContext = createContext();

export const CURRENCY_CODE   = 'NPR';
export const CURRENCY_SYMBOL = '₨';

// Same format as the website (utils/currency.js → fmtNPR): "₨ 12,500"
export function fmtNPR(amount, decimals = 0) {
  const n = Number(amount) || 0;
  const [int, frac] = n.toFixed(decimals).split('.');
  // Indian digit grouping (12,34,567) — same as the website's en-IN locale, without relying on Intl in Hermes.
  const last3 = int.slice(-3);
  const rest  = int.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  return `${CURRENCY_SYMBOL} ${grouped}${frac ? '.' + frac : ''}`;
}

// Kept with the old signature so every screen keeps working; the 2nd argument is ignored (NPR only).
export function formatPrice(amount /*, currency */) { return fmtNPR(amount); }
export const convertPrice = amount => Number(amount) || 0;

const EMPTY = {
  checkIn: null, checkOut: null, adults: 1, children: 0,
  selectedRooms: [],          // [{ room_id, room_number, category_name, price..., adults, children, max_adults, max_children, max_occupancy, room }]
  quote: null,                // last /bookings/quote response
  promoCode: '',
  guestDetails: {}, guestPassword: '',
  paymentMethod: null, specialRequests: '',
};

export const BookingProvider = ({ children }) => {
  const [booking, setBooking] = useState(EMPTY);

  const updateBooking = useCallback(patch => setBooking(prev => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) })), []);
  const resetBooking  = useCallback(() => setBooking(EMPTY), []);

  const nights = booking.checkIn && booking.checkOut
    ? Math.max(0, Math.round((new Date(booking.checkOut + 'T00:00:00') - new Date(booking.checkIn + 'T00:00:00')) / 86400000))
    : 0;

  const value = useMemo(() => ({
    booking, updateBooking, resetBooking,
    currency: CURRENCY_CODE, nights,
    formatPrice: amt => fmtNPR(amt),
  }), [booking, updateBooking, resetBooking, nights]);

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
};

export const useBooking = () => useContext(BookingContext);
