import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { useAppStore } from '../store/useAppStore';
import { OnboardingNavigator } from './OnboardingNavigator';
import { MainNavigator } from './MainNavigator';
import { Colors } from '../constants/theme';

export const RootNavigator = () => {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);
  const isAuthReady = useAuthStore(s => s.isAuthReady);
  const isCompleted = usePreferencesStore(s => s.isCompleted);
  const isHydrated = useAppStore(s => s.isHydrated);

  // Wait for Zustand hydration AND Supabase to confirm session state
  if (!isHydrated || !isAuthReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (!isLoggedIn || !isCompleted) {
    return <OnboardingNavigator />;
  }

  return <MainNavigator />;
};
