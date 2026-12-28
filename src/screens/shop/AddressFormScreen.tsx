import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { useCart } from '../../hooks/shop/useCart';
import { checkPincode, deleteAddress, fetchAddresses, saveAddress, updateCart } from '../../services/shop/api';
import { Address } from '../../services/shop/types';
import { useAuthStore } from '../../store/useAuthStore';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'AddressForm'>;

const toCartAddress = (a: Address): Address => ({
  first_name: a.first_name, last_name: a.last_name ?? '', address_1: a.address_1, address_2: a.address_2 ?? '',
  city: a.city, province: a.province ?? '', postal_code: a.postal_code, country_code: 'in', phone: a.phone ?? '',
});

export const AddressFormScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const { cart, put } = useCart();
  const editing = route.params?.address;
  const useForCart = route.params?.useForCart;

  const addressesQ = useQuery({ queryKey: ['shop', 'addresses'], queryFn: fetchAddresses, enabled: !editing });
  const [showForm, setShowForm] = useState(!!editing);
  const [name, setName] = useState(editing ? `${editing.first_name} ${editing.last_name ?? ''}`.trim() : user?.name ?? '');
  const [phone, setPhone] = useState((editing?.phone ?? user?.phone ?? '').replace(/^\+91/, '').replace(/\D/g, ''));
  const [pin, setPin] = useState(editing?.postal_code ?? '');
  const [line1, setLine1] = useState(editing?.address_1 ?? '');
  const [line2, setLine2] = useState(editing?.address_2 ?? '');
  const [city, setCity] = useState(editing?.city ?? '');
  const [state, setState] = useState(editing?.province ?? '');
  const [pinBusy, setPinBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPin = async (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 6);
    setPin(digits);
    if (digits.length === 6) {
      setPinBusy(true);
      try {
        const info = await checkPincode(digits);
        if (info.city && !city) setCity(info.city);
        if (info.state && !state) setState(info.state);
        if (!info.valid) setError(info.message);
        else setError(null);
      } catch { /* lookup is a convenience only */ } finally { setPinBusy(false); }
    }
  };

  const chooseAddress = async (a: Address) => {
    if (useForCart && cart) {
      setSaving(true);
      try { put(await updateCart(cart.id, { shipping_address: toCartAddress(a), billing_address: toCartAddress(a) })); } catch (e) { setError((e as Error).message); setSaving(false); return; }
    }
    navigation.goBack();
  };

  const save = async () => {
    const [first, ...rest] = name.trim().split(/\s+/);
    if (!first || !line1.trim() || !city.trim()) return setError(t('common.required'));
    if (!/^[6-9][0-9]{9}$/.test(phone)) return setError(t('shop.address.invalidPhone'));
    if (!/^[1-9][0-9]{5}$/.test(pin)) return setError(t('shop.address.invalidPin'));
    setError(null);
    setSaving(true);
    const address: Address = {
      id: editing?.id, first_name: first, last_name: rest.join(' ') || '', address_1: line1.trim(), address_2: line2.trim() || null,
      city: city.trim(), province: state.trim() || null, postal_code: pin, country_code: 'in', phone: `+91${phone}`,
      is_default_shipping: !addressesQ.data?.length || editing?.is_default_shipping,
    };
    try {
      await saveAddress(address);
      if (useForCart && cart) put(await updateCart(cart.id, { shipping_address: toCartAddress(address), billing_address: toCartAddress(address) }));
      qc.invalidateQueries({ queryKey: ['shop', 'addresses'] });
      navigation.goBack();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try { await deleteAddress(id); qc.invalidateQueries({ queryKey: ['shop', 'addresses'] }); } catch (e) { setError((e as Error).message); }
  };

  const saved = addressesQ.data ?? [];

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <TopBar title={editing ? t('shop.address.editTitle') : t('shop.address.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        {!editing && saved.length > 0 && !showForm && (
          <>
            <Text style={styles.section}>{t('shop.address.saved')}</Text>
            {saved.map(a => (
              <View key={a.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.name}>{a.first_name} {a.last_name}</Text>
                  {a.is_default_shipping && <Text style={styles.default}>{t('shop.address.default')}</Text>}
                </View>
                <Text style={styles.text}>{[a.address_1, a.address_2, a.city, a.province, a.postal_code].filter(Boolean).join(', ')}</Text>
                {!!a.phone && <GlyphText name="phone" style={styles.text}>{a.phone}</GlyphText>}
                <View style={styles.actions}>
                  <PrimaryButton label={t('shop.address.deliverHere')} onPress={() => chooseAddress(a)} busy={saving} style={styles.flex} />
                  <PressableScale onPress={() => remove(a.id!)} style={styles.iconBtn} accessibilityLabel={t('shop.address.delete')}>
                    <Icon name="trash-can-outline" size={20} color={Colors.error} />
                  </PressableScale>
                </View>
              </View>
            ))}
            <PressableScale style={styles.addNew} onPress={() => setShowForm(true)}>
              <Icon name="plus" size={20} color={Colors.primary} />
              <Text style={styles.addNewText}>{t('shop.checkout.addAddress')}</Text>
            </PressableScale>
          </>
        )}

        {(showForm || editing || (!addressesQ.isLoading && saved.length === 0)) && (
          <View>
            <Field label={t('shop.address.name')} value={name} onChangeText={setName} icon="account-outline" required autoCapitalize="words" />
            <Field label={t('shop.address.phone')} value={phone} onChangeText={v => setPhone(v.replace(/\D/g, '').slice(0, 10))} icon="phone-outline" keyboardType="phone-pad" required maxLength={10} />
            <Field label={t('shop.address.pincode')} value={pin} onChangeText={onPin} icon="map-marker-outline" keyboardType="number-pad" required maxLength={6}
              hint={pinBusy ? t('shop.address.detecting') : undefined} />
            <Field label={t('shop.address.line1')} value={line1} onChangeText={setLine1} icon="home-outline" required />
            <Field label={t('shop.address.line2')} value={line2} onChangeText={setLine2} icon="sign-direction" />
            <Field label={t('shop.address.city')} value={city} onChangeText={setCity} icon="city-variant-outline" required />
            <Field label={t('shop.address.state')} value={state} onChangeText={setState} icon="map-outline" />
          </View>
        )}
        {addressesQ.isLoading && !editing && <ActivityIndicator color={Colors.primary} style={styles.mt} />}
        {!!error && <Notice tone="error" text={error} style={styles.mt} />}
      </ScrollView>
      {(showForm || editing || (!addressesQ.isLoading && saved.length === 0)) && (
        <BottomBar bottomInset={insets.bottom}>
          <PrimaryButton label={t('shop.address.save')} icon="check" onPress={save} busy={saving} style={styles.flex} />
        </BottomBar>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 14 },
  section: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 8, marginBottom: 10 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 16, marginBottom: 12, ...Shadow.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  default: { fontSize: 11, fontWeight: '800', color: Colors.primary, backgroundColor: Colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, overflow: 'hidden' },
  text: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4, lineHeight: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  iconBtn: { width: 54, height: 54, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  addNew: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary },
  addNewText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
});
