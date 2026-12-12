# Customer App (glcustomer) — v1.1.0 — synced to website v1.0.2.5

Owner: Kiran Khadka (Primelogic) · App: `glcustomer` (Hotel Kanyam) · Expo SDK 58

## Run it
```
npm install
npx expo start          # scan with Expo Go
```
Server address: `src/services/config.js` (default `https://hotel.primelogic.com.np`, override with `EXPO_PUBLIC_API_URL`).
If Expo Go on your phone says the project is "incompatible", the store version of Expo Go supports a different SDK:
use `npx expo install expo@latest --fix` (SDK 59) or build a dev client with EAS.

## What changed to match the website (v1.0.2.x)
- **NPR only.** Currency picker / exchange rates removed (the website dropped `/public/exchange-rates`). Prices come from the server; the app never calculates VAT, service charge or totals.
- **New 4-step multi-room booking:** (1) dates, guests, pick physical rooms from `/rooms/available`, promo code → `/bookings/quote`; (2) guest details (+ password for new guests); (3) payment method (Cash / QR-bank transfer / Card, only those the hotel enabled) ; (4) review + terms → `POST /bookings/multi` with an `Idempotency-Key` (no double bookings on retry; 409 "room just taken" handled).
- **Success screen:** reference, 30-minute payment-hold countdown, hotel QR/bank details, payment-screenshot upload (`/payments/upload-proof`), account-created notice.
- **My Bookings / Booking detail:** multi-room, hold timer, price split, edit guest name/phone/requests (only >24h before check-in), upload proof, cancellation = contact the hotel (the website has no self-cancel endpoint).
- Auth: `/auth/me` profile load, stays signed in on network errors, returns to the previous screen after login/register.
- Room / Home / Rooms screens fixed to the real fields (`size_sqm`, `floor_range`, `max_occupancy`, images); amenity icons no longer show icon names as text; hardcoded 1.23 VAT removed.
- `package.json` pinned to SDK 58 versions; stale SDK 52 lockfile replaced.

## How it was tested
The real website backend (v1.0.2.5 + MariaDB, demo data) was run and the real `<App/>` was rendered against it (jest-expo + Testing Library): guest cash booking, logged-in 2-room QR booking + proof upload, login / wrong password, My Bookings, booking edit, cancel guidance, promo (valid + invalid), 409 conflict, Profile edit/sign-out, Blog. Android and iOS Metro bundles export cleanly.
NOT tested: on a physical device / in Expo Go (not possible here), real camera/photo picker, push, card payment gateway.
