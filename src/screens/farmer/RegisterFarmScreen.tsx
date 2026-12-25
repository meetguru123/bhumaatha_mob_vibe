import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, PermissionsAndroid, Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { CATEGORIES } from '../../constants/categories';
import { CategoryKey } from '../../types';
import { useAuthStore } from '../../store/useAuthStore';
import { registerFarm } from '../../services/api/farms';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Card, CheckRow, ChoiceChips, Field, SectionTitle, TopBar } from '../../components/common/ui';
import { Button } from '../../components/common/Button';
import { PressableScale } from '../../components/common/PressableScale';

const PRACTICE_KEYS: CategoryKey[] = ['PALEKAR_NF', 'PERMACULTURE', 'FOREST_FARMING', 'REGENERATIVE', 'SEED_SAVING', 'DESI_COW_REARING'];
const PLEDGES = ['rule1', 'rule2', 'rule3', 'rule4'] as const;

export const RegisterFarmScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const user = useAuthStore(s => s.user);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [isCattle, setCattle] = useState(false);
  const [isStay, setStay] = useState(false);
  const [practices, setPractices] = useState<CategoryKey[]>([]);
  const [description, setDescription] = useState('');
  const [pledged, setPledged] = useState<string[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const phoneOk = phone.replace(/\D/g, '').length >= 10;
  const ready = name.trim() && address.trim() && phoneOk && pledged.length === PLEDGES.length;

  const mutation = useMutation({
    mutationFn: () => registerFarm(user!.id, {
      name, address, phone, isCattle, isStay, description, practices,
      areaAcres: area ? Number(area) : undefined,
      lat: coords?.lat, lng: coords?.lng,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.invalidateQueries({ queryKey: ['myFarms'] });
      Alert.alert(t('registerFarm.successTitle'), t('registerFarm.successBody', { phone }), [
        { text: t('common.ok'), onPress: () => navigation.replace('MyListings') },
      ]);
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const useMyLocation = async () => {
    if (Platform.OS === 'android') {
      const ok = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION);
      if (ok !== PermissionsAndroid.RESULTS.GRANTED) return;
    }
    Geolocation.getCurrentPosition(
      p => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => Alert.alert(t('contact.noLocation')),
      { enableHighAccuracy: false, timeout: 15000 },
    );
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('registerFarm.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.subtitle}>{t('registerFarm.subtitle')}</Text>

        <Field label={t('registerFarm.name')} required placeholder={t('registerFarm.namePh')} value={name} onChangeText={setName} icon="barn" />
        <Field label={t('registerFarm.address')} required placeholder={t('registerFarm.addressPh')} value={address} onChangeText={setAddress} icon="map-marker-outline" />
        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label={t('registerFarm.area')} placeholder="5" keyboardType="decimal-pad" value={area} onChangeText={setArea} icon="ruler-square" />
          </View>
          <View style={styles.flex2}>
            <Field label={t('registerFarm.phone')} required placeholder="98765 43210" keyboardType="phone-pad" maxLength={13} value={phone} onChangeText={setPhone} icon="phone-outline" />
          </View>
        </View>

        <PressableScale onPress={useMyLocation} style={[styles.locBtn, coords && styles.locBtnOn]}>
          <Icon name={coords ? 'check-circle' : 'crosshairs-gps'} size={20} color={coords ? Colors.success : Colors.primary} />
          <Text style={styles.locText}>{coords ? t('registerFarm.locationSet') : t('registerFarm.useLocation')}</Text>
        </PressableScale>

        <SectionTitle>{t('registerFarm.practices')}</SectionTitle>
        <ChoiceChips
          multi
          options={PRACTICE_KEYS.map(k => {
            const c = CATEGORIES.find(x => x.key === k)!;
            return { key: k, label: t(c.labelKey), icon: c.icon };
          })}
          value={practices}
          onChange={k => setPractices(p => toggle(p, k))}
        />
        <View style={styles.toggles}>
          <CheckRow label={`🐄  ${t('registerFarm.cattle')}`} checked={isCattle} onToggle={() => setCattle(v => !v)} />
          <CheckRow label={`🏡  ${t('registerFarm.stay')}`} checked={isStay} onToggle={() => setStay(v => !v)} />
        </View>

        <Field label={t('registerFarm.describe')} placeholder={t('registerFarm.describePh')} value={description} onChangeText={setDescription} multiline />

        <Card style={styles.pledge}>
          <Text style={styles.pledgeTitle}>🤝  {t('registerFarm.pledgeTitle')}</Text>
          <Text style={styles.pledgeHint}>{t('registerFarm.pledgeHint')}</Text>
          {PLEDGES.map(p => (
            <CheckRow key={p} label={t(`verified.${p}`)} checked={pledged.includes(p)} onToggle={() => setPledged(list => toggle(list, p))} />
          ))}
        </Card>

        <Text style={styles.note}>📷  {t('registerFarm.photosNote')}</Text>
        <Button title={t('registerFarm.submit')} onPress={() => mutation.mutate()} loading={mutation.isPending} disabled={!ready} fullWidth size="lg" style={styles.submit} />
        {!ready && <Text style={styles.required}>{t('common.required')}</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 22 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  flex2: { flex: 1.6 },
  locBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 14, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  locBtnOn: { backgroundColor: '#E6F7EC' },
  locText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.primaryDark, flex: 1 },
  toggles: { marginTop: 10 },
  pledge: { marginTop: 26, backgroundColor: '#F7FBEF', borderWidth: 1, borderColor: '#DDEBC4' },
  pledgeTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  pledgeHint: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: 6, lineHeight: 19 },
  note: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 18 },
  submit: { marginTop: 16 },
  required: { textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 8 },
});
