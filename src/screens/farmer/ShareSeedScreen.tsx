import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { fetchSeedById, shareSeed, updateSeed } from '../../services/api/seeds';
import { AppStackParams } from '../../navigation/types';
import { PhotoPicker } from '../../components/common/PhotoPicker';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { ChoiceChips, Field, SectionTitle, TopBar } from '../../components/common/ui';
import { Button } from '../../components/common/Button';
import { GlyphText } from '../../components/art/Glyph';

type How = 'free' | 'exchange' | 'sale';
const UNITS = ['packets', 'grams', 'pieces', 'saplings'] as const;

export const ShareSeedScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const user = useAuthStore(s => s.user);
  const seedId = useRoute<RouteProp<AppStackParams, 'ShareSeed'>>().params?.seedId;
  const editing = !!seedId;
  const seedQ = useQuery({ queryKey: ['seed', seedId], queryFn: () => fetchSeedById(seedId!), enabled: editing });

  const [name, setName] = useState('');
  const [localName, setLocalName] = useState('');
  const [qty, setQty] = useState('');
  const [uom, setUom] = useState<(typeof UNITS)[number]>('packets');
  const [how, setHow] = useState<How>('exchange');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const saved = seedQ.data;
  useEffect(() => {
    if (!saved) return;
    setName(saved.name); setLocalName(saved.localName ?? ''); setQty(saved.quantity != null ? String(saved.quantity) : '');
    if (saved.uom && (UNITS as readonly string[]).includes(saved.uom)) setUom(saved.uom as (typeof UNITS)[number]);
    setHow(saved.exchangeType ?? 'exchange'); setPrice(saved.price != null ? String(saved.price) : '');
    setDescription(saved.description); setPhotos(saved.photos ?? []);
  }, [saved]);

  const ready = name.trim() && (how !== 'sale' || Number(price) > 0);

  const mutation = useMutation({
    mutationFn: () => {
      const input = {
        name, localName, uom, description, exchangeType: how, photos,
        quantity: qty ? Number(qty) : undefined,
        price: how === 'sale' ? Number(price) : undefined,
      };
      return editing ? updateSeed(seedId!, input) : shareSeed(user!.id, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.invalidateQueries({ queryKey: ['seeds'] });
      queryClient.invalidateQueries({ queryKey: ['mySeeds'] });
      queryClient.invalidateQueries({ queryKey: ['seed', seedId] });
      if (editing) {
        Alert.alert('BHUMAATHA', t('eg.ls.seedSaved'), [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
        return;
      }
      Alert.alert(t('shareSeed.successTitle'), t('shareSeed.successBody'), [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={editing ? t('eg.ls.editSeed') : t('shareSeed.title')} onBack={() => navigation.goBack()} />
      {editing && seedQ.isLoading ? (
        <View style={styles.content}><SkeletonBox height={320} borderRadius={Radius.lg} /></View>
      ) : (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!editing && <GlyphText name="sprout" style={styles.subtitle}>{t('shareSeed.subtitle')}</GlyphText>}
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

        <SectionTitle glyph="camera">{t('eg.ls.photos')}</SectionTitle>
        <Text style={styles.hint}>{t('eg.ls.seedPhotosHint')}</Text>
        <PhotoPicker photos={photos} onChange={setPhotos} folder="seeds" max={4} />

        <Button title={editing ? t('eg.ls.saveChanges') : t('shareSeed.submit')} onPress={() => mutation.mutate()} loading={mutation.isPending} disabled={!ready} fullWidth size="lg" style={styles.submit} />
      </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 22 },
  units: { marginTop: 10 },
  hint: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: 10, lineHeight: 19 },
  submit: { marginTop: 26 },
});
