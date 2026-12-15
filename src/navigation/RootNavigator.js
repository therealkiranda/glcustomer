// src/navigation/RootNavigator.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import React from 'react';
import { View, Text, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import appPackage from '../../package.json';
import { useTheme } from '../context/ThemeContext';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SplashScreen        from '../screens/splash/SplashScreen';
import OnboardingScreen    from '../screens/onboarding/OnboardingScreen';
import TabNavigator        from './TabNavigator';
import BookingNavigator    from './BookingNavigator';
import RoomDetailScreen    from '../screens/rooms/RoomDetailScreen';
import BookingDetailScreen from '../screens/mybookings/BookingDetailScreen';
import BlogPostScreen      from '../screens/blog/BlogPostScreen';
import AmenitiesScreen     from '../screens/amenities/AmenitiesScreen';
import AmenityDetailScreen from '../screens/amenities/AmenityDetailScreen';
import LoginScreen         from '../screens/auth/LoginScreen';
import RegisterScreen      from '../screens/auth/RegisterScreen';

const Stack = createNativeStackNavigator();

function versionParts(value) { return String(value || '0').split('.').map(x => Number.parseInt(x, 10) || 0); }
function isBelowMinimum(current, minimum) {
  const a = versionParts(current), b = versionParts(minimum);
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) < (b[i] || 0)) return true; if ((a[i] || 0) > (b[i] || 0)) return false; }
  return false;
}
function UpdateRequiredScreen({ appConfig }) {
  const packageId = appConfig?.build?.android_package_id;
  const openStore = () => {
    if (!packageId) return;
    const url = `https://play.google.com/store/apps/details?id=${encodeURIComponent(packageId)}`;
    Linking.openURL(url).catch(() => {});
  };
  return <View style={gateStyles.container}><Text style={gateStyles.icon}>↻</Text><Text style={gateStyles.title}>Update required</Text><Text style={gateStyles.message}>Please update this hotel app to continue using hotel services.</Text>{packageId ? <TouchableOpacity style={gateStyles.button} onPress={openStore}><Text style={gateStyles.buttonText}>Update app</Text></TouchableOpacity> : <Text style={gateStyles.help}>Please contact the hotel for the latest app version.</Text>}</View>;
}
const gateStyles = StyleSheet.create({ container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#f8f5f0' }, icon: { fontSize: 42, color: '#1a3c2e', marginBottom: 18 }, title: { fontSize: 25, fontWeight: '800', color: '#1a3c2e', marginBottom: 10 }, message: { fontSize: 14, lineHeight: 22, textAlign: 'center', color: '#647067', marginBottom: 22 }, button: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999, backgroundColor: '#1a3c2e' }, buttonText: { color: '#fff', fontWeight: '800' }, help: { color: '#647067', fontSize: 13 } });

// Fix: removed AuthContext.loading gate — it was blocking RootNavigator from
// rendering SplashScreen at all. SplashScreen handles all startup sequencing.
export default function RootNavigator() {
  const { appConfig, ready } = useTheme();
  if (ready && isBelowMinimum(appPackage.version, appConfig?.minimum_app_version)) return <UpdateRequiredScreen appConfig={appConfig} />;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
      <Stack.Screen name="Splash"        component={SplashScreen} />
      <Stack.Screen name="Onboarding"    component={OnboardingScreen} />
      <Stack.Screen name="Main"          component={TabNavigator} />
      <Stack.Screen name="RoomDetail"    component={RoomDetailScreen} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} />
      <Stack.Screen name="BlogPost"      component={BlogPostScreen} />
      <Stack.Screen name="Amenities"     component={AmenitiesScreen} />
      <Stack.Screen name="AmenityDetail" component={AmenityDetailScreen} />
      <Stack.Screen name="Login"         component={LoginScreen} />
      <Stack.Screen name="Register"      component={RegisterScreen} />
      <Stack.Screen
        name="BookingFlow"
        component={BookingNavigator}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
