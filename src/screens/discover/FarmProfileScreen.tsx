import React, { useEffect, useRef, useState } from 'react';
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { DetailHero } from '../../components/common/DetailHero';
import { PressableScale } from '../../components/common/PressableScale';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { VerifiedSheet } from '../../components/common/VerifiedSheet';
import { NatureScene } from '../../components/nature/NatureScene';
import { getCategoryByKey } from '../../constants/categories';
import { fetchFarmById } from '../../services/api/farms';
import { contactPerson, openMaps, shareText } from '../../lib/contact';
import { fetchFarmNatureStars } from '../../services/api/badges';
import { starName } from '../../services/api/natureStars';
import { StarIcon } from '../../components/badges/StarIcon';
import { useActivityStore } from '../../store/useActivityStore';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { fetchStays } from '../../services/api/stays';
import { ReviewsSection } from '../../components/reviews/ReviewsSection';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<DiscoverTabParams, 'FarmProfile'>;

export const DetailSkeleton: React.FC = () => (
  <View style={styles.root}>
    <SkeletonBox height={420} borderRadius={0} />
    <View style={styles.sheet}>
      <SkeletonBox width="70%" height={28} />
      <SkeletonBox width="45%" height={16} style={styles.mt12} />
      <SkeletonBox height={90} borderRadius={Radius.md} style={styles.mt24} />
    </View>
  </View>
);

export const NotFound: React.FC<{ label: string; onBack: () => void }> = ({ label, onBack }) => {
  const { t } = useTranslation();
  return (
    <View style={[styles.root, styles.center]}>
      <Glyph name="leaf" size={58} />
      <Text style={styles.nfTitle}>{label}</Text>
      <Text style={styles.nfSub}>{t('discover.emptyTitle')}</Text>
      <PressableScale style={styles.nfBtn} onPress={onBack}><Text style={styles.nfBtnText}>{t('common.back')}</Text></PressableScale>
    </View>
  );
};

export const FarmProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const { farmId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const { data: farm, isLoading } = useQuery({ queryKey: ['farm', farmId], queryFn: () => fetchFarmById(farmId) });
  const appNav = useAppNavigation();
  // Same list as the Stays screen, so it is usually already cached.
  const staysQ = useQuery({ queryKey: ['stays'], queryFn: fetchStays, enabled: !!farm?.isStay });
  const farmStay = staysQ.data?.find(s => s.farmId === farmId);
  const starsQ = useQuery({ queryKey: ['farmStars', farmId], queryFn: () => fetchFarmNatureStars(farmId) });
  const visitFarm = useActivityStore(s => s.visitFarm);
  // Counts toward the Farm Explorer badge.
  useEffect(() => { if (farm) visitFarm(farm.id); }, [farm, visitFarm]);

  if (isLoading) return <DetailSkeleton />;
  if (!farm) return <NotFound label={t('actions.findFarms')} onBack={() => navigation.goBack()} />;

  // Only facts we actually know about this farm.
  const facts = [
    farm.isCattle && { icon: 'cow', label: t('farmDetail.desiCows') },
    farm.isStay && { icon: 'home-heart', label: t('farmDetail.farmStay') },
    farm.areaAcres && { icon: 'ruler-square', label: t('farmDetail.acres', { n: farm.areaAcres }) },
  ].filter(Boolean) as { icon: string; label: string }[];

  const place = farm.location.split(',')[0];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        <DetailHero
          scrollY={scrollY}
          images={farm.images}
          onBack={() => navigation.goBack()}
          badge={farm.verified ? t('farmDetail.verifiedBadge') : undefined}
          onBadgePress={() => setVerifiedOpen(true)}
          onShare={() => shareText(t('farmDetail.shareMsg', { farm: farm.name, place }))}
          saveItem={{ id: farm.id, kind: 'farm', title: farm.name, subtitle: farm.location, image: farm.images[0] }}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.name}>{farm.name}</Text>
          <View style={styles.ownerRow}>
            <View style={styles.ownerAvatar}><Text style={styles.ownerInitial}>{farm.owner[0]}</Text></View>
            <View style={styles.flex}>
              <Text style={styles.ownerName}>{farm.owner}</Text>
              <Text style={styles.ownerRole}>{t('farmDetail.farmer')}</Text>
            </View>
          </View>
          <PressableScale style={styles.locRow} onPress={() => openMaps(farm.lat, farm.lng, farm.name)} to={0.98}>
            <Icon name="map-marker-radius" size={18} color={Colors.primary} />
            <Text style={styles.loc}>{farm.location}</Text>
            <Icon name="directions" size={18} color={Colors.primary} />
          </PressableScale>

          {facts.length > 0 && (
            <View style={styles.facts}>
              {facts.map(f => (
                <View key={f.label} style={styles.fact}>
                  <Icon name={f.icon} size={18} color={Colors.primary} />
                  <Text style={styles.factText}>{f.label}</Text>
                </View>
              ))}
            </View>
          )}

          {!!farmStay && (
            <PressableScale style={styles.stayCta} onPress={() => appNav.navigate('StayDetail', { stayId: farmStay.id })} to={0.98}>
              <Icon name="home-heart" size={24} color={Colors.primaryDark} />
              <View style={styles.flex}>
                <Text style={styles.stayCtaTitle}>{t('st.stayHere')}</Text>
                <Text style={styles.stayCtaSub} numberOfLines={1}>{farmStay.name} · {t('st.fromNight', { price: `₹${farmStay.priceFrom.toLocaleString('en-IN')}` })}</Text>
              </View>
              <Icon name="chevron-right" size={22} color={Colors.primaryDark} />
            </PressableScale>
          )}

          {(farm.verified || !!starsQ.data?.length) && (
            <>
              <GlyphText name="medal" style={styles.sectionTitle}>{t('badges.recognitions')}</GlyphText>
              <View style={styles.chips}>
                {farm.verified && (
                  <PressableScale style={styles.recog} onPress={() => setVerifiedOpen(true)}>
                    <Glyph name="check" size={19} />
                    <Text style={styles.recogText}>{t('verified.badge')}</Text>
                  </PressableScale>
                )}
                {starsQ.data?.map(s => (
                  <View key={s.id} style={[styles.recog, styles.recogStar]}>
                    <StarIcon star={s} size={16} />
                    <Text style={styles.recogText}>{starName(s, t)}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>{t('farmDetail.practices')}</Text>
          {farm.practices?.length ? (
            <View style={styles.chips}>
              {farm.practices.map(m => {
                const cat = getCategoryByKey(m);
                return cat ? (
                  <View key={m} style={[styles.chip, { backgroundColor: `${cat.color}14`, borderColor: `${cat.color}33` }]}>
                    <Icon name={cat.icon} size={15} color={cat.color} />
                    <Text style={[styles.chipText, { color: cat.color }]}>{t(cat.labelKey)}</Text>
                  </View>
                ) : null;
              })}
            </View>
          ) : <Text style={styles.muted}>{t('farmDetail.noPractices')}</Text>}

          <Text style={styles.sectionTitle}>{t('farmDetail.about')}</Text>
          <Text style={styles.description}>{farm.description || t('farmDetail.noStory')}</Text>

          <PressableScale style={styles.visitCard} onPress={() => openMaps(farm.lat, farm.lng, farm.name)} to={0.98}>
            <NatureScene height={140} density="light" fadeTo={Colors.primaryLight}>
              <View style={styles.visitText}>
                <Text style={styles.visitTitle}>{t('farmDetail.visitTitle')}</Text>
                <Text style={styles.visitSub}>{t('farmDetail.visitSub')}</Text>
              </View>
            </NatureScene>
          </PressableScale>

          <ReviewsSection type="farm" id={farmId} />
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={farm.name} onBack={() => navigation.goBack()} />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <PressableScale style={styles.iconBtn} onPress={() => openMaps(farm.lat, farm.lng, farm.name)} accessibilityLabel={t('farmDetail.directions')}>
          <Icon name="directions" size={24} color={Colors.primaryDark} />
        </PressableScale>
        <PressableScale
          style={styles.primaryBtn}
          onPress={() => contactPerson(farm.phone, farm.owner, t('farmDetail.contactMsg', { name: farm.owner, farm: farm.name }))}>
          <Icon name="whatsapp" size={22} color={Colors.primaryDark} />
          <Text style={styles.primaryText}>{t('farmDetail.contact')}</Text>
        </PressableScale>
      </View>
      <VerifiedSheet visible={verifiedOpen} onClose={() => setVerifiedOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  stayCta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.primaryLight },
  stayCtaTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
  stayCtaSub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  root: { flex: 1, backgroundColor: Colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  flex: { flex: 1 },
  scroll: { paddingBottom: 130 },
  mt12: { marginTop: 12 },
  mt24: { marginTop: 24 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  name: { fontSize: FontSize.xxxl - 4, fontWeight: '900', color: Colors.textMain, letterSpacing: -1, lineHeight: 36 },
  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  ownerAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  ownerInitial: { color: '#fff', fontWeight: '900', fontSize: FontSize.lg },
  ownerName: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  ownerRole: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, ...Shadow.sm },
  loc: { fontSize: FontSize.sm, color: Colors.textSecondary, flex: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  factText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 28, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recog: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  recogStar: { backgroundColor: '#FFF6DE' },
  recogEmoji: { fontSize: 16 },
  recogText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1 },
  chipText: { fontSize: FontSize.sm, fontWeight: '700' },
  muted: { fontSize: FontSize.sm, color: Colors.textMuted },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  visitCard: { marginTop: 28, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.sm },
  visitText: { padding: 16 },
  visitTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  visitSub: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.8, marginTop: 2, maxWidth: 260 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: Spacing.lg, paddingTop: 14, backgroundColor: 'rgba(243,248,240,0.97)', borderTopWidth: 1, borderTopColor: Colors.border },
  iconBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { flex: 1, height: 56, borderRadius: 28, backgroundColor: Colors.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
  nfEmoji: { fontSize: 48 },
  nfTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 10 },
  nfSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
  nfBtn: { marginTop: 18, backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: Radius.full },
  nfBtnText: { color: '#fff', fontWeight: '800' },
});
