import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { useAppStore } from '../store/useAppStore';
import { Colors } from '../constants/theme';

export const RootNavigator = () => {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);
  const isCompleted = usePreferencesStore(s => s.isCompleted);
  const isHydrated = useAppStore(s => s.isHydrated);

  // Fallback: if AsyncStorage is corrupt/slow, unblock after 3s
  const [timedOut, setTimedOut] = React.useState(false);
  React.useEffect(() => {
    if (isHydrated) return;
    const t = setTimeout(() => setTimedOut(true), 3000);
    return () => clearTimeout(t);
  }, [isHydrated]);

  if (!isHydrated && !timedOut) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  // Required on demand: a signed-in user never loads the onboarding screens, and vice versa.
  if (!isLoggedIn || !isCompleted) {
    const { OnboardingNavigator } = require('./OnboardingNavigator');
    return <OnboardingNavigator />;
  }

  const { MainNavigator } = require('./MainNavigator');
  return <MainNavigator />;
};
