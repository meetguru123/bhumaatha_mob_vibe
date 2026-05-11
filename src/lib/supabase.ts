import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://ylysmprjzzfswvyclqwo.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseXNtcHJqenpmc3d2eWNscXdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNDE3OTAsImV4cCI6MjA5MzYxNzc5MH0.m5xd-z_ev_29qBmyQ0HetOrRarVYADrok3qD2tIVaac';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
