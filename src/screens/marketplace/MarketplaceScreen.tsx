import React, { useCallback, useMemo } from 'react';
import { FlatList, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing, TAB_BAR_SPACE } from '../../constants/theme';
import { ScreenHeader } from '../../components/nature/ScreenHeader';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { AutoCarousel, Slide } from '../../components/home/AutoCarousel';
import { ProductTile } from '../../components/shop/ProductTile';
import { CartButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchCatalog, fetchCategories, fetchOrders, fetchProductsByIds, fetchShopFarms } from '../../services/shop/api';
import { useAuthStore } from '../../store/useAuthStore';
import { ShopProduct } from '../../services/shop/types';
import { useCart } from '../../hooks/shop/useCart';
import { useShopStore } from '../../store/useShopStore';
import { FREE_DELIVERY_ABOVE } from '../../config/store';
import { formatINR, sizedImage } from '../../utils/money';
import { StoreWakingNote } from '../../components/shop/StoreWakingNote';
import { Glyph, GlyphName } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'MarketplaceScreen'>;

const PAGE = 20;
const RAIL_W = 156;

export const MarketplaceScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const { count } = useCart();
  const pincodeLabel = useShopStore(s => s.pincodeLabel);
  const pincode = useShopStore(s => s.pincode);

  const signedIn = useAuthStore(s => !!s.user);
  const recentlyViewed = useShopStore(s => s.recentlyViewed);
  // "Buy again": products from past orders, most recent first.
  const ordersQ = useQuery({ queryKey: ['shop', 'orders'], queryFn: fetchOrders, enabled: signedIn, staleTime: 5 * 60_000 });
  const boughtIds = useMemo(
    () => [...new Set((ordersQ.data ?? []).flatMap(o => o.items.map(i => i.product_id)).filter(Boolean))].slice(0, 12),
    [ordersQ.data],
  );
  const buyAgainQ = useQuery({ queryKey: ['shop', 'buyAgain', boughtIds], queryFn: () => fetchProductsByIds(boughtIds), enabled: boughtIds.length > 0 });
  const viewedIds = recentlyViewed.slice(0, 12);
  const viewedQ = useQuery({ queryKey: ['shop', 'viewed', viewedIds], queryFn: () => fetchProductsByIds(viewedIds), enabled: viewedIds.length > 1, placeholderData: prev => prev });

  const categoriesQ = useQuery({ queryKey: ['shop', 'categories'], queryFn: fetchCategories });
  const farmsQ = useQuery({ queryKey: ['shop', 'farms'], queryFn: fetchShopFarms });
  const dealsQ = useQuery({ queryKey: ['shop', 'deals'], queryFn: () => fetchCatalog({ sort: 'discount', in_stock: true, limit: 8 }) });
  const newQ = useQuery({ queryKey: ['shop', 'new'], queryFn: () => fetchCatalog({ sort: 'newest', in_stock: true, limit: 8 }) });
  const allQ = useInfiniteQuery({
    queryKey: ['shop', 'all'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchCatalog({ limit: PAGE, offset: pageParam }),
    getNextPageParam: last => (last.offset + last.limit < last.count ? last.offset + last.limit : undefined),
  });
  const all = useMemo(() => allQ.data?.pages.flatMap(p => p.products) ?? [], [allQ.data]);

  const refreshing = allQ.isRefetching || categoriesQ.isRefetching;
  const refresh = useCallback(() => {
    categoriesQ.refetch(); farmsQ.refetch(); dealsQ.refetch(); newQ.refetch(); allQ.refetch();
    if (signedIn) ordersQ.refetch();
  }, [categoriesQ, farmsQ, dealsQ, newQ, allQ, ordersQ, signedIn]);

  const open = (p: ShopProduct) => navigation.navigate('ProductDetail', { handle: p.handle });
  const onAddError = (m: string) => toast.error(m);

  const slides: Slide[] = [
    { id: 'oils', tag: '', glyph: 'jar' as GlyphName, title: t('shop.banner.oils'), subtitle: t('shop.banner.oilsSub'), image: categoriesQ.data?.find(c => c.handle === 'cold-pressed-oils')?.image ?? undefined, onPress: () => navigation.navigate('ProductList', { category: 'cold-pressed-oils', title: t('shop.banner.oils') }) },
    { id: 'millets', tag: '', glyph: 'wheat' as GlyphName, title: t('shop.banner.millets'), subtitle: t('shop.banner.millets2'), image: categoriesQ.data?.find(c => c.handle === 'millets')?.image ?? undefined, onPress: () => navigation.navigate('ProductList', { category: 'millets', title: t('shop.banner.millets') }) },
    { id: 'honey', tag: '', glyph: 'honey' as GlyphName, title: t('shop.banner.honey'), subtitle: t('shop.banner.honeySub'), image: categoriesQ.data?.find(c => c.handle === 'honey-sweeteners')?.image ?? undefined, onPress: () => navigation.navigate('ProductList', { category: 'honey-sweeteners', title: t('shop.banner.honey') }) },
  ];

  const rail = (title: string, products: ShopProduct[] | undefined, loading: boolean, onSeeAll?: () => void) => (
    <View>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!onSeeAll && <PressableScale onPress={onSeeAll} hitSlop={8}><Text style={styles.seeAll}>{t('shop.seeAll')}</Text></PressableScale>}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.railContent}>
        {loading
          ? [0, 1, 2].map(i => <SkeletonBox key={i} width={RAIL_W} height={270} borderRadius={Radius.md} />)
          : (products ?? []).map(p => <ProductTile key={p.id} product={p} width={RAIL_W} onPress={() => open(p)} onAddError={onAddError} />)}
      </ScrollView>
    </View>
  );

  const header = (
    <View>
      <ScreenHeader
        title={t('shop.title')}
        subtitle={t('shop.tagline')}
        right={<View style={styles.headerRight}>
          <PressableScale onPress={() => appNav.navigate('Wishlist')} style={styles.iconBtn} accessibilityLabel={t('shop.wishlist.title')}>
            <Icon name="heart-outline" size={22} color={Colors.primaryDark} />
          </PressableScale>
          <CartButton count={count} onPress={() => appNav.navigate('Cart')} />
        </View>}
      />

      <PressableScale style={styles.search} onPress={() => navigation.navigate('Search')} to={0.99} accessibilityRole="search">
        <Icon name="magnify" size={22} color={Colors.primary} />
        <Text style={styles.searchText}>{t('shop.searchPlaceholder')}</Text>
      </PressableScale>

      <View style={styles.metaRow}>
        <PressableScale style={styles.pinChip} onPress={() => navigation.navigate('Search')} hitSlop={6}>
          <Icon name="map-marker-outline" size={16} color={Colors.primary} />
          <Text style={styles.pinText} numberOfLines={1}>{pincode ? t('shop.deliverTo', { place: pincodeLabel ?? pincode }) : t('shop.setPincode')}</Text>
        </PressableScale>
        {signedIn && (
          <PressableScale style={styles.pinChip} onPress={() => appNav.navigate('Orders')} hitSlop={6} accessibilityLabel={t('shop.orders.title')}>
            <Icon name="package-variant-closed" size={16} color={Colors.primary} />
            <Text style={styles.pinText}>{t('shop.orders.title')}</Text>
          </PressableScale>
        )}
        <View style={styles.freeChip}>
          <Icon name="truck-fast-outline" size={15} color={Colors.primaryDark} />
          <Text style={styles.freeText}>{t('shop.freeDelivery', { amount: formatINR(FREE_DELIVERY_ABOVE) })}</Text>
        </View>
      </View>

      <View style={styles.carousel}><AutoCarousel slides={slides} height={180} /></View>

      <Text style={[styles.sectionTitle, styles.padH]}>{t('shop.categories')}</Text>
      <View style={styles.catGrid}>
        {categoriesQ.isLoading
          ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => <SkeletonBox key={i} width="22%" height={98} borderRadius={Radius.md} />)
          : (categoriesQ.data ?? []).filter(c => c.product_count > 0).map(c => (
            <PressableScale key={c.id} style={styles.cat} onPress={() => navigation.navigate('ProductList', { category: c.handle, title: c.name })} accessibilityLabel={c.name}>
              <View style={styles.catImgWrap}><SmartImage uri={sizedImage(c.image, 200)} style={styles.catImg} /></View>
              <Text style={styles.catName} numberOfLines={2}>{c.name}</Text>
            </PressableScale>
          ))}
      </View>

      {boughtIds.length > 0 && (buyAgainQ.data?.length ?? 1) > 0 && rail(t('shop.buyAgain'), buyAgainQ.data, buyAgainQ.isLoading, () => appNav.navigate('Orders'))}
      {viewedIds.length > 1 && (viewedQ.data?.length ?? 1) > 0 && rail(t('shop.recentlyViewed'), viewedQ.data, viewedQ.isLoading)}

      <View style={styles.promise}>
        <Text style={styles.promiseTitle}>{t('shop.promise.title')}</Text>
        {(['farm', 'fresh', 'fair', 'secure'] as const).map((k, i) => (
          <View key={k} style={styles.promiseRow}>
            <Icon name={['map-marker-check-outline', 'leaf', 'hand-heart-outline', 'shield-check-outline'][i]} size={18} color={Colors.lime} />
            <Text style={styles.promiseText}>{t(`shop.promise.${k}`)}</Text>
          </View>
        ))}
      </View>

      {rail(t('shop.bestValue'), dealsQ.data?.products, dealsQ.isLoading, () => navigation.navigate('ProductList', { sort: 'discount', title: t('shop.bestValue') }))}

      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{t('shop.farms')}</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.railContent}>
        {farmsQ.isLoading
          ? [0, 1].map(i => <SkeletonBox key={i} width={240} height={150} borderRadius={Radius.md} />)
          : (farmsQ.data ?? []).map(f => (
            <PressableScale key={f.id} style={styles.farmCard} onPress={() => navigation.navigate('FarmShop', { handle: f.handle })} accessibilityLabel={f.farm_name}>
              <SmartImage uri={sizedImage(f.cover_url, 500)} style={styles.farmCover} />
              <View style={styles.farmShade} />
              <View style={styles.farmInfo}>
                <Text style={styles.farmName} numberOfLines={1}>{f.farm_name}</Text>
                <Text style={styles.farmMeta} numberOfLines={1}>{[f.location, f.state].filter(Boolean).join(', ')} · {t('shop.products', { count: f.product_count ?? 0 })}</Text>
              </View>
            </PressableScale>
          ))}
      </ScrollView>

      {rail(t('shop.newArrivals'), newQ.data?.products, newQ.isLoading, () => navigation.navigate('ProductList', { sort: 'newest', title: t('shop.newArrivals') }))}

      <PressableScale style={styles.sellCta} onPress={() => appNav.navigate('SellerHome')}>
        <Glyph name="farmer" size={36} />
        <View style={styles.flex}>
          <Text style={styles.sellTitle}>{t('shop.sellOnBhumaatha')}</Text>
          <Text style={styles.sellSub}>{t('shop.sellOnBhumaathaSub')}</Text>
        </View>
        <Icon name="arrow-right" size={22} color={Colors.primaryDark} />
      </PressableScale>

      <Text style={[styles.sectionTitle, styles.padH]}>{t('shop.allProducts')}</Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <FlatList
        data={all}
        numColumns={2}
        keyExtractor={p => p.id}
        columnWrapperStyle={styles.gridRow}
        ListHeaderComponent={header}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews
        renderItem={({ item, index }) => <ProductTile index={index} product={item} onPress={() => open(item)} onAddError={onAddError} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => allQ.hasNextPage && !allQ.isFetchingNextPage && allQ.fetchNextPage()}
        ListEmptyComponent={allQ.isLoading
          ? <View><StoreWakingNote /><View style={styles.gridSkel}>{[0, 1, 2, 3].map(i => <SkeletonBox key={i} width="48%" height={280} borderRadius={Radius.md} />)}</View></View>
          : allQ.isError
            ? (
              <View style={styles.empty}>
                <Glyph name="offline" size={53} />
                <Text style={styles.emptyText}>{(allQ.error as Error).message}</Text>
                <PressableScale style={styles.retry} onPress={refresh} accessibilityLabel={t('shop.retry')}>
                  <Icon name="refresh" size={18} color={Colors.primaryDark} />
                  <Text style={styles.retryText}>{t('shop.retry')}</Text>
                </PressableScale>
              </View>
            )
            : <View style={styles.empty}><Glyph name="sprout" size={53} /><Text style={styles.emptyText}>{t('shop.emptyCategory')}</Text></View>}
        ListFooterComponent={allQ.isFetchingNextPage ? <Text style={styles.loadMore}>{t('shop.loadMore')}</Text> : null}
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} colors={[Colors.primary]} />}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.lime },
  retryText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  flex: { flex: 1 },
  padH: { paddingHorizontal: Spacing.lg },
  headerRight: { flexDirection: 'row', gap: 10 },
  iconBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: Spacing.lg, marginTop: -40, height: 54, borderRadius: Radius.full, backgroundColor: Colors.surface, paddingHorizontal: 18, ...Shadow.md },
  searchText: { flex: 1, fontSize: FontSize.md, color: Colors.textMuted },
  metaRow: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.lg, marginTop: 12, flexWrap: 'wrap' },
  pinChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, maxWidth: '58%' },
  pinText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  freeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.lime },
  freeText: { fontSize: 12, fontWeight: '800', color: Colors.primaryDark },
  carousel: { marginTop: 16 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 26, marginBottom: 12 },
  seeAll: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary, marginTop: 14 },
  railContent: { paddingHorizontal: Spacing.lg, gap: 12, paddingBottom: 6 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: 10, justifyContent: 'flex-start' },
  cat: { width: '22.6%', alignItems: 'center' },
  catImgWrap: { width: '100%', aspectRatio: 1, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.primaryLight },
  catImg: { width: '100%', height: '100%' },
  catName: { fontSize: 11.5, fontWeight: '800', color: Colors.textMain, textAlign: 'center', marginTop: 6, lineHeight: 15 },
  promise: { marginHorizontal: Spacing.lg, marginTop: 24, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.primaryDark, gap: 10 },
  promiseTitle: { fontSize: FontSize.lg, fontWeight: '900', color: '#fff', marginBottom: 2 },
  promiseRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promiseText: { flex: 1, fontSize: FontSize.sm, color: '#E6F2E9', fontWeight: '600' },
  farmCard: { width: 240, height: 150, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.primaryLight },
  farmCover: { ...StyleSheet.absoluteFill },
  farmShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,24,16,0.38)' },
  farmInfo: { position: 'absolute', left: 14, right: 14, bottom: 12 },
  farmName: { fontSize: FontSize.lg, fontWeight: '900', color: '#fff' },
  farmMeta: { fontSize: 12, color: '#E6F2E9', marginTop: 2, fontWeight: '600' },
  sellCta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: Spacing.lg, marginTop: 26, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.accent },
  sellEmoji: { fontSize: 30 },
  sellTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
  sellSub: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.8, marginTop: 2 },
  gridRow: { gap: 12, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  gridSkel: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: Spacing.lg },
  empty: { alignItems: 'center', padding: Spacing.xl },
  emptyEmoji: { fontSize: 44 },
  emptyText: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 8, textAlign: 'center' },
  loadMore: { textAlign: 'center', color: Colors.textMuted, padding: 16 },
});
