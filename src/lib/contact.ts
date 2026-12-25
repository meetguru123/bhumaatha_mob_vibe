import { Alert, Linking, Platform, Share } from 'react-native';
import i18n from '../i18n';

const t = (k: string, o?: Record<string, unknown>) => i18n.t(k, o) as string;

/** Normalises an Indian phone number to digits with country code, e.g. 919876543210. */
const toIntl = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.replace(/^0+/, '');
};

export const callNumber = (phone: string) => Linking.openURL(`tel:+${toIntl(phone)}`).catch(() => {});

export const openWhatsApp = (phone: string, message: string) =>
  Linking.openURL(`https://wa.me/${toIntl(phone)}?text=${encodeURIComponent(message)}`).catch(() =>
    Alert.alert(t('contact.noWhatsapp')),
  );

/** Lets the user choose call or WhatsApp. */
export const contactPerson = (phone: string | undefined, name: string, message: string) => {
  if (!phone) {
    Alert.alert(t('contact.noPhoneTitle'), t('contact.noPhoneBody', { name }));
    return;
  }
  Alert.alert(t('contact.title', { name }), undefined, [
    { text: t('contact.whatsapp'), onPress: () => openWhatsApp(phone, message) },
    { text: t('contact.call'), onPress: () => callNumber(phone) },
    { text: t('common.cancel'), style: 'cancel' },
  ]);
};

/** Opens directions in the device maps app. */
export const openMaps = (lat: number, lng: number, label: string) => {
  if (!lat && !lng) {
    Alert.alert(t('contact.noLocation'));
    return;
  }
  const q = encodeURIComponent(label);
  const url = Platform.OS === 'ios'
    ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${q}`
    : `geo:${lat},${lng}?q=${lat},${lng}(${q})`;
  Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`));
};

export const shareText = (message: string) => Share.share({ message }).catch(() => {});
