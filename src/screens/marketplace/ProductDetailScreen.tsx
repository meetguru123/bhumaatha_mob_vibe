import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, FlatList, ScrollView, Share, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { PressableScale } from '../../components/common/PressableScale';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { BottomBar, CartButton, Notice, PriceTag, PrimaryButton, QtyStepper, Stars } from '../../components/shop/ShopKit';
import { ProductTile } from '../../components/shop/ProductTile';
import { PincodeCheck } from '../../components/shop/PincodeCheck';
import { toast } from '../../components/shop/Toast';
import { fetchMyReviews, fetchReviews, fetchShopProduct } from '../../services/shop/api';
import { useCart } from '../../hooks/shop/useCart';
import { useShopStore } from '../../store/useShopStore';
import { WishHeart } from '../../components/shop/WishHeart';
import { formatINR, sizedImage, nCount } from '../../utils/money';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'ProductDetail'>;
const { width: SCREEN_W } = Dimensions.get('window');

export const ProductDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appNav = useAppNavigation();
  const { handle } = route.params;
  const { count, add, setQty, lineOf } = useCart();
  const addViewed = useShopStore(s => s.addViewed);

  const q = useQuery({ queryKey: ['shop', 'product', handle], queryFn: () => fetchShopProduct(handle) });
  const product = q.data?.product;
  const reviewsQ = useQuery({ queryKey: ['shop', 'reviews', product?.id], queryFn: () => fetchReviews(product!.id, 5), enabled: !!product });
  const myReviewsQ = useQuery({ queryKey: ['shop', 'myReviews'], queryFn: fetchMyReviews, enabled: !!product, retry: false });
  const mine = myReviewsQ.data?.find(r => r.product_id === product?.id);

  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQtyLocal] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState<'add' | 'buy' | 'qty' | null>(null);

  useEffect(() => { if (product?.id) addViewed(product.id); }, [product?.id, addViewed]);

  useEffect(() => {
    if (product && !variantId) setVariantId((product.variants.find(v => v.in_stock) ?? product.variants[0])?.id ?? null);
  }, [product, variantId]);

  const variant = useMemo(() => product?.variants.find(v => v.id === variantId), [product, variantId]);
  const line = variant ? lineOf(variant.id) : undefined;
  const images = product?.images.length ? product.images : product?.thumbnail ? [product.thumbnail] : [];
  const lowStock = variant?.available_quantity !== null && variant?.available_quantity !== undefined && variant.available_quantity > 0 && variant.available_quantity <= 5;

  const addToCart = async (mode: 'add' | 'buy') => {
    if (!product || !variant) return;
    setBusy(mode);
    try {
      if (!line) await add.mutateAsync({ product, variant, quantity: qty });
      if (mode === 'buy') appNav.navigate('Cart');
      else toast.success(t('shop.added'), { label: t('shop.goToCart'), onPress: () => appNav.navigate('Cart') });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const changeLineQty = async (n: number) => {
    if (!line) return;
    setBusy('qty');
    try { await setQty.mutateAsync({ lineId: line.id, quantity: n }); } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  };

  const share = () => {
    if (!product) return;
    Share.share({ message: t('shop.shareText', { title: product.title, farm: product.farm?.name ?? 'BHUMAATHA', price: formatINR(variant?.price ?? product.price_from) }) });
  };

  if (q.isLoading || !product) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {q.isError ? (
          <View style={styles.center}>
            <Glyph name="wheat" size={58} />
            <Text style={styles.errText}>{(q.error as Error).message}</Text>
            <PrimaryButton label={t('common.back')} onPress={() => navigation.goBack()} variant="outline" style={styles.errBtn} />
          </View>
        ) : (
          <View style={styles.pad}>
            <SkeletonBox width="100%" height={SCREEN_W - 48} borderRadius={Radius.lg} />
            <SkeletonBox width="70%" height={28} borderRadius={8} style={styles.mt} />
            <SkeletonBox width="40%" height={22} borderRadius={8} style={styles.mt} />
            <SkeletonBox width="100%" height={60} borderRadius={12} style={styles.mt} />
          </View>
        )}
      </View>
    );
  }

  const summary = reviewsQ.data?.summary;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View>
          <FlatList
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(u, i) => `${i}-${u}`}
            onMomentumScrollEnd={e => setImageIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))}
            renderItem={({ item }) => <SmartImage uri={sizedImage(item, 800)} style={styles.hero} />}
            ListEmptyComponent={<View style={[styles.hero, styles.heroEmpty]}><Glyph name="leaf" size={58} /></View>}
          />
          {images.length > 1 && (
            <View style={styles.dots}>{images.map((_, i) => <View key={i} style={[styles.dot, i === imageIndex && styles.dotOn]} />)}</View>
          )}
          <View style={[styles.heroBar, { top: insets.top + 8 }]}>
            <PressableScale onPress={() => navigation.goBack()} style={styles.roundBtn} accessibilityLabel={t('common.back')}>
              <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
            </PressableScale>
            <View style={styles.heroRight}>
              <PressableScale onPress={share} style={styles.roundBtn} accessibilityLabel={t('shop.share')}>
                <Icon name="share-variant-outline" size={20} color={Colors.primaryDark} />
              </PressableScale>
              <WishHeart productId={product.id} size={21} style={styles.roundBtn} />
              <CartButton count={count} onPress={() => appNav.navigate('Cart')} light />
            </View>
          </View>
        </View>

        <View style={styles.pad}>
          {!!product.farm && (
            <PressableScale onPress={() => product.farm?.handle && navigation.navigate('FarmShop', { handle: product.farm.handle })} style={styles.farmLink}>
              <Icon name="sprout" size={14} color={Colors.primary} />
              <Text style={styles.farmLinkText}>{product.farm.name}</Text>
              <Icon name="chevron-right" size={16} color={Colors.primary} />
            </PressableScale>
          )}
          <Text style={styles.title}>{product.title}</Text>
          {!!product.subtitle && <Text style={styles.subtitle}>{product.subtitle}</Text>}
          {product.rating.count > 0 && (
            <View style={styles.ratingRow}>
              <View style={styles.ratingPill}><GlyphText name="star" style={styles.ratingPillText} gap={3}>{product.rating.average}</GlyphText></View>
              <Text style={styles.ratingCount}>{t('shop.reviewsCount', nCount(product.rating.count))}</Text>
            </View>
          )}

          <PriceTag price={variant?.price ?? product.price_from} mrp={variant?.mrp} size="lg" style={styles.mt} />
          <Text style={styles.tax}>{t('shop.inclTaxes')}</Text>

          <Text style={styles.label}>{t('shop.chooseSize')}</Text>
          <View style={styles.sizes}>
            {product.variants.map(v => {
              const on = v.id === variantId;
              return (
                <PressableScale key={v.id} onPress={() => { setVariantId(v.id); setQtyLocal(1); }} style={[styles.size, on && styles.sizeOn, !v.in_stock && styles.sizeOut]}
                  accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !v.in_stock }}>
                  <Text style={[styles.sizeTitle, on && styles.sizeTitleOn]}>{v.title}</Text>
                  <Text style={[styles.sizePrice, on && styles.sizeTitleOn]}>{v.in_stock ? formatINR(v.price) : t('shop.outOfStock')}</Text>
                  {!!v.mrp && v.in_stock && <Text style={[styles.sizeMrp, on && { color: '#CFE9D8' }]}>{formatINR(v.mrp)}</Text>}
                </PressableScale>
              );
            })}
          </View>
          {lowStock && <Notice tone="warn" icon="fire" text={t('shop.onlyLeft', { n: variant!.available_quantity })} style={styles.mt} />}

          <PincodeCheck />

          {!!product.farm && (
            <PressableScale style={styles.farmCard} onPress={() => product.farm?.handle && navigation.navigate('FarmShop', { handle: product.farm.handle })}>
              <View style={styles.farmAvatar}>
                {product.farm.logo_url ? <SmartImage uri={product.farm.logo_url} style={styles.farmAvatarImg} /> : <Glyph name="farmer" size={29} />}
              </View>
              <View style={styles.flex}>
                <Text style={styles.soldBy}>{t('shop.soldBy')}</Text>
                <Text style={styles.farmName}>{product.farm.name}</Text>
                {!!product.farm.location && <Text style={styles.farmLoc}>{product.farm.location}</Text>}
              </View>
              <Text style={styles.visit}>{t('shop.visitShop')}</Text>
            </PressableScale>
          )}

          {!!product.description && (
            <>
              <Text style={styles.section}>{t('shop.aboutProduct')}</Text>
              <Text style={styles.body}>{product.description}</Text>
            </>
          )}

          {!!product.details && Object.keys(product.details).length > 0 && (
            <>
              <Text style={styles.section}>{t('shop.details')}</Text>
              <View style={styles.table}>
                {Object.entries(product.details).map(([k, v], i) => (
                  <View key={k} style={[styles.tr, i > 0 && styles.trBorder]}>
                    <Text style={styles.th}>{k}</Text>
                    <Text style={styles.td}>{v}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <View style={styles.sectionRow}>
            <Text style={styles.section}>{t('shop.reviews')}</Text>
            <PressableScale onPress={() => appNav.navigate('WriteReview', { productId: product.id, title: product.title, thumbnail: product.thumbnail })} hitSlop={8}>
              <Text style={styles.link}>{mine ? t('shop.editReview') : t('shop.writeReview')}</Text>
            </PressableScale>
          </View>
          {summary && summary.count > 0 ? (
            <View style={styles.reviewSummary}>
              <View style={styles.bigRating}>
                <Text style={styles.bigRatingText}>{summary.average}</Text>
                <Stars value={summary.average} size={14} />
                <Text style={styles.ratingCount}>{t('shop.reviewsCount', nCount(summary.count))}</Text>
              </View>
              <View style={styles.flex}>
                {summary.breakdown.map(b => (
                  <View key={b.stars} style={styles.barRow}>
                    <Text style={styles.barLabel}>{b.stars}★</Text>
                    <View style={styles.barTrack}><View style={[styles.barFill, { width: `${summary.count ? (b.count / summary.count) * 100 : 0}%` }]} /></View>
                    <Text style={styles.barCount}>{b.count}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.muted}>{t('shop.noReviews')}</Text>
          )}
          {(reviewsQ.data?.reviews ?? []).map(r => (
            <View key={r.id} style={styles.review}>
              <View style={styles.reviewHead}>
                <Stars value={r.rating} size={13} />
                {r.verified_purchase && <Text style={styles.verified}>✓ {t('shop.verifiedBuyer')}</Text>}
              </View>
              {!!r.title && <Text style={styles.reviewTitle}>{r.title}</Text>}
              {!!r.comment && <Text style={styles.body}>{r.comment}</Text>}
              <Text style={styles.reviewBy}>{r.customer_name} · {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
            </View>
          ))}
        </View>

        {(q.data?.related.length ?? 0) > 0 && (
          <>
            <Text style={[styles.section, styles.padH]}>{t('shop.youMayLike')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
              {q.data!.related.map(p => (
                <ProductTile key={p.id} product={p} width={156} onPress={() => navigation.push('ProductDetail', { handle: p.handle })} onAddError={m => toast.error(m)} />
              ))}
            </ScrollView>
          </>
        )}
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={product.title} heroHeight={SCREEN_W} photoStatus="dark" onBack={() => navigation.goBack()} />

      <BottomBar bottomInset={insets.bottom}>
        {!variant?.in_stock ? (
          <PrimaryButton label={t('shop.outOfStock')} onPress={() => undefined} disabled style={styles.flex} />
        ) : line ? (
          <>
            <QtyStepper value={line.quantity} onChange={changeLineQty} max={variant.available_quantity} busy={busy === 'qty'} />
            <PrimaryButton label={t('shop.goToCart')} icon="basket-outline" onPress={() => appNav.navigate('Cart')} style={styles.flex} />
          </>
        ) : (
          <>
            <View style={styles.qtyPick}>
              <PressableScale onPress={() => setQtyLocal(n => Math.max(1, n - 1))} hitSlop={8} style={styles.qtyBtn}><Icon name="minus" size={18} color={Colors.primary} /></PressableScale>
              <Text style={styles.qtyText}>{qty}</Text>
              <PressableScale onPress={() => setQtyLocal(n => Math.min(variant.available_quantity ?? 99, n + 1))} hitSlop={8} style={styles.qtyBtn}><Icon name="plus" size={18} color={Colors.primary} /></PressableScale>
            </View>
            <PrimaryButton label={t('shop.addToCart')} variant="outline" onPress={() => addToCart('add')} busy={busy === 'add'} style={styles.flex} />
            <PrimaryButton label={t('shop.buyNow')} onPress={() => addToCart('buy')} busy={busy === 'buy'} style={styles.flex} />
          </>
        )}
      </BottomBar>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  padH: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errEmoji: { fontSize: 48 },
  errText: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', marginTop: 10 },
  errBtn: { marginTop: 20, alignSelf: 'stretch' },
  hero: { width: SCREEN_W, height: SCREEN_W, backgroundColor: Colors.primaryLight },
  heroEmpty: { alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotOn: { backgroundColor: '#fff', width: 18 },
  heroBar: { position: 'absolute', left: Spacing.lg, right: Spacing.lg, flexDirection: 'row', justifyContent: 'space-between' },
  heroRight: { flexDirection: 'row', gap: 8 },
  roundBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  farmLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 18, alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  farmLinkText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.6, marginTop: 10, lineHeight: 34 },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  ratingPill: { backgroundColor: Colors.success, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  ratingPillText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  ratingCount: { fontSize: FontSize.sm, color: Colors.textMuted },
  tax: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  label: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 22, marginBottom: 10 },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  size: { minWidth: 96, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  sizeOn: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  sizeOut: { opacity: 0.45 },
  sizeTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  sizeTitleOn: { color: '#fff' },
  sizePrice: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary, marginTop: 2 },
  sizeMrp: { fontSize: 11, color: Colors.textMuted, textDecorationLine: 'line-through' },
  farmCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, padding: 14, borderRadius: Radius.md, backgroundColor: Colors.surface, ...Shadow.sm },
  farmAvatar: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  farmAvatarImg: { width: 48, height: 48 },
  farmAvatarText: { fontSize: 24 },
  soldBy: { fontSize: 11, color: Colors.textMuted, fontWeight: '700' },
  farmName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  farmLoc: { fontSize: 12, color: Colors.textMuted },
  visit: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 26, marginBottom: 8 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary, marginTop: 18 },
  body: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 23 },
  table: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  tr: { flexDirection: 'row', padding: 12 },
  trBorder: { borderTopWidth: 1, borderTopColor: Colors.border },
  th: { width: 110, fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMuted },
  td: { flex: 1, fontSize: FontSize.sm, color: Colors.textMain, fontWeight: '600' },
  muted: { fontSize: FontSize.md, color: Colors.textMuted },
  reviewSummary: { flexDirection: 'row', gap: 18, alignItems: 'center', backgroundColor: Colors.surface, padding: 14, borderRadius: Radius.md },
  bigRating: { alignItems: 'center', gap: 4 },
  bigRatingText: { fontSize: 36, fontWeight: '900', color: Colors.textMain },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 2 },
  barLabel: { width: 26, fontSize: 12, color: Colors.textMuted, fontWeight: '700' },
  barTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.border, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: Colors.accent },
  barCount: { width: 22, fontSize: 12, color: Colors.textMuted, textAlign: 'right' },
  review: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  verified: { fontSize: 11, fontWeight: '800', color: Colors.success },
  reviewTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 6 },
  reviewBy: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  rail: { paddingHorizontal: Spacing.lg, gap: 12, paddingBottom: 6 },
  qtyPick: { flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 4 },
  qtyBtn: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  qtyText: { minWidth: 20, textAlign: 'center', fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
});
