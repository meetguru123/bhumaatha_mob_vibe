import type { TFunction } from 'i18next';

/** "2 adults · 1 child" — skips a zero count so a kids-only booking reads naturally. */
export const peopleLabel = (t: TFunction, adults: number, kids: number) =>
  [
    adults > 0 ? t('ev.adultCount', { count: adults }) : null,
    kids > 0 ? t('ev.kidCount', { count: kids }) : null,
  ].filter(Boolean).join(' · ');
