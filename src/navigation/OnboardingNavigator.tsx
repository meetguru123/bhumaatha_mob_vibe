import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingStackParams } from './types';
import { SplashScreen } from '../screens/onboarding/SplashScreen';
import { IntroScreen } from '../screens/onboarding/IntroScreen';
import { LoginScreen } from '../screens/onboarding/LoginScreen';
import { SignupScreen } from '../screens/onboarding/SignupScreen';
import { OTPScreen } from '../screens/onboarding/OTPScreen';
import { PreferencesScreen } from '../screens/onboarding/PreferencesScreen';

const Stack = createNativeStackNavigator<OnboardingStackParams>();

export const OnboardingNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="Splash" component={SplashScreen} />
    <Stack.Screen name="Intro" component={IntroScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
    <Stack.Screen name="OTP" component={OTPScreen} />
    <Stack.Screen name="Preferences" component={PreferencesScreen} />
  </Stack.Navigator>
);
