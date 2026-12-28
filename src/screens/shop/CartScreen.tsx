import React, { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { BottomBar, Notice, PrimaryButton, QtyStepper, Row } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { useCart } from '../../hooks/shop/useCart';
import { useQuery } from '@tanstack/react-query';
import { applyPromo, fetchOffers, removePromo } from '../../services/shop/api';
import { CartLineItem } from '../../services/shop/types';
import { FREE_DELIVERY_ABOVE, STANDARD_DELIVERY_FEE } from '../../config/store';
import { formatINR, sizedImage, nCount } from '../../utils/money';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'Cart'>;

export const CartScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { cart, isLoading, setQty, put, refetch } = useCart();
  const [busyLine, setBusyLine] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(() => cart?.items ?? [], [cart?.items]);
  const groups = useMemo(() => {
    const map = new Map<string, { farm: string; items: CartLineItem[] }>();
    for (const i of [...items].sort((a, b) => a.id.localeCompare(b.id))) {
      const key = i.metadata?.farm_id ?? 'bhumata';
      const g = map.get(key) ?? { farm: i.metadata?.farm_name ?? 'BHUMAATHA', items: [] };
      g.items.push(i);
      map.set(key, g);
    }
    return [...map.values()];
  }, [items]);

  const itemTotal = cart?.item_total ?? 0;
  const mrpTotal = items.reduce((s, i) => s + (i.metadata?.mrp && i.metadata.mrp > i.unit_price ? i.metadata.mrp : i.unit_price) * i.quantity, 0);
  const mrpSavings = Math.max(0, mrpTotal - (cart?.item_subtotal ?? itemTotal));
  const discount = cart?.discount_total ?? 0;
  const deliveryFee = cart?.shipping_methods?.length ? cart.shipping_total : itemTotal >= FREE_DELIVERY_ABOVE ? 0 : STANDARD_DELIVERY_FEE;
  const toPay = (cart?.shipping_methods?.length ? cart.total : itemTotal + deliveryFee);
  const remaining = Math.max(0, FREE_DELIVERY_ABOVE - itemTotal);
  const promo = cart?.promotions?.[0];

  const changeQty = async (line: CartLineItem, n: number) => {
    setBusyLine(line.id);
    try { await setQty.mutateAsync({ lineId: line.id, quantity: n }); } catch (e) { toast.error((e as Error).message); } finally { setBusyLine(null); }
  };

  const offersQ = useQuery({ queryKey: ['shop', 'offers'], queryFn: fetchOffers, staleTime: 5 * 60_000 });
  const offers = offersQ.data ?? [];

  const apply = async (typed?: string) => {
    const wanted = (typed ?? code).trim().toUpperCase();
    if (!cart || !wanted) return;
    setPromoBusy(true);
    try {
      const updated = await applyPromo(cart.id, wanted);
      if (!updated.promotions?.some(p => p.code?.toUpperCase() === wanted)) {
        toast.error(t('shop.errors.generic'));
      } else {
        put(updated);
        toast.success(t('shop.cart.applied', { code: wanted }));
        setCode('');
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPromoBusy(false);
    }
  };

  const unapply = async () => {
    if (!cart || !promo?.code) return;
    setPromoBusy(true);
    try { put(await removePromo(cart.id, promo.code)); await refetch(); } catch (e) { toast.error((e as Error).message); } finally { setPromoBusy(false); }
  };

  if (isLoading) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.cart.title')} onBack={() => navigation.goBack()} />
        <View style={styles.pad}>{[0, 1, 2].map(i => <SkeletonBox key={i} width="100%" height={96} borderRadius={Radius.md} style={styles.mb} />)}</View>
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.cart.title')} onBack={() => navigation.goBack()} />
        <View style={styles.empty}>
          <Glyph name="basket" size={77} />
          <Text style={styles.emptyTitle}>{t('shop.cart.empty')}</Text>
          <Text style={styles.emptySub}>{t('shop.cart.emptySub')}</Text>
          <PrimaryButton label={t('shop.cart.startShopping')} icon="storefront-outline" style={styles.emptyBtn}
            onPress={() => navigation.navigate('Tabs', { screen: 'Marketplace', params: { screen: 'MarketplaceScreen' } })} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.cart.title')} subtitle={t('shop.checkout.items', nCount(items.reduce((n, i) => n + i.quantity, 0)))} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} tintColor={Colors.primary} colors={[Colors.primary]} />}>
        <View style={styles.freeBox}>
          <Icon name={remaining ? 'truck-outline' : 'truck-check'} size={20} color={Colors.primaryDark} />
          <View style={styles.flex}>
            <Text style={styles.freeText}>{remaining ? t('shop.cart.addMore', { amount: formatINR(remaining) }) : t('shop.cart.freeUnlocked')}</Text>
            <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, (itemTotal / FREE_DELIVERY_ABOVE) * 100)}%` }]} /></View>
          </View>
        </View>

        {groups.length > 1 && <Notice tone="info" icon="barn" text={t('shop.cart.farmsCount', nCount(groups.length))} style={styles.mb} />}

        {groups.map(g => (
          <View key={g.farm} style={styles.group}>
            <View style={styles.groupHead}>
              <Icon name="sprout" size={16} color={Colors.primary} />
              <Text style={styles.groupTitle}>{t('shop.cart.shipsFrom', { farm: g.farm })}</Text>
            </View>
            {g.items.map(i => (
              <View key={i.id} style={styles.line}>
                <SmartImage uri={sizedImage(i.thumbnail, 160)} style={styles.thumb} />
                <View style={styles.flex}>
                  <Text style={styles.lineTitle} numberOfLines={2}>{i.product_title ?? i.title}</Text>
                  <Text style={styles.lineSize}>{i.variant_title}</Text>
                  <View style={styles.linePriceRow}>
                    <Text style={styles.linePrice}>{formatINR(i.unit_price * i.quantity)}</Text>
                    {!!i.metadata?.mrp && i.metadata.mrp > i.unit_price && <Text style={styles.lineMrp}>{formatINR(i.metadata.mrp * i.quantity)}</Text>}
                  </View>
                </View>
                <QtyStepper compact value={i.quantity} busy={busyLine === i.id} onChange={n => changeQty(i, n)} />
              </View>
            ))}
          </View>
        ))}

        <View style={styles.card}>
          {promo ? (
            <View style={styles.promoApplied}>
              <Icon name="ticket-percent" size={22} color={Colors.success} />
              <Text style={styles.promoText}>{t('shop.cart.applied', { code: promo.code })}</Text>
              <PressableScale onPress={unapply} disabled={promoBusy} hitSlop={8}>
                {promoBusy ? <ActivityIndicator color={Colors.primary} /> : <Text style={styles.removeText}>{t('shop.cart.removeCoupon')}</Text>}
              </PressableScale>
            </View>
          ) : (
            <View style={styles.promoRow}>
              <Icon name="ticket-percent-outline" size={22} color={Colors.primary} />
              <TextInput value={code} onChangeText={setCode} placeholder={t('shop.cart.couponPh')} placeholderTextColor={Colors.textMuted}
                autoCapitalize="characters" style={styles.promoInput} onSubmitEditing={() => apply()} returnKeyType="done" />
              <PressableScale onPress={() => apply()} disabled={promoBusy || !code.trim()} hitSlop={8}>
                {promoBusy ? <ActivityIndicator color={Colors.primary} /> : <Text style={[styles.applyText, !code.trim() && { opacity: 0.4 }]}>{t('shop.cart.apply')}</Text>}
              </PressableScale>
            </View>
          )}
          {!promo && offers.length > 0 && (
            <View style={styles.offers}>
              <Text style={styles.offersTitle}>{t('shop.offers.title')}</Text>
              {offers.map(o => {
                const save = o.type === 'percentage' ? Math.round((itemTotal * o.value) / 100) : Math.min(o.value, itemTotal);
                return (
                  <PressableScale key={o.code} style={styles.offer} onPress={() => apply(o.code)} disabled={promoBusy} accessibilityLabel={`${t('shop.offers.apply')} ${o.code}`}>
                    <View style={styles.offerCode}><Text style={styles.offerCodeText}>{o.code}</Text></View>
                    <View style={styles.flex}>
                      <Text style={styles.offerTitle}>{o.title}</Text>
                      <Text style={styles.offerSub} numberOfLines={2}>
                        {[save > 0 ? t('shop.cart.youSave', { amount: formatINR(save) }) : null, o.description, o.ends_at ? t('shop.offers.ends', { date: new Date(o.ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }) : null].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <Text style={styles.applyText}>{t('shop.offers.apply')}</Text>
                  </PressableScale>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.billTitle}>{t('shop.cart.bill')}</Text>
          {mrpSavings > 0 && <Row label={t('shop.cart.mrpTotal')} value={formatINR(mrpTotal)} tone="muted" />}
          {mrpSavings > 0 && <Row label={t('shop.cart.savings')} value={`− ${formatINR(mrpSavings)}`} tone="green" />}
          <Row label={t('shop.cart.itemTotal')} value={formatINR(cart?.item_subtotal ?? itemTotal)} />
          {discount > 0 && <Row label={t('shop.cart.discount')} value={`− ${formatINR(discount)}`} tone="green" />}
          <Row label={t('shop.cart.delivery')} value={deliveryFee === 0 ? t('shop.cart.free') : formatINR(deliveryFee)} tone={deliveryFee === 0 ? 'green' : undefined} />
          <View style={styles.divider} />
          <Row label={t('shop.cart.toPay')} value={formatINR(toPay)} strong />
          {mrpSavings + discount > 0 && <Text style={styles.saveNote}>{t('shop.cart.youSave', { amount: formatINR(mrpSavings + discount) })}</Text>}
        </View>
      </ScrollView>

      <BottomBar bottomInset={insets.bottom}>
        <View style={styles.flex}>
          <Text style={styles.payLabel}>{t('shop.cart.toPay')}</Text>
          <Text style={styles.payValue}>{formatINR(toPay)}</Text>
        </View>
        <PrimaryButton label={t('shop.cart.checkout')} icon="lock-outline" onPress={() => navigation.navigate('Checkout')} style={styles.checkoutBtn} />
      </BottomBar>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mb: { marginBottom: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, marginTop: -60 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 12 },
  emptySub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 6, textAlign: 'center' },
  emptyBtn: { marginTop: 24, alignSelf: 'stretch' },
  freeBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: Radius.md, backgroundColor: Colors.lime, marginBottom: 12 },
  freeText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(11,61,46,0.15)', marginTop: 8, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: Colors.primaryDark },
  group: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, marginBottom: 12, ...Shadow.sm },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  groupTitle: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden' },
  lineTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  lineSize: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  linePriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  linePrice: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  lineMrp: { fontSize: 12, color: Colors.textMuted, textDecorationLine: 'line-through' },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 16, marginBottom: 12, ...Shadow.sm },
  offers: { marginTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border, paddingTop: 12, gap: 10 },
  offersTitle: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  offerCode: { backgroundColor: Colors.surface, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  offerCodeText: { fontSize: 12, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 0.5 },
  offerTitle: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  offerSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  promoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promoInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0, fontWeight: '700' },
  applyText: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  promoApplied: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promoText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.success },
  removeText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.error },
  billTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginBottom: 6 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
  saveNote: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.success, marginTop: 6, textAlign: 'center', backgroundColor: '#E3F6EA', paddingVertical: 8, borderRadius: Radius.sm, overflow: 'hidden' },
  payLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '700' },
  payValue: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain },
  checkoutBtn: { flex: 1.4 },
});
