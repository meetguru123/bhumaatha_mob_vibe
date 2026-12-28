import { Platform } from 'react-native';

/**
 * BHUMAATHA app server (the Next.js admin app's /api/app routes — farm-stay payments).
 * Dev: runs on this computer; the Android emulator reaches it at 10.0.2.2.
 * Production: set PROD_URL to the deployed admin app (e.g. Vercel) before a release build.
 */
const DEV_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
const PROD_URL = 'https://bhumaatha-admin.vercel.app';

export const APP_API_URL = __DEV__ ? DEV_URL : PROD_URL;
