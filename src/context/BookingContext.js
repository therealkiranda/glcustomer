// src/context/BookingContext.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import React, { createContext, useState, useContext, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { useTheme } from './ThemeContext';
import { roomPrice } from '../utils/rooms';

export const BookingContext = createContext();

const CURRENCIES = [
  { code: 'NPR', flag: '🇳🇵', symbol: 'Rs' },
  { code: 'USD', flag: '🇺🇸', symbol: '$' },
  { code: 'INR', flag: '🇮🇳', symbol: '₹' },
  { code: 'EUR', flag: '🇪🇺', symbol: '€' },
  { code: 'JPY', flag: '🇯🇵', symbol: '¥' },
];

// Live exchange rates come from the website (/api/public/exchange-rates, USD base).
// Prices in the database are stored in the hotel's default currency (hotel.default_currency).
// These module-level values are updated by BookingProvider; formatPrice() reads them.
const FALLBACK_USD_RATES = { USD: 1, NPR: 133.5, INR: 83.5, JPY: 154.0 };
let LIVE = { priceCurrency: 'NPR', rates: FALLBACK_USD_RATES };

export function getCurrencyMeta(code) {
  return CURRENCIES.find(c => c.code === code) || { code, flag: '', symbol: code };
}

// The currency we can really show: the requested one if we have a rate for it and for the
// price currency, otherwise the price currency itself (never show a wrong symbol).
function effectiveCurrency(currency) {
  const { priceCurrency, rates } = LIVE;
  if (!currency || currency === priceCurrency) return priceCurrency;
  return rates[currency] && rates[priceCurrency] ? currency : priceCurrency;
}

export function convertPrice(amount, currency) {
  const { priceCurrency, rates } = LIVE;
  const cur = effectiveCurrency(currency);
  const n = Number(amount) || 0;
  const converted = cur === priceCurrency ? n : (n / rates[priceCurrency]) * rates[cur];
  return Math.round(converted * 100) / 100;
}

export function formatPrice(amount, currency) {
  const cur  = effectiveCurrency(currency || LIVE.priceCurrency);
  const meta = getCurrencyMeta(cur);
  const val  = convertPrice(amount, cur);
  if (cur === 'JPY') return `${meta.symbol}${Math.round(val).toLocaleString()}`;
  return `${meta.symbol}${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export { CURRENCIES };

const EMPTY = {
  checkIn: null, checkOut: null, adults: 1, children: 0,
  room: null, guestDetails: {}, paymentMethod: 'qr_transfer',
  proofUri: null, specialRequests: '',
};

export const BookingProvider = ({ children }) => {
  const [booking, setBooking] = useState(EMPTY);
  const { hotel } = useTheme();
  const [currency, setCurrencyState] = useState('NPR');
  const [ratesVersion, setRatesVersion] = useState(0);
  const userPicked = useRef(false);

  // Remember that the visitor picked a currency, so the hotel default never overrides it.
  const setCurrency = useCallback((code) => { userPicked.current = true; setCurrencyState(code); }, []);

  // Prices are stored in the hotel's default currency.
  useEffect(() => {
    const base = hotel?.default_currency || 'NPR';
    LIVE = { ...LIVE, priceCurrency: base };
    if (!userPicked.current) setCurrencyState(base);
    setRatesVersion(v => v + 1);
  }, [hotel?.default_currency]);

  useEffect(() => {
    let alive = true;
    api.get('/public/exchange-rates')
      .then(r => {
        const rates = r.data?.rates;
        if (alive && rates && Object.keys(rates).length) {
          LIVE = { ...LIVE, rates: { ...FALLBACK_USD_RATES, ...rates } };
          setRatesVersion(v => v + 1);
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const updateBooking = (patch) => setBooking(prev => ({ ...prev, ...patch }));
  const resetBooking  = () => setBooking(EMPTY);

  const nights = booking.checkIn && booking.checkOut
    ? Math.max(0, Math.ceil((new Date(booking.checkOut) - new Date(booking.checkIn)) / 86400000))
    : 0;

  const price         = roomPrice(booking.room);
  const subtotal      = price * nights;
  const taxes         = subtotal * 0.13;
  const serviceCharge = subtotal * 0.10;
  const total         = subtotal + taxes + serviceCharge;

  return (
    <BookingContext.Provider value={{
      booking, updateBooking, resetBooking,
      currency, setCurrency, nights, ratesVersion,
      subtotal, taxes, serviceCharge, total,
      formatPrice: (amt) => formatPrice(amt, currency),
    }}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => useContext(BookingContext);
