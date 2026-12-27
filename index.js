/**
 * @format
 */

import 'react-native-url-polyfill/auto';
import { AppRegistry } from 'react-native';
import { getApps } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';

// Phone push: Android shows alerts itself when the app is closed; this just has to exist.
try {
  if (getApps().length) setBackgroundMessageHandler(getMessaging(), async () => {});
} catch {
  // Built without Firebase: no push.
}
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
