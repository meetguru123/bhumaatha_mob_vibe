import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://ylysmprjzzfswvyclqwo.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseXNtcHJqenpmc3d2eWNscXdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNDE3OTAsImV4cCI6MjA5MzYxNzc5MH0.m5xd-z_ev_29qBmyQ0HetOrRarVYADrok3qD2tIVaac';

function fetchWithTimeout(url: RequestInfo | URL, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  return fetch(url as string, { ...options, signal: controller.signal })
    .finally(() => clearTimeout(timer));
}

// Wraps AsyncStorage with a 3s timeout per operation.
// If AsyncStorage hangs (stale/corrupt state), falls back to null/void
// so the Supabase client proceeds without a session instead of blocking forever.
const timedStorage = {
  getItem: (key: string): Promise<string | null> =>
    Promise.race([
      AsyncStorage.getItem(key),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
    ]),
  setItem: (key: string, value: string): Promise<void> =>
    Promise.race([
      AsyncStorage.setItem(key, value),
      new Promise<void>(resolve => setTimeout(resolve, 3000)),
    ]),
  removeItem: (key: string): Promise<void> =>
    Promise.race([
      AsyncStorage.removeItem(key),
      new Promise<void>(resolve => setTimeout(resolve, 3000)),
    ]),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: timedStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: { fetch: fetchWithTimeout },
});
