# White-label Android build workflow

The mobile source is shared. Each hotel receives a separately branded native Android application.

## Per-hotel build

1. In that hotel's Hotel PMS, open **Admin → Mobile App Settings**.
2. Configure the Android app name, unique Android package ID, launcher icon and native splash image.
3. Save and **Publish settings**. Draft settings are not exposed to the app/build workflow.
4. Set only the target PMS origin and run:

```bash
EXPO_PUBLIC_API_URL=https://hotel.example.com npm run build:hotel
```

5. Review the generated `app.json` and `assets/hotel-brand/` files.
6. Build the Android app:

```bash
eas build --platform android --profile production
```

The build script downloads only public branding assets and consumes the published `/api/public/app-config` response. Never put API credentials, payment secrets, signing keys or admin tokens in the public config. EAS signing credentials remain managed by EAS.

## Runtime configuration

At startup the app fetches `/api/public/app-config`, merges it with the legacy `/api/public/settings` hotel/theme data, and caches the last successful published configuration in AsyncStorage. If the server is unavailable, the app uses the cached configuration; a first launch without cache uses safe defaults.

Changing runtime colours, labels, onboarding slides, section order, support details or feature visibility does not require a new native build. Changing the Android package ID, launcher icon or native splash requires a new native build and a separate Play Store listing.
