// src/navigation/RootNavigator.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import React from 'react';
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

// Fix: removed AuthContext.loading gate — it was blocking RootNavigator from
// rendering SplashScreen at all. SplashScreen handles all startup sequencing.
export default function RootNavigator() {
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
