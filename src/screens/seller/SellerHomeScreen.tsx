import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { fetchMySeller, fetchSellerOrders, fetchSellerProducts } from '../../services/shop/api';
import { formatINR, nCount } from '../../utils/money';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'SellerHome'>;

export const SellerHomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const meQ = useQuery({ queryKey: ['seller', 'me'], queryFn: fetchMySeller });
  const farm = meQ.data?.farm;
  const approved = farm?.status === 'approved';
  const productsQ = useQuery({ queryKey: ['seller', 'products'], queryFn: fetchSellerProducts, enabled: approved });
  const newOrdersQ = useQuery({ queryKey: ['seller', 'orders', 'new'], queryFn: () => fetchSellerOrders(['pending']), enabled: approved });
  const s = meQ.data?.summary;

  const refresh = () => { meQ.refetch(); productsQ.refetch(); newOrdersQ.refetch(); };

  if (meQ.isLoading) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.seller.title')} onBack={() => navigation.goBack()} />
        <View style={styles.pad}>{[0, 1, 2].map(i => <SkeletonBox key={i} width="100%" height={110} borderRadius={Radius.md} style={styles.mb} />)}</View>
      </View>
    );
  }

  // No shop yet → pitch + apply.
  if (!farm) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.seller.title')} onBack={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 40 + insets.bottom }]}>
          {meQ.isError && <Notice tone="error" text={(meQ.error as Error).message} style={styles.mb} />}
          <View style={styles.hero}>
            <Glyph name="farmer" size={67} />
            <Text style={styles.heroTitle}>{t('shop.seller.apply')}</Text>
            <Text style={styles.heroSub}>{t('shop.seller.applySub')}</Text>
          </View>
          {(['keep', 'paid', 'reach', 'simple'] as const).map((k, i) => (
            <View key={k} style={styles.benefit}>
              <View style={styles.benefitIcon}><Icon name={['hand-coin-outline', 'bank-transfer', 'map-marker-radius-outline', 'cellphone-check'][i]} size={22} color={Colors.primary} /></View>
              <Text style={styles.benefitText}>{t(`shop.seller.benefits.${k}`)}</Text>
            </View>
          ))}
          <PrimaryButton label={t('shop.seller.apply')} icon="storefront-outline" onPress={() => navigation.navigate('SellerApply')} style={styles.mtLg} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TopBar title={farm.farm_name} subtitle={t('shop.seller.title')} onBack={() => navigation.goBack()}
        right={<PressableScale onPress={() => navigation.navigate('SellerApply', { edit: true })} style={styles.iconBtn} accessibilityLabel={t('shop.seller.editShop')}>
          <Icon name="cog-outline" size={22} color={Colors.primaryDark} />
        </PressableScale>} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 40 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={meQ.isRefetching} onRefresh={refresh} tintColor={Colors.primary} colors={[Colors.primary]} />}>
        {farm.status === 'pending' && <Notice tone="warn" icon="clock-outline" text={`${t('shop.seller.pending')} — ${t('shop.seller.pendingSub')}`} />}
        {farm.status === 'rejected' && (
          <>
            <Notice tone="error" text={`${t('shop.seller.rejected')} — ${t('shop.seller.rejectedSub', { reason: farm.rejection_reason ?? '' })}`} />
            <PrimaryButton label={t('shop.seller.editShop')} icon="pencil" variant="outline" onPress={() => navigation.navigate('SellerApply', { edit: true })} style={styles.mt} />
          </>
        )}
        {farm.status === 'suspended' && <Notice tone="error" text={`${t('shop.seller.suspended')} — ${t('shop.seller.suspendedSub')}`} />}

        {approved && s && (
          <>
            <View style={styles.stats}>
              <PressableScale style={[styles.stat, styles.statHot]} onPress={() => navigation.navigate('SellerOrders', { tab: 'new' })}>
                <Text style={styles.statValueHot}>{s.new_orders}</Text>
                <Text style={styles.statLabelHot}>{t('shop.seller.dashboard.newOrders')}</Text>
              </PressableScale>
              <PressableScale style={styles.stat} onPress={() => navigation.navigate('SellerOrders', { tab: 'active' })}>
                <Text style={styles.statValue}>{s.to_ship}</Text>
                <Text style={styles.statLabel}>{t('shop.seller.dashboard.toShip')}</Text>
              </PressableScale>
              <PressableScale style={styles.stat} onPress={() => navigation.navigate('SellerOrders', { tab: 'shipped' })}>
                <Text style={styles.statValue}>{s.in_transit}</Text>
                <Text style={styles.statLabel}>{t('shop.seller.dashboard.inTransit')}</Text>
              </PressableScale>
            </View>
            <PressableScale style={styles.money} onPress={() => navigation.navigate('SellerEarnings')}>
              <View style={styles.flex}>
                <Text style={styles.moneyLabel}>{t('shop.seller.dashboard.pendingPayout')}</Text>
                <Text style={styles.moneyValue}>{formatINR(s.pending_payout)}</Text>
                <Text style={styles.moneySub}>{t('shop.seller.dashboard.sales')} {formatINR(s.total_sales)} · {t('shop.seller.dashboard.paidOut')} {formatINR(s.paid_out)}</Text>
              </View>
              <Icon name="chevron-right" size={26} color={Colors.lime} />
            </PressableScale>

            {(newOrdersQ.data?.length ?? 0) > 0 && (
              <>
                <View style={styles.sectionRow}>
                  <Text style={styles.section}>{t('shop.seller.dashboard.newOrders')}</Text>
                  <PressableScale onPress={() => navigation.navigate('SellerOrders', { tab: 'new' })} hitSlop={8}><Text style={styles.link}>{t('shop.seller.viewAll')}</Text></PressableScale>
                </View>
                {newOrdersQ.data!.slice(0, 3).map(o => (
                  <PressableScale key={o.id} style={styles.orderRow} onPress={() => navigation.navigate('SellerOrders', { tab: 'new' })}>
                    <View style={styles.newDot} />
                    <View style={styles.flex}>
                      <Text style={styles.orderTitle}>#{o.order_display_id} · {t('shop.seller.order.items', nCount(o.items.reduce((n, i) => n + i.quantity, 0)))}</Text>
                      <Text style={styles.muted}>{o.shipping_city} {o.shipping_pincode}</Text>
                    </View>
                    <Text style={styles.orderAmt}>{formatINR(o.payout_amount)}</Text>
                  </PressableScale>
                ))}
              </>
            )}

            <View style={styles.sectionRow}>
              <Text style={styles.section}>{t('shop.seller.myProducts')} {productsQ.data ? `(${productsQ.data.length})` : ''}</Text>
              <PressableScale onPress={() => navigation.navigate('SellerProductForm')} hitSlop={8}><Text style={styles.link}>+ {t('shop.seller.addProduct')}</Text></PressableScale>
            </View>
            {productsQ.isLoading && <SkeletonBox width="100%" height={80} borderRadius={Radius.md} />}
            {productsQ.data?.length === 0 && (
              <PressableScale style={styles.emptyProducts} onPress={() => navigation.navigate('SellerProductForm')}>
                <Icon name="plus-circle-outline" size={30} color={Colors.primary} />
                <Text style={styles.emptyText}>{t('shop.seller.noProducts')}</Text>
              </PressableScale>
            )}
            {productsQ.data?.map(p => {
              const stock = p.variants.reduce((n, v) => n + (v.available_quantity ?? 0), 0);
              return (
                <PressableScale key={p.id} style={styles.productRow} onPress={() => navigation.navigate('SellerProductForm', { productId: p.id })}>
                  <SmartImage uri={p.thumbnail ?? undefined} style={styles.thumb} />
                  <View style={styles.flex}>
                    <Text style={styles.orderTitle} numberOfLines={1}>{p.title}</Text>
                    <Text style={styles.muted}>{p.variants.map(v => `${v.title} ${formatINR(v.price)}`).join(' · ')}</Text>
                    <View style={styles.tags}>
                      <Text style={[styles.tag, p.status === 'published' ? styles.tagLive : styles.tagHidden]}>{p.status === 'published' ? t('shop.seller.live') : t('shop.seller.hidden')}</Text>
                      <Text style={[styles.tag, stock <= 5 ? styles.tagLow : styles.tagStock]}>{stock <= 5 ? `${t('shop.seller.lowStock')} · ${stock}` : t('shop.seller.stock', { n: stock })}</Text>
                    </View>
                  </View>
                  <Icon name="pencil-outline" size={20} color={Colors.textMuted} />
                </PressableScale>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mb: { marginBottom: 12 },
  mt: { marginTop: 12 },
  mtLg: { marginTop: 24 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  hero: { alignItems: 'center', padding: 24, borderRadius: Radius.lg, backgroundColor: Colors.primaryDark, marginBottom: 16 },
  heroEmoji: { fontSize: 56 },
  heroTitle: { fontSize: FontSize.xxl, fontWeight: '900', color: '#fff', marginTop: 8, textAlign: 'center' },
  heroSub: { fontSize: FontSize.md, color: '#D3E8DA', marginTop: 8, textAlign: 'center', lineHeight: 22 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  benefitIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  stats: { flexDirection: 'row', gap: 10, marginTop: 4 },
  stat: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, ...Shadow.sm },
  statHot: { backgroundColor: Colors.accent },
  statValue: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain },
  statLabel: { fontSize: 12, fontWeight: '700', color: Colors.textMuted, marginTop: 2 },
  statValueHot: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.primaryDark },
  statLabelHot: { fontSize: 12, fontWeight: '800', color: Colors.primaryDark, marginTop: 2 },
  money: { flexDirection: 'row', alignItems: 'center', marginTop: 12, padding: 18, borderRadius: Radius.md, backgroundColor: Colors.primaryDark },
  moneyLabel: { fontSize: FontSize.sm, color: '#B9D8C4', fontWeight: '700' },
  moneyValue: { fontSize: 32, fontWeight: '900', color: '#fff', marginTop: 2 },
  moneySub: { fontSize: 12, color: '#B9D8C4', marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 24, marginBottom: 10 },
  link: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary, marginTop: 14 },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, marginBottom: 8, ...Shadow.sm },
  newDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.accent },
  orderTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  orderAmt: { fontSize: FontSize.md, fontWeight: '900', color: Colors.success },
  muted: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  emptyProducts: { alignItems: 'center', gap: 8, padding: 24, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary },
  emptyText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.primary, textAlign: 'center' },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 12, marginBottom: 8, ...Shadow.sm },
  thumb: { width: 60, height: 60, borderRadius: 12, overflow: 'hidden' },
  tags: { flexDirection: 'row', gap: 6, marginTop: 6 },
  tag: { fontSize: 10.5, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, overflow: 'hidden' },
  tagLive: { backgroundColor: '#E3F6EA', color: Colors.success },
  tagHidden: { backgroundColor: Colors.border, color: Colors.textMuted },
  tagStock: { backgroundColor: Colors.primaryLight, color: Colors.primary },
  tagLow: { backgroundColor: '#FFF4E0', color: '#A66300' },
});
