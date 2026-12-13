// src/screens/splash/SplashScreen.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { imgUrl } from '../../services/config';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

// Minimum splash display time so it doesn't flash
const MIN_SPLASH_MS = 2000;
// Max time to wait for API before giving up and proceeding anyway
const API_TIMEOUT_MS = 5000;
// Bump this string whenever you want onboarding to show again for all users
const ONBOARDING_VERSION = 'v2';

export default function SplashScreen({ navigation }) {
  const { theme, hotel, ready } = useTheme();

  const destinationRef = useRef('Main');
  const startTime      = useRef(Date.now());
  const navigated      = useRef(false);

  // Animation values
  const logoScale   = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);
  const nameOpacity = useSharedValue(0);
  const nameY       = useSharedValue(30);
  const tagOpacity  = useSharedValue(0);
  const lineWidth   = useSharedValue(0);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameOpacity.value,
    transform: [{ translateY: nameY.value }],
  }));
  const tagStyle  = useAnimatedStyle(() => ({ opacity: tagOpacity.value }));
  const lineStyle = useAnimatedStyle(() => ({ width: `${lineWidth.value}%` }));

  // Start animations immediately — don't wait for API
  useEffect(() => {
    logoScale.value   = withTiming(1,  { duration: 700, easing: Easing.out(Easing.back(1.4)) });
    logoOpacity.value = withTiming(1,  { duration: 500 });
    nameOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
    nameY.value       = withDelay(400, withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) }));
    lineWidth.value   = withDelay(700, withTiming(60, { duration: 400 }));
    tagOpacity.value  = withDelay(900, withTiming(1, { duration: 400 }));
  }, []);

  const proceeding = useRef(false);
  const proceed = async () => {
    if (navigated.current || proceeding.current) return;
    proceeding.current = true;

    let dest = 'Onboarding';
    try {
      // Show onboarding if never seen OR if the onboarding version changed
      const onboardedVersion = await AsyncStorage.getItem('gl_onboarded');
      dest = onboardedVersion === ONBOARDING_VERSION ? 'Main' : 'Onboarding';
    } catch {
      dest = 'Main'; // AsyncStorage failed — never block the guest on the splash
    }

    // Ensure minimum display time
    const remaining = Math.max(0, MIN_SPLASH_MS - (Date.now() - startTime.current));
    setTimeout(() => {
      if (navigated.current) return;
      navigated.current = true;
      navigation.replace(dest);
    }, remaining);
  };

  // Trigger proceed when ThemeContext is ready OR after API_TIMEOUT_MS max wait
  useEffect(() => {
    // Hard timeout — never get stuck longer than API_TIMEOUT_MS
    const hardTimer = setTimeout(() => {
      proceed();
    }, API_TIMEOUT_MS);

    return () => clearTimeout(hardTimer);
  }, []);

  useEffect(() => {
    if (ready) proceed();
  }, [ready]);

  return (
    <View style={[styles.container, { backgroundColor: theme.primary }]}>
      <AppStatusBar barStyle="light-content" backgroundColor={theme.primary} />

      <Animated.View style={[styles.logoBox, logoStyle]}>
        <View style={[styles.logoOuter, { borderColor: theme.secondary + '60' }]}>
          <View style={[styles.logoInner, { backgroundColor: hotel.logo_path ? '#fff' : theme.secondary, overflow: 'hidden' }]}>
            {hotel.logo_path
              ? <Image source={{ uri: imgUrl(hotel.logo_path) }} style={{ width: '82%', height: '82%' }} resizeMode="contain" />
              : <Text style={[styles.logoText, { color: theme.primary }]}>{(hotel.name || '')[0]?.toUpperCase() || ''}</Text>}
          </View>
        </View>
      </Animated.View>

      <Animated.Text style={[styles.hotelName, { color: '#fff' }, nameStyle]}>
        {hotel.name || ''}
      </Animated.Text>

      <Animated.View style={[styles.line, { backgroundColor: theme.secondary }, lineStyle]} />

      <Animated.Text style={[styles.tagline, { color: 'rgba(255,255,255,0.55)' }, tagStyle]}>
        {hotel.tagline || ''}
      </Animated.Text>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logoBox: { marginBottom: 32 },
  logoOuter: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
  },
  logoInner: {
    width: 86, height: 86, borderRadius: 43,
    alignItems: 'center', justifyContent: 'center',
  },
  logoText: { fontSize: 38, fontWeight: '800' },
  hotelName: {
    fontSize: 26, fontWeight: '700',
    letterSpacing: 4, textTransform: 'uppercase', marginBottom: 0,
  },
  line: { height: 1, marginVertical: 18, alignSelf: 'center' },
  tagline: { fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
});
