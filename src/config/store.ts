import { Platform } from 'react-native';

/**
 * BHUMATA store backend (Medusa).
 * Dev: the backend runs on this computer — the Android emulator reaches it at 10.0.2.2.
 * Production: set PROD_URL to the deployed backend (e.g. Railway) before a release build.
 */
const DEV_URL = Platform.OS === 'android' ? 'http://10.0.2.2:9000' : 'http://localhost:9000';
const PROD_URL = 'https://bhumaatha-store-production.up.railway.app';

export const STORE_API_URL = __DEV__ ? DEV_URL : PROD_URL;

// Publishable key: safe to ship in the app (it only scopes requests to the store's sales channel).
export const STORE_PUBLISHABLE_KEY = 'pk_1e4e6dcc87e4fb7762c8faf30c8a0f706d072b1f5c08676a0c28b7165eec2544';

// Mirrors the "Standard delivery" shipping option seeded on the backend (₹49, free at ₹799+).
export const FREE_DELIVERY_ABOVE = 799;
export const STANDARD_DELIVERY_FEE = 49;

export const RAZORPAY_PROVIDER_ID = 'pp_razorpay_razorpay';
export const TEST_PAYMENT_PROVIDER_ID = 'pp_system_default';

// Where farmer product photos are uploaded (public Supabase bucket).
export const MEDIA_BUCKET = 'bhumaatha-media';
