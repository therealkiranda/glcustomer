// src/components/booking/ProofUploader.js
// Upload a payment screenshot to POST /payments/upload-proof (multipart field "proof", plus booking_reference).
import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api, { errMsg } from '../../services/api';

const EXT_BY_MIME = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/jpg': 'jpg' };

export default function ProofUploader({ reference, bookingId, theme, onUploaded }) {
  const [asset, setAsset]     = useState(null);
  const [busy, setBusy]       = useState(false);
  const [error, setError]     = useState('');

  const pick = async () => {
    setError('');
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert('Permission needed', 'Please allow access to your photos to upload the payment screenshot.'); return; }
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], quality: 0.8,
        // iOS: hand over a JPEG instead of HEIC (the server accepts JPG / PNG / WebP / PDF only)
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode?.Compatible,
      });
      if (!r.canceled && r.assets?.[0]) setAsset(r.assets[0]);
    } catch (e) { setError(e?.message || 'Could not open your photos.'); }
  };

  const upload = async () => {
    if (!asset || busy) return;
    setBusy(true); setError('');
    try {
      const mime = EXT_BY_MIME[asset.mimeType] ? asset.mimeType : 'image/jpeg';
      const fd = new FormData();
      fd.append('booking_reference', reference);
      if (bookingId) fd.append('booking_id', String(bookingId));
      fd.append('proof', { uri: asset.uri, name: `proof.${EXT_BY_MIME[mime]}`, type: mime });
      // Do NOT set Content-Type by hand: the multipart boundary must be added by the network layer.
      await api.post('/payments/upload-proof', fd, { headers: { 'Content-Type': 'multipart/form-data' }, transformRequest: d => d, timeout: 60000 });
      onUploaded?.();
    } catch (e) {
      setError(errMsg(e, 'Upload failed. Please try again.'));
    } finally { setBusy(false); }
  };

  return (
    <View style={[s.box, { borderColor: theme.border, backgroundColor: theme.white }]}>
      <Text style={[s.title, { color: theme.primary }]}>📎 Upload payment screenshot</Text>
      <Text style={[s.hint, { color: theme.textLight }]}>
        After paying, upload your screenshot or bank receipt. Use <Text style={{ fontWeight: '800' }}>{reference}</Text> as the payment note.
      </Text>
      {!!error && <Text style={s.err}>{error}</Text>}
      {asset && <Image source={{ uri: asset.uri }} style={s.preview} resizeMode="cover" />}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity style={[s.btn, { borderColor: theme.primary, backgroundColor: theme.white, flex: 1 }]} onPress={pick} disabled={busy}>
          <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 13 }}>{asset ? '📷 Change photo' : '📷 Choose photo'}</Text>
        </TouchableOpacity>
        {asset && (
          <TouchableOpacity style={[s.btn, { backgroundColor: theme.primary, borderColor: theme.primary, flex: 1 }, busy && { opacity: 0.7 }]} onPress={upload} disabled={busy}>
            {busy ? <ActivityIndicator color={theme.secondary} /> : <Text style={{ color: theme.secondary, fontWeight: '800', fontSize: 13 }}>Submit proof</Text>}
          </TouchableOpacity>
        )}
      </View>
      <Text style={s.small}>Accepted: JPG, PNG, WebP · up to 10 MB</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1.5, borderRadius: 14, padding: 14, marginTop: 14 },
  title: { fontSize: 14, fontWeight: '800', marginBottom: 6 },
  hint: { fontSize: 12.5, lineHeight: 18, marginBottom: 10 },
  err: { color: '#b91c1c', backgroundColor: '#fee2e2', padding: 8, borderRadius: 8, fontSize: 12.5, marginBottom: 10 },
  preview: { width: '100%', height: 170, borderRadius: 10, marginBottom: 10 },
  btn: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  small: { fontSize: 11, color: '#9ca3af', marginTop: 8 },
});
