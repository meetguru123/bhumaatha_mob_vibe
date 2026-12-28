import React from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ProductTile } from '../../components/shop/ProductTile';
import { CartButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchFarmShop } from '../../services/shop/api';
import { useCart } from '../../hooks/shop/useCart';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'FarmShop'>;

export const FarmShopScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appNav = useAppNavigation();
  const { count } = useCart();
  const q = useQuery({ queryKey: ['shop', 'farm', route.params.handle], queryFn: () => fetchFarmShop(route.params.handle) });
  const farm = q.data?.farm;

  const header = (
    <View>
      <View style={styles.cover}>
        {farm ? <SmartImage uri={farm.cover_url ?? undefined} style={StyleSheet.absoluteFill} /> : <SkeletonBox width="100%" height={240} borderRadius={0} />}
        <View style={styles.shade} />
        <View style={[styles.bar, { top: insets.top + 8 }]}>
          <PressableScale onPress={() => navigation.goBack()} style={styles.roundBtn} accessibilityLabel={t('common.back')}>
            <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
          </PressableScale>
          <CartButton count={count} onPress={() => appNav.navigate('Cart')} light />
        </View>
        {farm && (
          <View style={styles.coverText}>
            <Text style={styles.name}>{farm.farm_name}</Text>
            <View style={styles.metaRow}>
              <Icon name="map-marker" size={14} color="#E6F2E9" />
              <Text style={styles.meta}>{[farm.location, farm.state].filter(Boolean).join(', ')}</Text>
              {farm.rating && farm.rating.count > 0 && <Text style={styles.meta}>· {t('shop.farmShop.rating', { avg: farm.rating.average, n: farm.rating.count })}</Text>}
            </View>
          </View>
        )}
      </View>

      {farm && (
        <View style={styles.pad}>
          <View style={styles.badges}>
            <View style={styles.badge}><Icon name="leaf" size={14} color={Colors.primary} /><Text style={styles.badgeText}>{t(`shop.farmShop.${farm.certification_status}`, { defaultValue: farm.certification_status })}</Text></View>
            {!!farm.supabase_farm_id && <View style={[styles.badge, styles.badgeGold]}><Icon name="check-decagram" size={14} color={Colors.secondary} /><Text style={[styles.badgeText, { color: Colors.secondary }]}>{t('shop.farmShop.verified')}</Text></View>}
          </View>
          {!!farm.tagline && <Text style={styles.tagline}>{farm.tagline}</Text>}
          {!!farm.description && (
            <>
              <Text style={styles.section}>{t('shop.farmShop.about')}</Text>
              <Text style={styles.body}>{farm.description}</Text>
            </>
          )}
          {!!farm.practices?.length && (
            <>
              <Text style={styles.section}>{t('shop.farmShop.practices')}</Text>
              <View style={styles.badges}>
                {farm.practices.map(p => <View key={p} style={styles.practice}><GlyphText name="sprout" style={styles.practiceText}>{p}</GlyphText></View>)}
              </View>
            </>
          )}
          {!!farm.supabase_farm_id && (
            <PressableScale style={styles.profileLink} onPress={() => (appNav as any).navigate('Tabs', { screen: 'Discover', params: { screen: 'FarmProfile', params: { farmId: farm.supabase_farm_id } } })}>
              <Icon name="barn" size={18} color={Colors.primary} />
              <Text style={styles.profileLinkText}>{t('shop.farmShop.viewFarm')}</Text>
              <Icon name="chevron-right" size={18} color={Colors.primary} />
            </PressableScale>
          )}
          <Text style={styles.section}>{t('shop.farmShop.products')} ({q.data?.products.length ?? 0})</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <FlatList
        data={q.data?.products ?? []}
        numColumns={2}
        keyExtractor={p => p.id}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={header}
        renderItem={({ item, index }) => <ProductTile index={index} product={item} onPress={() => navigation.navigate('ProductDetail', { handle: item.handle })} onAddError={m => toast.error(m)} />}
        ListEmptyComponent={q.isLoading ? null : <Text style={styles.empty}>{q.isError ? (q.error as Error).message : t('shop.farmShop.noProducts')}</Text>}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  pad: { paddingHorizontal: Spacing.lg },
  cover: { height: 240, backgroundColor: Colors.primaryDark, justifyContent: 'flex-end' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,24,16,0.45)' },
  bar: { position: 'absolute', left: Spacing.lg, right: Spacing.lg, flexDirection: 'row', justifyContent: 'space-between' },
  roundBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  coverText: { padding: Spacing.lg },
  name: { fontSize: FontSize.xxl, fontWeight: '900', color: '#fff', letterSpacing: -0.6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap' },
  meta: { fontSize: FontSize.sm, color: '#E6F2E9', fontWeight: '600' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  badgeGold: { backgroundColor: '#F7EBD6' },
  badgeText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  tagline: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain, marginTop: 14, lineHeight: 24 },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 24, marginBottom: 10 },
  body: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 23 },
  practice: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  practiceText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: '700' },
  profileLink: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, padding: 14, borderRadius: Radius.md, backgroundColor: Colors.surface, ...Shadow.sm },
  profileLinkText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
  row: { gap: 12, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  empty: { textAlign: 'center', color: Colors.textMuted, padding: Spacing.xl },
});
