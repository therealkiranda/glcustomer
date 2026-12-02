// src/components/ui/AppStatusBar.js
// SDK 58 / RN 0.88 removed `backgroundColor` and `translucent` from the core StatusBar.
// This wrapper keeps the old call sites working (props are accepted and ignored) and
// uses expo-status-bar, which is edge-to-edge friendly.
import React from 'react';
import { StatusBar } from 'expo-status-bar';

export default function AppStatusBar({ barStyle = 'light-content' }) {
  return <StatusBar style={barStyle === 'dark-content' ? 'dark' : 'light'} />;
}
