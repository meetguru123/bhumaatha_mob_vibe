import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { ChoiceChips, Field, TopBar } from '../../components/common/ui';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { applySeller, fetchMySeller, updateSeller } from '../../services/shop/api';
import { useAuthStore } from '../../store/useAuthStore';
import { fetchMyFarms } from '../../services/api/farms';

type Props = NativeStackScreenProps<AppStackParams, 'SellerApply'>;

const PRACTICES = ['No chemicals', 'Desi cows', 'Jeevamrutha', 'Mixed cropping', 'Rain-fed', 'Seed saving', 'Agroforestry', 'Mulching'];
const CERT = ['natural', 'organic', 'certified_organic', 'transitional'] as const;

export const SellerApplyScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const edit = !!route.params?.edit;
  const meQ = useQuery({ queryKey: ['seller', 'me'], queryFn: fetchMySeller, enabled: edit });
  const myFarmsQ = useQuery({ queryKey: ['myFarms', user?.id], queryFn: () => fetchMyFarms(user!.id), enabled: !edit && !!user });

  const [f, setF] = useState({
    farm_name: '', tagline: '', description: '', location: '', state: '', pickup_address: '', pickup_pincode: '',
    contact_phone: (user?.phone ?? '').replace(/\D/g, ''), payout_upi: '', payout_account_name: '', payout_account_number: '', payout_ifsc: '',
  });
  const [practices, setPractices] = useState<string[]>(['No chemicals']);
  const [cert, setCert] = useState<(typeof CERT)[number]>('natural');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }));

  // Prefill from the shop being edited, or from a farm the user already registered on BHUMATA.
  useEffect(() => {
    const farm = meQ.data?.farm;
    if (edit && farm) {
      setF({
        farm_name: farm.farm_name ?? '', tagline: farm.tagline ?? '', description: farm.description ?? '', location: farm.location ?? '', state: farm.state ?? '',
        pickup_address: farm.pickup_address ?? '', pickup_pincode: farm.pickup_pincode ?? '', contact_phone: (farm.contact_phone ?? '').replace(/\D/g, ''),
        payout_upi: farm.payout_upi ?? '', payout_account_name: farm.payout_account_name ?? '', payout_account_number: farm.payout_account_number ?? '', payout_ifsc: farm.payout_ifsc ?? '',
      });
      setPractices(farm.practices ?? []);
      if (CERT.includes(farm.certification_status as (typeof CERT)[number])) setCert(farm.certification_status as (typeof CERT)[number]);
    }
  }, [edit, meQ.data]);

  useEffect(() => {
    const registered = myFarmsQ.data?.[0] as { name?: string; address?: string; description?: string } | undefined;
    if (!edit && registered && !f.farm_name) {
      setF(s => ({ ...s, farm_name: registered.name ?? '', pickup_address: registered.address ?? '', description: registered.description ?? '' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myFarmsQ.data]);

  const submit = async () => {
    if (f.farm_name.trim().length < 2 || !/^[1-9][0-9]{5}$/.test(f.pickup_pincode) || f.contact_phone.length < 10) {
      return setError(t('common.required'));
    }
    setBusy(true);
    setError(null);
    const clean = (v: string) => v.trim() || null;
    const payload = {
      farm_name: f.farm_name.trim(), tagline: clean(f.tagline), description: clean(f.description), location: clean(f.location), state: clean(f.state),
      pickup_address: clean(f.pickup_address), pickup_pincode: f.pickup_pincode, contact_phone: f.contact_phone,
      payout_upi: clean(f.payout_upi), payout_account_name: clean(f.payout_account_name), payout_account_number: clean(f.payout_account_number), payout_ifsc: clean(f.payout_ifsc)?.toUpperCase() ?? null,
      practices, certification_status: cert,
      supabase_farm_id: !edit ? (myFarmsQ.data?.[0] as { id?: string } | undefined)?.id ?? null : undefined,
    };
    try {
      if (edit) {
        await updateSeller(payload);
        toast.success(t('shop.seller.saved'));
      } else {
        await applySeller(payload as Parameters<typeof applySeller>[0]);
        toast.success(t('shop.seller.submitted'));
      }
      qc.invalidateQueries({ queryKey: ['seller'] });
      navigation.goBack();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={edit ? t('shop.seller.editShop') : t('shop.seller.apply')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Field label={t('shop.seller.farmName')} value={f.farm_name} onChangeText={set('farm_name')} icon="barn" required />
        <Field label={t('shop.seller.tagline')} placeholder={t('shop.seller.taglinePh')} value={f.tagline} onChangeText={set('tagline')} maxLength={160} />
        <Field label={t('shop.seller.about')} placeholder={t('shop.seller.aboutPh')} value={f.description} onChangeText={set('description')} multiline />
        <Text style={styles.label}>{t('shop.seller.certification')}</Text>
        <ChoiceChips options={CERT.map(c => ({ key: c, label: t(`shop.farmShop.${c}`) }))} value={cert} onChange={setCert} />
        <Text style={styles.label}>{t('shop.seller.practices')}</Text>
        <ChoiceChips multi options={PRACTICES.map(p => ({ key: p, label: p }))} value={practices}
          onChange={p => setPractices(s => (s.includes(p) ? s.filter(x => x !== p) : [...s, p]))} />
        <Field label={t('shop.seller.village')} value={f.location} onChangeText={set('location')} icon="map-marker-outline" />
        <Field label={t('shop.seller.state')} value={f.state} onChangeText={set('state')} icon="map-outline" />
        <Field label={t('shop.seller.pickupAddress')} value={f.pickup_address} onChangeText={set('pickup_address')} icon="truck-outline" />
        <Field label={t('shop.seller.pickupPincode')} value={f.pickup_pincode} onChangeText={v => set('pickup_pincode')(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" icon="numeric" required maxLength={6} />
        <Field label={t('shop.seller.phone')} value={f.contact_phone} onChangeText={v => set('contact_phone')(v.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" icon="phone-outline" required maxLength={10} />

        <Text style={styles.section}>{t('shop.seller.payout')}</Text>
        <Text style={styles.sub}>{t('shop.seller.payoutSub')}</Text>
        <Field label={t('shop.seller.upi')} placeholder="name@okaxis" value={f.payout_upi} onChangeText={set('payout_upi')} autoCapitalize="none" icon="contactless-payment" />
        <Field label={t('shop.seller.accountName')} value={f.payout_account_name} onChangeText={set('payout_account_name')} icon="account-outline" />
        <Field label={t('shop.seller.accountNumber')} value={f.payout_account_number} onChangeText={v => set('payout_account_number')(v.replace(/\D/g, ''))} keyboardType="number-pad" icon="bank-outline" />
        <Field label={t('shop.seller.ifsc')} value={f.payout_ifsc} onChangeText={v => set('payout_ifsc')(v.toUpperCase())} autoCapitalize="characters" icon="bank-check" maxLength={11} />
        {!!error && <Notice tone="error" text={error} style={styles.mt} />}
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={edit ? t('shop.seller.save') : t('shop.seller.submit')} icon="check" onPress={submit} busy={busy} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 14 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 18, marginBottom: 8 },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 28 },
  sub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
});
