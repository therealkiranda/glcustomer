#!/usr/bin/env node
/* Generate native Expo identity/assets from the hotel's published public app configuration.
 * Usage: EXPO_PUBLIC_API_URL=https://hotel.example.com npm run build:hotel
 * The API address is the only hotel-specific input; no credentials are requested or stored.
 */
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const root = path.resolve(__dirname, '..');
const apiOrigin = String(process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '').replace(/\/api$/i, '');
const checkOnly = process.argv.includes('--check');
const configPath = path.join(root, 'app.json');

function fail(message) { console.error(`\n[hotel-build] ${message}\n`); process.exit(1); }
function safePackage(value) {
  const id = String(value || '').trim();
  if (!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(id)) fail(`Invalid Android application ID: ${id || '(empty)'}`);
  return id;
}
async function downloadAsset(assetPath, target) {
  if (!assetPath) return false;
  const url = /^https?:\/\//i.test(assetPath) ? assetPath : `${apiOrigin}/${assetPath.replace(/^\/+/, '')}`;
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol)) fail(`Unsupported asset URL: ${url}`);
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) fail(`Could not download branding asset (${response.status}): ${url}`);
  const type = response.headers.get('content-type') || '';
  if (!type.startsWith('image/')) fail(`Branding asset is not an image: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 100 || bytes.length > 12 * 1024 * 1024) fail(`Branding image size is invalid: ${url}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
  console.log(`[hotel-build] downloaded ${path.relative(root, target)} (${bytes.length} bytes)`);
  return true;
}

(async () => {
  if (!apiOrigin) fail("Set EXPO_PUBLIC_API_URL to the hotel PMS origin before running this script.");
  let origin; try { origin = new URL(apiOrigin); } catch { fail('EXPO_PUBLIC_API_URL must be a valid HTTP(S) URL.'); }
  if (!['http:', 'https:'].includes(origin.protocol)) fail('Only HTTP(S) API origins are supported.');
  const response = await fetch(`${apiOrigin}/api/public/app-config`, { headers: { Accept: 'application/json' } });
  if (!response.ok) fail(`Published app configuration request failed (${response.status}). Publish settings in the Hotel PMS first.`);
  const cfg = await response.json();
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) fail('The PMS returned an invalid app configuration.');
  const build = cfg.build || {};
  const packageId = safePackage(build.android_package_id || cfg.android_package_id);
  const appName = String(build.android_app_name || cfg.app_name || cfg.hotel_name || 'Hotel').trim().slice(0, 45);
  if (!appName) fail('The PMS app name is empty.');
  if (checkOnly) {
    console.log(`[hotel-build] configuration valid: ${appName} (${packageId}), revision ${cfg.config_revision || 0}`);
    return;
  }
  const expo = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const easPath = path.join(root, 'eas.json');
  const eas = JSON.parse(fs.readFileSync(easPath, 'utf8'));
  for (const profile of Object.values(eas.build || {})) {
    if (profile && typeof profile === 'object') { profile.env = { ...(profile.env || {}), EXPO_PUBLIC_API_URL: apiOrigin }; }
  }
  const assets = path.join(root, 'assets', 'hotel-brand');
  const icon = path.join(assets, 'icon.png');
  const adaptive = path.join(assets, 'adaptive-icon.png');
  const splash = path.join(assets, 'splash.png');
  const iconOk = await downloadAsset(build.launcher_icon_path || cfg.launcher_icon_path, icon);
  if (iconOk) await downloadAsset(build.launcher_icon_path || cfg.launcher_icon_path, adaptive);
  else { for (const file of [icon, adaptive]) if (fs.existsSync(file)) fs.unlinkSync(file); }
  const splashOk = await downloadAsset(build.splash_image_path || cfg.splash_image_path, splash);
  if (!splashOk && fs.existsSync(splash)) fs.unlinkSync(splash);
  expo.expo.name = appName;
  expo.expo.slug = String(build.slug || packageId.split('.').pop()).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 30);
  expo.expo.android = expo.expo.android || {};
  expo.expo.android.package = packageId;
  if (iconOk) {
    expo.expo.icon = './assets/hotel-brand/icon.png';
    expo.expo.android.adaptiveIcon = { ...(expo.expo.android.adaptiveIcon || {}), foregroundImage: './assets/hotel-brand/adaptive-icon.png' };
  } else {
    expo.expo.icon = './assets/icon.png';
    expo.expo.android.adaptiveIcon = { ...(expo.expo.android.adaptiveIcon || {}), foregroundImage: './assets/adaptive-icon.png' };
  }
  expo.expo.splash = { ...(expo.expo.splash || {}), image: splashOk ? './assets/hotel-brand/splash.png' : './assets/splash-icon.png', resizeMode: 'contain', backgroundColor: build.splash_background_color || '#ffffff' };
  fs.writeFileSync(configPath, `${JSON.stringify(expo, null, 2)}\n`);
  fs.writeFileSync(easPath, `${JSON.stringify(eas, null, 2)}\n`);
  console.log(`[hotel-build] generated native config for ${appName} (${packageId})`);
  console.log('[hotel-build] Run eas build --platform android --profile production when ready.');
})().catch(error => fail(error.message || String(error)));
