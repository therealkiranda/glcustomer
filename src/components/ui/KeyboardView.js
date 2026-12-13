// Keeps the focused input above the on-screen keyboard on BOTH Android and iOS.
// (Expo SDK 58 / Android is edge-to-edge, so the system no longer resizes the window for the keyboard.)
import React from 'react';
import { KeyboardAvoidingView } from 'react-native';

export default function KeyboardView({ children, style, offset = 0 }) {
  return (
    <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding" keyboardVerticalOffset={offset}>
      {children}
    </KeyboardAvoidingView>
  );
}
