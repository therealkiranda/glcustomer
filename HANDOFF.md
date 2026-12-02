# Customer App (glcustomer) — SDK 58 + Website Sync — Handoff

Date: 2026-12-01 · Owner: Kiran Khadka (Primelogic) · App: `glcustomer` (Hotel Kanyam) · Website: `hotel` v1.0.0
Version bump in this change: app `1.0.0 → 1.1.0`, Android `versionCode 1 → 2`.

## 1. What was asked
1. Update the customer mobile app to match the website (hotel.zip, v1.0.0 backend).
2. Update everything to Expo SDK 58.
3. Provide a handoff file for every prompt.

## 2. Status

| Item | State |
|---|---|
| App code aligned with website API | Done (static review + syntax check of every file) |
| Package / config upgrade to SDK 58 | Done in files, **not installed or run** (see §6) |
| `npm install`, `expo-doctor`, dev build, real-device test | **Not done — must be done by you** |
| Website (`hotel.zip`) | **Not modified** (read-only reference) |

I could not run `npm install` (no network in my workspace), so nothing was built or launched. Every `.js` file passes a JSX syntax parse and all relative imports resolve, but runtime behaviour is untested.

## 3. Website ↔ app mismatches found and fixed

| # | Problem in old app | Fix |
|---|---|---|
| 1 | `/rooms` returns **room categories** (`images` = array of path strings). App read `images[0].image_path` → no pictures | `src/utils/rooms.js` helpers (`roomImages`, `roomPrice`, `roomName`, …) used everywhere |
| 2 | Booking sent the category id as `room_id`; the website needs an **individual room id** | Step 3 now calls `POST /bookings/check-availability` (by category + dates) to get a free `room_id`, then books it |
| 3 | `GET /rooms/available` does not exist | `GET /rooms?check_in&check_out&adults&children`; categories with `availability.available_rooms > 0` are offered |
| 4 | `PUT /auth/profile` does not exist | `PUT /users/profile` |
| 5 | `PUT /bookings/:id/cancel` does not exist | App now shows "Request Cancellation" → call/email hotel with the hotel's cancellation policy (see §7) |
| 6 | Payment proof field `payment_proof` on `/payments/upload-proof`; backend expects `proof` | Fixed. Also `payment_status` is `unpaid` (not `pending`) |
| 7 | Reviews sent `rating`/`review`; backend needs `guest_name`, `rating_overall`, `comment`. Review cards read `rating` | Fixed both ways |
| 8 | `GET /public/stats` does not exist | Home stats now come from hotel settings `stat1..4_value/label` (same as website) |
| 9 | Password min length 6; backend requires 8 | Register + change-password now require 8 |
| 10 | Blog list has no body; author field is `author_name`; content is HTML | Post screen loads `/public/blog/:slug`, strips HTML to text, uses `author_name` |
| 11 | Client computed invoice number/prices and sent them | Removed; server computes nights, taxes, totals, invoice. Invoice number + total shown on the success screen |
| 12 | `BookingStep3Screen` used `room` before it was declared (would crash) | Fixed |
| 13 | Currency rates hard-coded (NPR base) | Live from `/public/exchange-rates` (USD base); prices converted from the hotel's `default_currency`; hotel default used until the guest picks one |
| 14 | Payment methods hard-coded | Only methods enabled in website settings are offered (`cash_payment_enabled`, `qr_payment_enabled`) |
| 15 | Policies (check-in/out, smoking, pets, children, cancellation) hard-coded | Read from hotel settings |
| 16 | "Book" ignored the website's booking switch | Honors `booking_system_enabled` / `maintenance_message` on Room Detail |
| 17 | Hero media: always preferred Lumière | Follows the website's active `layout_theme`; video plays only when hero type is `video` (as on the website) |
| 18 | "My Bookings" used `/bookings/my` | `/users/bookings` (also finds guest bookings made with the same email) |
| 19 | Server URL repeated in 8 files | One place: `src/services/config.js`; override with `EXPO_PUBLIC_API_URL` (set in `eas.json`) |

## 4. SDK 58 changes

| Area | Change |
|---|---|
| Core | expo `~58.0.0`, react `19.3.0`, react-native `0.88.0` |
| `expo-av` | **Removed in SDK 55.** Hero video now uses `expo-video` (`useVideoPlayer` + `VideoView`) |
| Reanimated | v3 → v4 + new required `react-native-worklets`. `babel.config.js` no longer lists `react-native-reanimated/plugin` (babel-preset-expo handles it) |
| New Architecture | Always on; removed `newArchEnabled` from `app.json` |
| StatusBar | RN 0.88 removed `backgroundColor`/`translucent`. New `components/ui/AppStatusBar.js` wraps `expo-status-bar`; all 17 usages switched |
| Navigation | React Navigation v6 → v7; `@react-navigation/stack` → `@react-navigation/native-stack` (no JS gesture dependency). `animationEnabled:false` → `animation:'none'` |
| Gesture handler | Removed (no longer used; avoids the v3 migration) |
| `expo-image-picker` | `MediaTypeOptions.Images` → `mediaTypes: ['images']` |
| Android permissions | Removed storage/camera/microphone permissions (app only picks photos; the picker plugin handles it) |
| Icon | `app.json` referenced a missing `assets/icon.png`; generated one (1024×1024) from the adaptive icon on `#1a3c2e` — replace with your real icon if you have one |
| Lockfile | `package-lock.json` deleted (it was for SDK 52); a new one is created by `npm install` |
| Other | `engines.node >= 22.13`; scripts `doctor`, `fix-deps`; `eas.json` gets `EXPO_PUBLIC_API_URL` env |

## 5. Files changed (all under `glcustomer/`)
New: `src/services/config.js`, `src/utils/rooms.js`, `src/components/ui/AppStatusBar.js`, `assets/icon.png`, `HANDOFF.md`.
Changed: `package.json`, `app.json`, `eas.json`, `babel.config.js`, `App.js`, `src/services/api.js`, `src/context/{BookingContext,ThemeContext}.js`, `src/navigation/{Root,Booking}Navigator.js`, and the screens: Home, Rooms, RoomDetail, BookingStep1/2/3/Success, MyBookings, BookingDetail, Profile, Register, Blog, BlogPost (StatusBar swap also touches Login, Splash, Onboarding, CurrencyPickerModal).
Removed: `package-lock.json`.

## 6. You must do next (on your computer, Node 22.13+)
```bash
cd glcustomer
npm install
npx expo install --fix        # aligns every package to the exact SDK 58 versions
npx expo-doctor
npx expo prebuild --clean     # only if you keep ios/android folders; otherwise skip
eas build --profile preview --platform android   # SDK 58 needs a NEW development/preview build; old Expo Go will not open it
```
**Verify these — I could not confirm them against the registry:**
- Exact versions in `package.json`. I took them from Expo's SDK 58 changelog and third-party upgrade notes, which disagree slightly on some (e.g. reanimated 4.7.0 vs 4.7.1, screens 4.28 vs 4.30). `expo install --fix` is the authority.
- `expo-*` packages are set to `~58.0.0` (Expo now versions them with the SDK). `@react-native-async-storage/async-storage` is `^2.2.0` — check what `--fix` selects.
- React Navigation `^7` was chosen without checking for a newer major.
- Top-level `"splash"` in `app.json`: expo-doctor may ask you to move it to the `expo-splash-screen` plugin.
- iOS 27: iPhones can be resized, so orientation lock (`"orientation": "portrait"`) may not be enforced.
- Android release builds now use R8 minification; if a release build crashes, report it and add keep rules.

Then test on a device: splash → currency → home (video/image) → rooms → room detail → book (dates, guest, QR/cash, proof upload) → success → My Bookings → proof upload → review → profile edit / password change → register/login.

## 7. Website follow-ups (not done — website untouched)
- **Customer self-cancel:** add e.g. `PUT /api/bookings/:ref/cancel` (owner or reference holder, status pending/confirmed, respect cancellation policy). Then the app can replace the "contact hotel" dialog with a real cancel call.
- `check-availability` rejects a check-in dated "today" (midnight is compared to the current time), so same-day bookings fail with "check_in cannot be in the past". Same on the website; fix server-side if same-day booking is wanted.
- Tax (13%) and service (10%) are hard-coded in the backend and mirrored in the app's estimate; the server value is final.
- A release of the website is needed only if you add the cancel endpoint.

## 8. Behaviour changes to be aware of
- Guests choose a **room type**, not a specific room number; the number is assigned at booking.
- The invoice number is shown **after** booking (it used to be shown before payment).
- The Rooms "Available" filter means "available tonight"; "Sold out" replaces "Occupied".
- Hero video plays only when the website's hero type is "video" (default on a fresh install is "animated", so it will show the hero image/colour).

## 9. Mobile app run notes
- Server URL: `src/services/config.js` (default `https://hotel.primelogic.com.np`), or `EXPO_PUBLIC_API_URL`.
- Auth tokens: AsyncStorage keys `gl_guest_token`, `gl_guest_user`; currency choice: `gl_currency_chosen`.
