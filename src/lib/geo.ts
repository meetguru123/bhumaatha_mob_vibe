import { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export interface Coords { lat: number; lng: number }

/** Great-circle distance in km. */
export const distanceKm = (a: Coords, b: Coords): number => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const formatKm = (km: number) => (km < 10 ? km.toFixed(1) : Math.round(km).toString());

let cached: Coords | null = null;
let asked = false;

async function requestPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION, {
    title: 'Find farms near you',
    message: 'BHUMAATHA uses your approximate location to show natural farms and forests close to you.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

/** Approximate user location (coarse). Asks once per app session; null if denied/unavailable. */
export const useUserLocation = () => {
  const [coords, setCoords] = useState<Coords | null>(cached);
  useEffect(() => {
    if (cached || asked) return;
    asked = true;
    requestPermission().then(ok => {
      if (!ok) return;
      Geolocation.getCurrentPosition(
        pos => {
          cached = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCoords(cached);
        },
        () => {},
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
      );
    }).catch(() => {});
  }, []);
  return coords;
};

/** Beyond this, distances are meaningless (e.g. a user abroad) — we fall back to the normal order. */
export const NEARBY_KM = 1500;
/** Close enough to call it "near you". */
export const NEAR_YOU_KM = 300;

/** Sorts items nearest-first and attaches a distance — only when something is genuinely nearby. */
export function sortByDistance<T extends { lat: number; lng: number }>(items: T[], from: Coords | null): (T & { km?: number })[] {
  if (!from) return items;
  const withKm = items.map(i => ({ ...i, km: i.lat || i.lng ? distanceKm(from, { lat: i.lat, lng: i.lng }) : undefined }));
  const nearest = Math.min(...withKm.map(i => i.km ?? Infinity));
  if (!(nearest <= NEARBY_KM)) return items;
  return withKm.sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
}
