import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import kn from './locales/kn.json';
import te from './locales/te.json';
import hi from './locales/hi.json';
import en2 from './v2/en';
import kn2 from './v2/kn';
import te2 from './v2/te';
import hi2 from './v2/hi';
import enShop from './v2/shop/en';
import knShop from './v2/shop/kn';
import teShop from './v2/shop/te';
import hiShop from './v2/shop/hi';
import enEv from './v2/events/en';
import knEv from './v2/events/kn';
import teEv from './v2/events/te';
import hiEv from './v2/events/hi';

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

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v4',
  resources: {
    en: { translation: merge(merge(en as Dict, en2 as Dict), { shop: enShop as Dict, ev: enEv as Dict }) },
    kn: { translation: merge(merge(kn as Dict, kn2 as Dict), { shop: knShop as Dict, ev: knEv as Dict }) },
    te: { translation: merge(merge(te as Dict, te2 as Dict), { shop: teShop as Dict, ev: teEv as Dict }) },
    hi: { translation: merge(merge(hi as Dict, hi2 as Dict), { shop: hiShop as Dict, ev: hiEv as Dict }) },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
