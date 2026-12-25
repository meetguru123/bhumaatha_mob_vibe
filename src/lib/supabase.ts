import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { createMMKV } from 'react-native-mmkv';

const SUPABASE_URL = 'https://ylysmprjzzfswvyclqwo.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseXNtcHJqenpmc3d2eWNscXdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNDE3OTAsImV4cCI6MjA5MzYxNzc5MH0.m5xd-z_ev_29qBmyQ0HetOrRarVYADrok3qD2tIVaac';

// MMKV is synchronous — no hanging, no corruption, ~30x faster than AsyncStorage.
const mmkv = createMMKV({ id: 'supabase-auth' });

const mmkvStorage = {
  getItem: (key: string): string | null => mmkv.getString(key) ?? null,
  setItem: (key: string, value: string): void => mmkv.set(key, value),
  removeItem: (key: string): void => { mmkv.remove(key); },
};

function fetchWithTimeout(url: RequestInfo | URL, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  return fetch(url as string, { ...options, signal: controller.signal })
    .finally(() => clearTimeout(timer));
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: mmkvStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: { fetch: fetchWithTimeout },
});
