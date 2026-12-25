import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { shareSeed } from '../../services/api/seeds';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { ChoiceChips, Field, SectionTitle, TopBar } from '../../components/common/ui';
import { Button } from '../../components/common/Button';

type How = 'free' | 'exchange' | 'sale';
const UNITS = ['packets', 'grams', 'pieces', 'saplings'] as const;

export const ShareSeedScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const user = useAuthStore(s => s.user);

  const [name, setName] = useState('');
  const [localName, setLocalName] = useState('');
  const [qty, setQty] = useState('');
  const [uom, setUom] = useState<(typeof UNITS)[number]>('packets');
  const [how, setHow] = useState<How>('exchange');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');

  const ready = name.trim() && (how !== 'sale' || Number(price) > 0);

  const mutation = useMutation({
    mutationFn: () => shareSeed(user!.id, {
      name, localName, uom, description, exchangeType: how,
      quantity: qty ? Number(qty) : undefined,
      price: how === 'sale' ? Number(price) : undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.invalidateQueries({ queryKey: ['seeds'] });
      queryClient.invalidateQueries({ queryKey: ['mySeeds'] });
      Alert.alert(t('shareSeed.successTitle'), t('shareSeed.successBody'), [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('shareSeed.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.subtitle}>🌱  {t('shareSeed.subtitle')}</Text>
        <Field label={t('shareSeed.name')} required placeholder={t('shareSeed.namePh')} value={name} onChangeText={setName} icon="seed-outline" />
        <Field label={t('shareSeed.local')} placeholder={t('shareSeed.localPh')} value={localName} onChangeText={setLocalName} icon="translate" />
        <Field label={t('shareSeed.qty')} placeholder="20" keyboardType="decimal-pad" value={qty} onChangeText={setQty} icon="counter" />
        <View style={styles.units}>
          <ChoiceChips options={UNITS.map(u => ({ key: u, label: t(`shareSeed.${u}`) }))} value={uom} onChange={setUom} />
        </View>

        <SectionTitle>{t('shareSeed.how')}</SectionTitle>
        <ChoiceChips<How>
          options={[
            { key: 'free', label: t('shareSeed.free'), icon: 'gift-outline' },
            { key: 'exchange', label: t('shareSeed.exchange'), icon: 'swap-horizontal' },
            { key: 'sale', label: t('shareSeed.sale'), icon: 'currency-inr' },
          ]}
          value={how}
          onChange={setHow}
        />
        {how === 'sale' && (
          <Field label={t('shareSeed.price')} required placeholder="50" keyboardType="decimal-pad" value={price} onChangeText={setPrice} icon="currency-inr" />
        )}
        <Field label={t('shareSeed.describe')} placeholder={t('shareSeed.describePh')} value={description} onChangeText={setDescription} multiline />

        <Button title={t('shareSeed.submit')} onPress={() => mutation.mutate()} loading={mutation.isPending} disabled={!ready} fullWidth size="lg" style={styles.submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 22 },
  units: { marginTop: 10 },
  submit: { marginTop: 26 },
});
