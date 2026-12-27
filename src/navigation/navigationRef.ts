import { createNavigationContainerRef } from '@react-navigation/native';

/** Lets code outside screens (push taps, alerts) navigate. */
export const navigationRef = createNavigationContainerRef<any>();
