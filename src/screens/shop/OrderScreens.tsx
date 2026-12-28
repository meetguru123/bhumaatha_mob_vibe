import React, { useState } from 'react';
import { Alert, FlatList, Linking, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { Notice, PrimaryButton, Row } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { cancelOrder, fetchOrder, fetchOrderIssues, fetchOrders, fetchProductsByIds, fetchShipments } from '../../services/shop/api';
import { Order, OrderIssue, Shipment, ShipmentStatus } from '../../services/shop/types';
import { useCart } from '../../hooks/shop/useCart';
import { formatINR, nCount } from '../../utils/money';
import { GlyphText, Glyph } from '../../components/art/Glyph';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// ── Order placed ─────────────────────────────────────────────────────────

export const OrderSuccessScreen: React.FC<NativeStackScreenProps<AppStackParams, 'OrderSuccess'>> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { orderId, displayId, total, farms } = route.params;
  return (
    <View style={[styles.successRoot, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.successBadge}><Icon name="check-bold" size={56} color={Colors.primaryDark} /></View>
      <Text style={styles.successTitle}>{t('shop.success.title')}</Text>
      <Text style={styles.successSub}>{t('shop.success.sub', { id: displayId, amount: formatINR(total) })}</Text>
      <Text style={styles.successBody}>{t('shop.success.body')}</Text>
      <View style={styles.successChip}><Icon name="barn" size={16} color={Colors.lime} /><Text style={styles.successChipText}>{t('shop.success.farms', nCount(farms))}</Text></View>
      <View style={styles.flex} />
      <PrimaryButton label={t('shop.success.track')} icon="map-marker-path" variant="sun" onPress={() => navigation.replace('OrderDetail', { orderId })} style={styles.successBtn} />
      <PrimaryButton label={t('shop.success.continue')} variant="outline" onPress={() => navigation.goBack()} style={styles.successBtn} />
    </View>
  );
};

// ── My orders ────────────────────────────────────────────────────────────

export const OrdersScreen: React.FC<NativeStackScreenProps<AppStackParams, 'Orders'>> = ({ navigation }) => {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['shop', 'orders'], queryFn: fetchOrders });

  const statusLabel = (o: Order) =>
    o.status === 'canceled' ? t('shop.orders.status.canceled')
      : o.fulfillment_status === 'delivered' ? t('shop.orders.shipment.delivered')
        : o.fulfillment_status === 'shipped' || o.fulfillment_status === 'partially_shipped' ? t('shop.orders.shipment.shipped')
          : t('shop.orders.status.pending');

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.orders.title')} onBack={() => navigation.goBack()} />
      <FlatList
        data={q.data ?? []}
        keyExtractor={o => o.id}
        contentContainerStyle={styles.listPad}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        ListEmptyComponent={q.isLoading
          ? <View>{[0, 1, 2].map(i => <SkeletonBox key={i} width="100%" height={120} borderRadius={Radius.md} style={styles.mb} />)}</View>
          : (
            <View style={styles.empty}>
              <Glyph name={q.isError ? 'offline' : 'box'} size={64} />
              <Text style={styles.emptyTitle}>{q.isError ? (q.error as Error).message : t('shop.orders.empty')}</Text>
              {!q.isError && <Text style={styles.emptySub}>{t('shop.orders.emptySub')}</Text>}
            </View>
          )}
        renderItem={({ item: o }) => (
          <PressableScale style={styles.card} onPress={() => navigation.navigate('OrderDetail', { orderId: o.id })} to={0.98}>
            <View style={styles.orderHead}>
              <View style={styles.flex}>
                <Text style={styles.orderId}>{t('shop.orders.order', { id: o.display_id })}</Text>
                <Text style={styles.muted}>{t('shop.orders.placedOn', { date: fmtDate(o.created_at) })}</Text>
              </View>
              <View style={[styles.statusPill, o.status === 'canceled' && styles.statusPillBad, o.fulfillment_status === 'delivered' && styles.statusPillGood]}>
                <Text style={[styles.statusText, o.status === 'canceled' && { color: Colors.error }, o.fulfillment_status === 'delivered' && { color: Colors.success }]}>{statusLabel(o)}</Text>
              </View>
            </View>
            <View style={styles.thumbRow}>
              {o.items.slice(0, 4).map(i => <SmartImage key={i.id} uri={i.thumbnail ?? undefined} style={styles.smallThumb} />)}
              {o.items.length > 4 && <View style={styles.moreThumb}><Text style={styles.moreText}>+{o.items.length - 4}</Text></View>}
            </View>
            <View style={styles.orderFoot}>
              <Text style={styles.muted}>{t('shop.orders.items', nCount(o.items.reduce((n, i) => n + i.quantity, 0)))}</Text>
              <View style={styles.totalCol}>
                <Text style={styles.total}>{formatINR(o.summary?.paid_total || o.total)}</Text>
                {(o.summary?.refunded_total ?? 0) > 0 && (
                  <Text style={styles.refundedSmall}>{`${t('shop.orders.refunded')} ${formatINR(o.summary!.refunded_total)}`}</Text>
                )}
              </View>
            </View>
          </PressableScale>
        )}
      />
    </View>
  );
};

// ── Order detail ─────────────────────────────────────────────────────────

const STEPS: Exclude<ShipmentStatus, 'cancelled'>[] = ['pending', 'accepted', 'packed', 'shipped', 'delivered'];

const Timeline: React.FC<{ s: Shipment }> = ({ s }) => {
  const { t } = useTranslation();
  if (s.status === 'cancelled') return <Notice tone="error" text={t('shop.orders.cancelledBy', { reason: s.cancel_reason ?? '' })} style={styles.mtSm} />;
  const at = STEPS.indexOf(s.status);
  const labels = [t('shop.orders.steps.placed'), t('shop.orders.steps.accepted'), t('shop.orders.steps.packed'), t('shop.orders.steps.shipped'), t('shop.orders.steps.delivered')];
  return (
    <View style={styles.timeline}>
      {labels.map((label, i) => (
        <View key={label} style={styles.step}>
          <View style={styles.stepTop}>
            <View style={[styles.stepLine, i === 0 && styles.hidden, i <= at && styles.stepLineOn]} />
            <View style={[styles.stepDot, i <= at && styles.stepDotOn]}>{i <= at && <Icon name="check" size={11} color="#fff" />}</View>
            <View style={[styles.stepLine, i === labels.length - 1 && styles.hidden, i < at && styles.stepLineOn]} />
          </View>
          <Text style={[styles.stepLabel, i <= at && styles.stepLabelOn]} numberOfLines={1}>{label}</Text>
        </View>
      ))}
    </View>
  );
};

const ISSUE_WINDOW_DAYS = 7;

/** Problem-report status for one package, or the "Report a problem" link while it can still be reported. */
const ShipmentIssue: React.FC<{ s: Shipment; issues: OrderIssue[]; onReport: () => void }> = ({ s, issues, onReport }) => {
  const { t } = useTranslation();
  const latest = issues[0];
  const since = s.delivered_at ?? s.shipped_at;
  const inWindow = !!since && Date.now() - new Date(since).getTime() < ISSUE_WINDOW_DAYS * 86_400_000;
  // Anything left to claim? Quantities in refunded or open reports are used up; rejected ones are not.
  const claimed = new Map<string, number>();
  issues.filter((i) => i.status !== 'rejected').forEach((i) => i.items.forEach((it) => claimed.set(it.line_item_id, (claimed.get(it.line_item_id) ?? 0) + it.quantity)));
  const leftToClaim = s.items.some((it) => it.quantity > (claimed.get(it.line_item_id) ?? 0));
  const canReport = (s.status === 'delivered' || s.status === 'shipped') && inWindow && latest?.status !== 'open' && leftToClaim;
  return (
    <>
      {latest && (
        <Notice
          tone={latest.status === 'refunded' ? 'success' : latest.status === 'open' ? 'info' : 'warn'}
          icon={latest.status === 'refunded' ? 'cash-refund' : latest.status === 'open' ? 'progress-clock' : 'information-outline'}
          text={[t(`shop.issue.status.${latest.status}`, { amount: formatINR(latest.refund_amount ?? 0) }), latest.resolution_note].filter(Boolean).join(' — ')}
          style={styles.mtSm}
        />
      )}
      {canReport && (
        <PressableScale style={styles.reportBtn} onPress={onReport} accessibilityRole="button">
          <Icon name="alert-circle-outline" size={18} color={Colors.error} />
          <Text style={styles.reportText}>{t('shop.issue.report')}</Text>
          <Icon name="chevron-right" size={18} color={Colors.textMuted} />
        </PressableScale>
      )}
    </>
  );
};

export const OrderDetailScreen: React.FC<NativeStackScreenProps<AppStackParams, 'OrderDetail'>> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { orderId } = route.params;
  const orderQ = useQuery({ queryKey: ['shop', 'order', orderId], queryFn: () => fetchOrder(orderId) });
  const shipQ = useQuery({ queryKey: ['shop', 'shipments', orderId], queryFn: () => fetchShipments(orderId) });
  const issuesQ = useQuery({ queryKey: ['shop', 'issues', orderId], queryFn: () => fetchOrderIssues(orderId) });
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const { add } = useCart();

  /** Puts every item from this order that is still in stock back in the cart. */
  const buyAgain = async () => {
    if (!order) return;
    setReordering(true);
    try {
      const products = await fetchProductsByIds([...new Set(order.items.map(i => i.product_id))]);
      let added = 0;
      for (const item of order.items) {
        const product = products.find(p => p.id === item.product_id);
        const variant = product?.variants.find(v => v.id === item.variant_id) ?? product?.variants.find(v => v.title === item.variant_title);
        if (!product || !variant?.in_stock) continue;
        const quantity = Math.min(item.quantity, variant.available_quantity ?? item.quantity);
        if (quantity < 1) continue;
        try { await add.mutateAsync({ product, variant, quantity }); added += 1; } catch { /* skip items that can't be added */ }
      }
      if (added === 0) toast.error(t('shop.reorderNone'));
      else toast.success(t('shop.reordered', nCount(added)), { label: t('shop.goToCart'), onPress: () => navigation.navigate('Cart') });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setReordering(false);
    }
  };
  const order = orderQ.data;
  const shipments = shipQ.data ?? [];

  const canCancel = order && order.status !== 'canceled' && shipments.length > 0 && shipments.every(s => s.status === 'pending' || s.status === 'accepted');

  const confirmCancel = () => {
    Alert.alert(t('shop.orders.cancelConfirm'), t('shop.orders.cancelBody'), [
      { text: t('shop.orders.cancelKeep'), style: 'cancel' },
      {
        text: t('shop.orders.cancelYes'), style: 'destructive', onPress: async () => {
          setCancelling(true);
          try {
            await cancelOrder(orderId, 'Cancelled by customer');
            toast.success(t('shop.orders.cancelled'));
            qc.invalidateQueries({ queryKey: ['shop', 'orders'] });
            await Promise.all([orderQ.refetch(), shipQ.refetch()]);
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  const refresh = () => { orderQ.refetch(); shipQ.refetch(); issuesQ.refetch(); };
  const issues = issuesQ.data ?? [];

  if (!order) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.orders.title')} onBack={() => navigation.goBack()} />
        <View style={styles.listPad}>
          {orderQ.isError ? <Notice tone="error" text={(orderQ.error as Error).message} /> : [0, 1].map(i => <SkeletonBox key={i} width="100%" height={160} borderRadius={Radius.md} style={styles.mb} />)}
        </View>
      </View>
    );
  }

  const itemById = new Map(order.items.map(i => [i.id, i]));

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.orders.order', { id: order.display_id })} subtitle={t('shop.orders.placedOn', { date: fmtDate(order.created_at) })} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.listPad, { paddingBottom: 40 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={orderQ.isRefetching || shipQ.isRefetching || issuesQ.isRefetching} onRefresh={refresh} tintColor={Colors.primary} colors={[Colors.primary]} />}>
        {order.status === 'canceled' && <Notice tone="warn" text={`${t('shop.orders.status.canceled')} · ${t('shop.orders.refundNote')}`} style={styles.mb} />}

        {shipQ.isLoading && <SkeletonBox width="100%" height={160} borderRadius={Radius.md} />}
        {shipments.map(s => (
          <View key={s.id} style={styles.card}>
            <View style={styles.orderHead}>
              <Icon name="barn" size={18} color={Colors.primary} />
              <View style={styles.flex}>
                <Text style={styles.farmName}>{s.farm.name}</Text>
                <Text style={styles.muted}>{t(`shop.orders.shipment.${s.status}`)}</Text>
              </View>
            </View>
            <Timeline s={s} />
            {(s.courier || s.tracking_number) && s.status !== 'cancelled' && (
              <View style={styles.trackBox}>
                <Icon name="truck-delivery-outline" size={20} color={Colors.primaryDark} />
                <View style={styles.flex}>
                  {!!s.courier && <Text style={styles.trackText}>{t('shop.orders.via', { courier: s.courier })}</Text>}
                  {!!s.tracking_number && <Text style={styles.trackText} selectable>{t('shop.orders.tracking', { no: s.tracking_number })}</Text>}
                </View>
                {!!s.tracking_url && (
                  <PressableScale onPress={() => Linking.openURL(s.tracking_url!)} hitSlop={8}><Text style={styles.link}>{t('shop.orders.trackShipment')}</Text></PressableScale>
                )}
              </View>
            )}
            {s.items.map(si => {
              const item = itemById.get(si.line_item_id);
              return (
                <View key={si.line_item_id} style={styles.itemRow}>
                  <SmartImage uri={si.thumbnail ?? item?.thumbnail ?? undefined} style={styles.thumb} />
                  <View style={styles.flex}>
                    <Text style={styles.itemTitle} numberOfLines={2}>{si.title}</Text>
                    <Text style={styles.muted}>{si.variant_title} × {si.quantity}</Text>
                  </View>
                  <View style={styles.itemRight}>
                    <Text style={styles.itemPrice}>{formatINR(si.unit_price * si.quantity)}</Text>
                    {s.status === 'delivered' && (
                      <PressableScale onPress={() => navigation.navigate('WriteReview', { productId: si.product_id, title: si.title, thumbnail: si.thumbnail })} hitSlop={6}>
                        <GlyphText name="star" style={styles.link}>{t('shop.orders.rate')}</GlyphText>
                      </PressableScale>
                    )}
                  </View>
                </View>
              );
            })}
            <ShipmentIssue s={s} issues={issues.filter(i => i.seller_order_id === s.id)}
              onReport={() => navigation.navigate('ReportIssue', { orderId, shipment: s, issues: issues.filter(i => i.seller_order_id === s.id) })} />
          </View>
        ))}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('shop.cart.bill')}</Text>
          <Row label={t('shop.cart.itemTotal')} value={formatINR(order.item_subtotal ?? order.item_total + order.discount_total)} />
          {order.discount_total > 0 && <Row label={t('shop.cart.discount')} value={`− ${formatINR(order.discount_total)}`} tone="green" />}
          <Row label={t('shop.cart.delivery')} value={order.shipping_total === 0 ? t('shop.cart.free') : formatINR(order.shipping_total)} tone={order.shipping_total === 0 ? 'green' : undefined} />
          <View style={styles.divider} />
          <Row label={t('shop.orders.paid')} value={formatINR(order.summary?.paid_total || order.total)} strong />
          {(order.summary?.refunded_total ?? 0) > 0 && (
            <Row label={t('shop.orders.refunded')} value={`− ${formatINR(order.summary!.refunded_total)}`} tone="green" />
          )}
        </View>

        {!!order.shipping_address && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('shop.checkout.address')}</Text>
            <Text style={styles.addr}>{order.shipping_address.first_name} {order.shipping_address.last_name}</Text>
            <Text style={styles.muted}>{[order.shipping_address.address_1, order.shipping_address.address_2, order.shipping_address.city, order.shipping_address.province, order.shipping_address.postal_code].filter(Boolean).join(', ')}</Text>
            {!!order.shipping_address.phone && <GlyphText name="phone" style={styles.muted}>{order.shipping_address.phone}</GlyphText>}
          </View>
        )}

        {order.items.length > 0 && (
          <PrimaryButton label={t('shop.buyAgainAll')} icon="cart-arrow-down" variant={order.status === 'canceled' ? 'solid' : 'outline'} onPress={buyAgain} busy={reordering} style={styles.mb} />
        )}
        {canCancel && <PrimaryButton label={t('shop.orders.cancel')} icon="close-circle-outline" variant="outline" onPress={confirmCancel} busy={cancelling} />}
        <PressableScale style={styles.help} onPress={() => Linking.openURL(`mailto:support@bhumata.in?subject=Order%20%23${order.display_id}`)}>
          <Icon name="lifebuoy" size={18} color={Colors.textMuted} />
          <Text style={styles.helpText}>{t('shop.orders.help')}</Text>
        </PressableScale>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  hidden: { opacity: 0 },
  mb: { marginBottom: 12 },
  mtSm: { marginTop: 12 },
  listPad: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 16, marginBottom: 12, ...Shadow.sm },
  cardTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginBottom: 6 },
  orderHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderId: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  muted: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2, lineHeight: 19 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: '#FFF4E0' },
  statusPillBad: { backgroundColor: '#FDE8E8' },
  statusPillGood: { backgroundColor: '#E3F6EA' },
  statusText: { fontSize: 11, fontWeight: '900', color: '#A66300' },
  thumbRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  smallThumb: { width: 52, height: 52, borderRadius: 10, overflow: 'hidden' },
  moreThumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontWeight: '900', color: Colors.primary },
  orderFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  total: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  totalCol: { alignItems: 'flex-end' },
  refundedSmall: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.success, marginTop: 2 },
  empty: { alignItems: 'center', padding: Spacing.xl, marginTop: 40 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 10, textAlign: 'center' },
  emptySub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 6, textAlign: 'center' },
  farmName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  timeline: { flexDirection: 'row', marginTop: 16, marginBottom: 6 },
  step: { flex: 1, alignItems: 'center' },
  stepTop: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  stepLine: { flex: 1, height: 3, backgroundColor: Colors.border },
  stepLineOn: { backgroundColor: Colors.success },
  stepDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  stepDotOn: { backgroundColor: Colors.success },
  stepLabel: { fontSize: 10.5, color: Colors.textMuted, marginTop: 6, fontWeight: '700' },
  stepLabelOn: { color: Colors.textMain },
  trackBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radius.sm, backgroundColor: Colors.primaryLight, marginTop: 12 },
  trackText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.primaryDark },
  link: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  thumb: { width: 52, height: 52, borderRadius: 10, overflow: 'hidden' },
  itemTitle: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  itemRight: { alignItems: 'flex-end', gap: 6 },
  itemPrice: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.textMain },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
  addr: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  reportBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  reportText: { flex: 1, fontSize: FontSize.sm, fontWeight: '800', color: Colors.error },
  help: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, marginTop: 8 },
  helpText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '700' },
  successRoot: { flex: 1, backgroundColor: Colors.primaryDark, alignItems: 'center', paddingHorizontal: Spacing.lg },
  successBadge: { width: 112, height: 112, borderRadius: 56, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: FontSize.xxxl, fontWeight: '900', color: '#fff', marginTop: 24, textAlign: 'center' },
  successSub: { fontSize: FontSize.lg, color: Colors.lime, fontWeight: '800', marginTop: 8 },
  successBody: { fontSize: FontSize.md, color: '#D3E8DA', textAlign: 'center', marginTop: 16, lineHeight: 23 },
  successChip: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.1)' },
  successChipText: { color: '#fff', fontWeight: '700', fontSize: FontSize.sm },
  successBtn: { alignSelf: 'stretch', marginTop: 12 },
});
