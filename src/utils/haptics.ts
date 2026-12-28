import { trigger } from 'react-native-haptic-feedback';

const opts = { enableVibrateFallback: false, ignoreAndroidSystemSettings: false };

/** Small taps that make touches feel physical. They follow the phone's own touch-vibration setting. */
const fire = (type: Parameters<typeof trigger>[0]) => {
  try { trigger(type, opts); } catch { /* no vibrator on this device */ }
};

export const haptic = {
  /** switching tabs, chips, segments */
  select: () => fire('selection'),
  /** ordinary button press: save, add to cart, like */
  tap: () => fire('impactLight'),
  /** something bigger happened: opened a sheet, dropped a pin */
  press: () => fire('impactMedium'),
  /** booking confirmed, order placed, saved */
  success: () => fire('notificationSuccess'),
  /** something failed */
  error: () => fire('notificationError'),
};
