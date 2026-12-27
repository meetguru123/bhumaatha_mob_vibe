import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

type Dict = { [k: string]: string | Dict };

/** Deep-merges the redesign strings (v2) over the original locale files. */
const merge = (base: Dict, extra: Dict): Dict => {
  const out: Dict = { ...base };
  Object.keys(extra).forEach(k => {
    const b = out[k];
    const e = extra[k];
    out[k] = typeof b === 'object' && typeof e === 'object' ? merge(b, e) : e;
  });
  return out;
};

/**
 * Builds one language's strings. Each language is required only when first used, so
 * start-up parses and merges English (the fallback) plus the user's own language, not all four.
 */
const build = (lng: string): Dict => {
  const parts: Record<string, () => Dict[]> = {
    en: () => [require('./locales/en.json'), require('./v2/en').default, require('./v2/shop/en').default, require('./v2/events/en').default, require('./v2/stays/en').default, require('./v2/worlds/en').default, require('./v2/alerts/en').default, require('./v2/coupons/en').default, require('./v2/engage/en').default],
    kn: () => [require('./locales/kn.json'), require('./v2/kn').default, require('./v2/shop/kn').default, require('./v2/events/kn').default, require('./v2/stays/kn').default, require('./v2/worlds/kn').default, require('./v2/alerts/kn').default, require('./v2/coupons/kn').default, require('./v2/engage/kn').default],
    te: () => [require('./locales/te.json'), require('./v2/te').default, require('./v2/shop/te').default, require('./v2/events/te').default, require('./v2/stays/te').default, require('./v2/worlds/te').default, require('./v2/alerts/te').default, require('./v2/coupons/te').default, require('./v2/engage/te').default],
    hi: () => [require('./locales/hi.json'), require('./v2/hi').default, require('./v2/shop/hi').default, require('./v2/events/hi').default, require('./v2/stays/hi').default, require('./v2/worlds/hi').default, require('./v2/alerts/hi').default, require('./v2/coupons/hi').default, require('./v2/engage/hi').default],
  };
  const [base, v2, shop, ev, st, wd, nt, cp, eg] = (parts[lng] ?? parts.en)();
  return merge(merge(base, v2), { shop, ev, st, wd, nt, cp, eg });
};

/** Loads a language's strings if they are not loaded yet. */
export const ensureLanguage = (lng?: string) => {
  if (lng && ['en', 'kn', 'te', 'hi'].includes(lng) && !i18n.hasResourceBundle(lng, 'translation')) {
    i18n.addResourceBundle(lng, 'translation', build(lng));
  }
};

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  resources: { en: { translation: build('en') } },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

// Every language switch goes through here, so the strings are always loaded first.
const changeLanguage = i18n.changeLanguage.bind(i18n);
i18n.changeLanguage = ((lng?: string, cb?: Parameters<typeof changeLanguage>[1]) => {
  ensureLanguage(lng);
  return changeLanguage(lng, cb);
}) as typeof i18n.changeLanguage;

export default i18n;
