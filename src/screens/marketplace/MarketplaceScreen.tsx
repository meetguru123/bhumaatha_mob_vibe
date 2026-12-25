import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing, TAB_BAR_SPACE } from '../../constants/theme';
import { ProductCard } from '../../components/marketplace/ProductCard';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ScreenHeader } from '../../components/nature/ScreenHeader';
import { PressableScale } from '../../components/common/PressableScale';
import { fetchProducts } from '../../services/api/marketplace';
import { fetchMyFarms } from '../../services/api/farms';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'MarketplaceScreen'>;

export const MarketplaceScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const user = useAuthStore(s => s.user);
  const [mode, setMode] = useState<'buy' | 'sell'>(route.params?.mode ?? (user?.roles?.includes('farmer') && !user.roles.includes('consumer') ? 'sell' : 'buy'));
  const [search, setSearch] = useState('');

  useEffect(() => { if (route.params?.mode) setMode(route.params.mode); }, [route.params?.mode]);

  const { data: products, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['products'], queryFn: () => fetchProducts() });
  const myFarmsQ = useQuery({ queryKey: ['myFarms', user?.id], queryFn: () => fetchMyFarms(user!.id), enabled: !!user && mode === 'sell' });
  const farm = myFarmsQ.data?.[0];
  const filtered = (products ?? []).filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const toggle = (
    <View style={styles.toggleWrap}>
      <View style={styles.toggle}>
        {(['buy', 'sell'] as const).map(m => (
          <PressableScale key={m} onPress={() => setMode(m)} style={[styles.toggleBtn, mode === m && styles.toggleActive]} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}>
            <Text style={[styles.toggleText, mode === m && styles.toggleTextActive]}>{t(`marketplace.${m}`)}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );

  const header = (
    <View>
      <ScreenHeader title={t('marketplace.title')} subtitle={t('home.freshProduce')} height={160} />
      {toggle}
    </View>
  );

  if (mode === 'sell') {
    // Step state comes from the user's real farm record.
    const steps = [
      { title: t('marketplace.step1'), sub: t('marketplace.step1Sub'), done: !!farm, icon: 'barn', onPress: farm ? () => appNav.navigate('MyListings') : () => appNav.navigate('RegisterFarm') },
      { title: t('marketplace.step2'), sub: farm?.status === 'pending' ? t('farmerCard.pendingSub') : t('marketplace.step2Sub'), done: farm?.status === 'approved', icon: 'check-decagram', onPress: undefined },
      { title: t('marketplace.step3'), sub: t('marketplace.step3Sub'), done: false, icon: 'basket-outline', soon: true, onPress: undefined },
    ];
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        <ScrollView
          contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
          refreshControl={<RefreshControl refreshing={myFarmsQ.isRefetching} onRefresh={() => myFarmsQ.refetch()} tintColor={Colors.primary} colors={[Colors.primary]} />}>
          {header}
          <View style={styles.pad}>
            <Text style={styles.sellTitle}>{t('marketplace.sellTitle')}</Text>
            <Text style={styles.sellSub}>{t('marketplace.sellSub')}</Text>
            {myFarmsQ.isLoading ? [0, 1, 2].map(i => <SkeletonBox key={i} height={76} borderRadius={Radius.lg} style={styles.skel} />) : steps.map((s, i) => (
              <PressableScale key={s.title} disabled={!s.onPress} onPress={s.onPress} style={[styles.step, s.done && styles.stepDone]} to={0.98}>
                <View style={[styles.stepNum, s.done && styles.stepNumDone]}>
                  {s.done ? <Icon name="check" size={18} color="#fff" /> : <Text style={styles.stepNumText}>{i + 1}</Text>}
                </View>
                <View style={styles.flex}>
                  <View style={styles.stepTitleRow}>
                    <Text style={styles.stepTitle}>{s.title}</Text>
                    {s.soon && <View style={styles.soon}><Text style={styles.soonText}>{t('common.comingSoon')}</Text></View>}
                  </View>
                  <Text style={styles.stepSub}>{s.sub}</Text>
                </View>
                {s.onPress && <Icon name="chevron-right" size={22} color={Colors.textMuted} />}
              </PressableScale>
            ))}
            <PressableScale style={styles.seedCta} onPress={() => appNav.navigate('ShareSeed')}>
              <Text style={styles.seedEmoji}>🌱</Text>
              <Text style={styles.seedText}>{t('marketplace.shareSeedsCta')}</Text>
              <Icon name="arrow-right" size={20} color={Colors.primaryDark} />
            </PressableScale>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <FlatList
        data={filtered}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        keyExtractor={p => p.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            {header}
            <View style={styles.searchBar}>
              <Icon name="magnify" size={20} color={Colors.primary} />
              <TextInput style={styles.searchInput} placeholder={t('marketplace.search')} placeholderTextColor={Colors.textMuted} value={search} onChangeText={setSearch} />
              {!!search && <PressableScale onPress={() => setSearch('')}><Icon name="close-circle" size={18} color={Colors.textMuted} /></PressableScale>}
            </View>
          </View>
        }
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.pad}>
            <ProductCard product={item} onPress={() => navigation.navigate('ProductDetail', { productId: item.id })} />
          </View>
        )}
        ListEmptyComponent={isLoading
          ? <View style={styles.pad}>{[0, 1, 2].map(i => <SkeletonBox key={i} height={120} borderRadius={Radius.lg} style={styles.skel} />)}</View>
          : <View style={styles.empty}><Text style={styles.emptyEmoji}>🥭</Text><Text style={styles.emptyText}>{t('home.noProducts')}</Text></View>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  skel: { marginBottom: 14 },
  toggleWrap: { alignItems: 'center', marginTop: -28, marginBottom: 14 },
  toggle: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.full, padding: 5, ...Shadow.md },
  toggleBtn: { paddingHorizontal: 34, paddingVertical: 11, borderRadius: Radius.full },
  toggleActive: { backgroundColor: Colors.primaryDark },
  toggleText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMuted },
  toggleTextActive: { color: '#fff' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: Spacing.lg, marginBottom: 16, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: 18, height: 52, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0 },
  sellTitle: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.6, marginTop: 8 },
  sellSub: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4, marginBottom: 18, lineHeight: 22 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 12, ...Shadow.sm },
  stepDone: { backgroundColor: '#EEF8F1' },
  stepNum: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepNumDone: { backgroundColor: Colors.success },
  stepNumText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primary },
  stepTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  stepTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  stepSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 3, lineHeight: 19 },
  soon: { backgroundColor: '#FFF1DB', paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full },
  soonText: { fontSize: 10, fontWeight: '800', color: Colors.warning },
  seedCta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.lime },
  seedEmoji: { fontSize: 26 },
  seedText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark },
  empty: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44 },
  emptyText: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 8, textAlign: 'center' },
});
