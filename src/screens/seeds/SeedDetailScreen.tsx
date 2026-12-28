import React, { useRef } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { fetchSeedById } from '../../services/api/seeds';
import { DetailHero } from '../../components/common/DetailHero';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { PressableScale } from '../../components/common/PressableScale';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { contactPerson, shareText } from '../../lib/contact';
import { ReviewsSection } from '../../components/reviews/ReviewsSection';

type Props = NativeStackScreenProps<DiscoverTabParams, 'SeedDetail'>;

const SEED_FALLBACK = 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=800';

export const SeedDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { seedId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { data: seed, isLoading } = useQuery({ queryKey: ['seed', seedId], queryFn: () => fetchSeedById(seedId) });

  const scrollY = useRef(new Animated.Value(0)).current;

  if (isLoading) return <DetailSkeleton />;
  if (!seed) return <NotFound label={t('actions.seeds')} onBack={() => navigation.goBack()} />;

  const how = seed.exchangeType === 'sale' ? t('seedDetail.sale', { price: seed.price ?? 0 }) : t(`seedDetail.${seed.exchangeType ?? 'exchange'}`);
  const grower = seed.grower || t('seedDetail.noGrower');
  const rows = [
    { label: t('seedDetail.type'), value: how, icon: seed.exchangeType === 'free' ? 'gift-outline' : seed.exchangeType === 'sale' ? 'currency-inr' : 'swap-horizontal' },
    seed.quantity != null ? { label: t('seedDetail.quantity'), value: `${seed.quantity} ${seed.uom ?? ''}`.trim(), icon: 'counter' } : null,
    seed.cropType ? { label: t('seedDetail.crop'), value: seed.cropType, icon: 'sprout-outline' } : null,
    seed.origin && seed.origin !== seed.cropType ? { label: t('seedDetail.botanical'), value: seed.origin, icon: 'flask-outline' } : null,
    { label: t('seedDetail.grower'), value: grower, icon: 'account-heart-outline' },
  ].filter(Boolean) as { label: string; value: string; icon: string }[];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <DetailHero
          scrollY={scrollY}
          images={seed.image ? [seed.image] : []}
          fallback={SEED_FALLBACK}
          height={340}
          onBack={() => navigation.goBack()}
          badge={how}
          badgeGlyph="sprout"
          onShare={() => shareText(`${seed.name}${seed.localName ? ` (${seed.localName})` : ''} — ${how} · BHUMAATHA`)}
          saveItem={{ id: seed.id, kind: 'seed', title: seed.name, subtitle: seed.localName, image: seed.image }}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.name}>{seed.name}</Text>
          {!!seed.localName && <Text style={styles.local}>{seed.localName}</Text>}

          <View style={styles.rows}>
            {rows.map(r => (
              <View key={r.label} style={styles.row}>
                <View style={styles.rowIcon}><Icon name={r.icon} size={18} color={Colors.primary} /></View>
                <Text style={styles.rowLabel}>{r.label}</Text>
                <Text style={styles.rowValue} numberOfLines={1}>{r.value}</Text>
              </View>
            ))}
          </View>

          {!!seed.description && (
            <>
              <Text style={styles.sectionTitle}>{t('seedDetail.about')}</Text>
              <Text style={styles.description}>{seed.description}</Text>
            </>
          )}

          <ReviewsSection type="seed" id={seedId} />
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={seed.name} heroHeight={340} onBack={() => navigation.goBack()} />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <PressableScale
          style={styles.primaryBtn}
          onPress={() => contactPerson(seed.growerPhone, grower, t('seedDetail.askMsg', { name: grower, seed: seed.name }))}>
          <Icon name="whatsapp" size={22} color={Colors.primaryDark} />
          <Text style={styles.primaryText}>{t('seedDetail.ask')}</Text>
        </PressableScale>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 130 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  name: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.8 },
  local: { fontSize: FontSize.md, color: Colors.secondary, fontStyle: 'italic', marginTop: 4 },
  rows: { marginTop: 18, borderRadius: Radius.lg, backgroundColor: Colors.surface, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: FontSize.sm, color: Colors.textMuted, flex: 1 },
  rowValue: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, maxWidth: '55%' },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 26, marginBottom: 10 },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.lg, paddingTop: 14, backgroundColor: 'rgba(243,248,240,0.97)', borderTopWidth: 1, borderTopColor: Colors.border },
  primaryBtn: { height: 56, borderRadius: 28, backgroundColor: Colors.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
});
