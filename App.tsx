import './src/i18n';
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/useAuthStore';
import { navigationRef } from './src/navigation/navigationRef';
import { useNotificationStore } from './src/store/useNotificationStore';
import { startPush } from './src/lib/push';
import { wakeStore } from './src/lib/medusa';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      // Keep unused screens' data for 10 min so going back shows it instantly instead of a spinner.
      gcTime: 10 * 60 * 1000,
    },
  },
});

function App() {
  const initSupabaseAuth = useAuthStore(s => s.initSupabaseAuth);
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);
  const userId = useAuthStore(s => s.user?.id);
  const startAlerts = useNotificationStore(s => s.start);

  // Start waking the store now, so it is ready by the time someone opens the Shop.
  useEffect(() => { wakeStore().catch(() => {}); }, []);

  useEffect(() => {
    const unsubscribe = initSupabaseAuth();
    return unsubscribe;
  }, [initSupabaseAuth]);

  useEffect(() => {
    if (!isLoggedIn) {
      queryClient.clear();
      useNotificationStore.getState().setUnread(0);
    }
  }, [isLoggedIn]);

  // Live alerts (bell count + toast) and phone push for the signed-in member.
  useEffect(() => {
    if (!isLoggedIn || !userId) return;
    const stopAlerts = startAlerts(userId);
    let stopPushSubs: (() => void) | undefined;
    // Wait a moment so the first screen draws before asking for notification permission.
    const timer = setTimeout(() => { startPush(userId).then(u => { stopPushSubs = u; }); }, 2500);
    return () => { clearTimeout(timer); stopAlerts(); stopPushSubs?.(); };
  }, [isLoggedIn, userId, startAlerts]);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <NavigationContainer ref={navigationRef}>
            <RootNavigator />
          </NavigationContainer>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});

export default App;
