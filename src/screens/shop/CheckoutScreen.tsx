import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { BottomBar, Notice, PrimaryButton, Row } from '../../components/shop/ShopKit';
import { useCart } from '../../hooks/shop/useCart';
import {
  completeCart, fetchAddresses, fetchMe, fetchPaymentProviders, fetchShippingOptions, setShippingMethod, startPayment, updateCart,
} from '../../services/shop/api';
import { Address, Cart } from '../../services/shop/types';
import { payWithRazorpay } from '../../lib/razorpay';
import { useShopStore } from '../../store/useShopStore';
import { RAZORPAY_PROVIDER_ID, TEST_PAYMENT_PROVIDER_ID } from '../../config/store';
import { formatINR, nCount } from '../../utils/money';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'Checkout'>;

const toCartAddress = (a: Address): Address => ({
  first_name: a.first_name, last_name: a.last_name ?? '', address_1: a.address_1, address_2: a.address_2 ?? '',
  city: a.city, province: a.province ?? '', postal_code: a.postal_code, country_code: 'in', phone: a.phone ?? '',
});

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

export const CheckoutScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { cart, put } = useCart();
  const setCartId = useShopStore(s => s.setCartId);

  const meQ = useQuery({ queryKey: ['shop', 'me'], queryFn: fetchMe });
  const addressesQ = useQuery({ queryKey: ['shop', 'addresses'], queryFn: fetchAddresses });
  const providersQ = useQuery({ queryKey: ['shop', 'providers'], queryFn: fetchPaymentProviders });
  const [preparing, setPreparing] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [phase, setPhase] = useState<null | 'paying' | 'verifying' | 'placing'>(null);
  const [error, setError] = useState<string | null>(null);

  const addresses = useMemo(() => addressesQ.data ?? [], [addressesQ.data]);
  const selected = useMemo(() => {
    const onCart = cart?.shipping_address;
    if (onCart?.address_1) return onCart;
    return addresses.find(a => a.is_default_shipping) ?? addresses[0] ?? null;
  }, [cart?.shipping_address, addresses]);

  const provider = providersQ.data?.includes(RAZORPAY_PROVIDER_ID) ? RAZORPAY_PROVIDER_ID : TEST_PAYMENT_PROVIDER_ID;

  // Put the address + email + delivery option on the cart so totals are final before paying.
  useEffect(() => {
    if (!cart || !selected || !meQ.data) return;
    const sameAddress = cart.shipping_address?.address_1 === selected.address_1 && cart.shipping_address?.postal_code === selected.postal_code;
    if (sameAddress && cart.shipping_methods?.length && cart.email) return;
    let cancelled = false;
    (async () => {
      setPreparing(true);
      setPrepError(null);
      try {
        let updated: Cart = await updateCart(cart.id, { email: meQ.data.email, shipping_address: toCartAddress(selected), billing_address: toCartAddress(selected) });
        const options = await fetchShippingOptions(cart.id);
        if (!options.length) throw new Error(t('shop.notServiceable'));
        updated = await setShippingMethod(cart.id, options[0].id);
        if (!cancelled) put(updated);
      } catch (e) {
        if (!cancelled) setPrepError((e as Error).message);
      } finally {
        if (!cancelled) setPreparing(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.id, selected?.address_1, selected?.postal_code, meQ.data?.email]);

  const finish = (order: { id: string; display_id: number; total: number }) => {
    const farms = new Set((cart?.items ?? []).map(i => i.metadata?.farm_id ?? 'bhumata')).size;
    setCartId(null);
    qc.removeQueries({ queryKey: ['cart'] });
    qc.invalidateQueries({ queryKey: ['shop', 'orders'] });
    qc.invalidateQueries({ queryKey: ['shop', 'all'] });
    qc.invalidateQueries({ queryKey: ['badgeStats'] });
    navigation.reset({
      index: 1,
      routes: [{ name: 'Tabs', params: { screen: 'Marketplace', params: { screen: 'MarketplaceScreen' } } }, { name: 'OrderSuccess', params: { orderId: order.id, displayId: order.display_id, total: order.total, farms } }],
    });
  };

  /** Completes the cart; Razorpay can take a moment to report the payment, so retry briefly. */
  const placeOrder = async (cartId: string) => {
    setPhase('placing');
    let lastError = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await completeCart(cartId);
      if (res.type === 'order') return finish(res.order);
      lastError = res.error?.message ?? '';
      await sleep(2000);
    }
    throw new Error(lastError || t('shop.checkout.notConfirmed'));
  };

  const pay = async () => {
    if (!cart || !selected) return;
    setError(null);
    try {
      setPhase('paying');
      const session = await startPayment(cart, provider);
      if (provider === RAZORPAY_PROVIDER_ID) {
        const res = await payWithRazorpay(
          session,
          { name: `${selected.first_name} ${selected.last_name ?? ''}`.trim(), email: meQ.data?.email, contact: selected.phone ?? meQ.data?.phone ?? '' },
          t('shop.checkout.items', nCount(cart.items.reduce((n, i) => n + i.quantity, 0))),
        );
        if (!res.ok) {
          setPhase(null);
          setError(res.cancelled ? t('shop.checkout.cancelled') : `${t('shop.checkout.failed')}: ${res.message}`);
          return;
        }
        setPhase('verifying');
      }
      await placeOrder(cart.id);
    } catch (e) {
      setPhase(null);
      setError((e as Error).message);
    }
  };

  if (!cart) {
    return (
      <View style={styles.root}>
        <TopBar title={t('shop.checkout.title')} onBack={() => navigation.goBack()} />
        <ActivityIndicator color={Colors.primary} style={styles.mt} />
      </View>
    );
  }

  const ready = !!selected && !preparing && !prepError && !!cart.shipping_methods?.length;
  const count = cart.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.checkout.title')} subtitle={t('shop.checkout.items', nCount(count))} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 130 + insets.bottom }]}>
        <Text style={styles.section}>{t('shop.checkout.address')}</Text>
        {addressesQ.isLoading ? (
          <ActivityIndicator color={Colors.primary} />
        ) : selected ? (
          <View style={styles.card}>
            <View style={styles.addrHead}>
              <Icon name="home-map-marker" size={22} color={Colors.primary} />
              <Text style={styles.addrName}>{selected.first_name} {selected.last_name}</Text>
              <PressableScale onPress={() => navigation.navigate('AddressForm', { useForCart: true })} hitSlop={8}>
                <Text style={styles.link}>{t('shop.checkout.changeAddress')}</Text>
              </PressableScale>
            </View>
            <Text style={styles.addrText}>{[selected.address_1, selected.address_2, selected.city, selected.province, selected.postal_code].filter(Boolean).join(', ')}</Text>
            {!!selected.phone && <GlyphText name="phone" style={styles.addrText}>{selected.phone}</GlyphText>}
          </View>
        ) : (
          <PressableScale style={[styles.card, styles.addCard]} onPress={() => navigation.navigate('AddressForm', { useForCart: true })}>
            <Icon name="map-marker-plus-outline" size={24} color={Colors.primary} />
            <Text style={styles.addText}>{t('shop.checkout.noAddress')}</Text>
            <Icon name="chevron-right" size={22} color={Colors.primary} />
          </PressableScale>
        )}

        <Text style={styles.section}>{t('shop.checkout.deliveryOption')}</Text>
        <View style={styles.card}>
          {preparing ? <ActivityIndicator color={Colors.primary} /> : prepError ? <Notice tone="error" text={prepError} /> : cart.shipping_methods?.[0] ? (
            <View style={styles.addrHead}>
              <Icon name="truck-fast-outline" size={22} color={Colors.primary} />
              <View style={styles.flex}>
                <Text style={styles.addrName}>{cart.shipping_methods[0].name}</Text>
                <Text style={styles.addrText}>{t('shop.cart.farmsCount', nCount(new Set(cart.items.map(i => i.metadata?.farm_id ?? 'bhumata')).size))}</Text>
              </View>
              <Text style={[styles.addrName, cart.shipping_total === 0 && { color: Colors.success }]}>{cart.shipping_total === 0 ? t('shop.cart.free') : formatINR(cart.shipping_total)}</Text>
            </View>
          ) : <Text style={styles.addrText}>{t('shop.checkout.noAddress')}</Text>}
        </View>

        <Text style={styles.section}>{t('shop.checkout.items', nCount(count))}</Text>
        <View style={styles.card}>
          {cart.items.map(i => (
            <View key={i.id} style={styles.item}>
              <SmartImage uri={i.thumbnail ?? undefined} style={styles.thumb} />
              <View style={styles.flex}>
                <Text style={styles.itemTitle} numberOfLines={1}>{i.product_title ?? i.title}</Text>
                <Text style={styles.addrText}>{i.variant_title} × {i.quantity} · {i.metadata?.farm_name}</Text>
              </View>
              <Text style={styles.itemPrice}>{formatINR(i.unit_price * i.quantity)}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>{t('shop.cart.bill')}</Text>
        <View style={styles.card}>
          <Row label={t('shop.cart.itemTotal')} value={formatINR(cart.item_subtotal ?? cart.item_total)} />
          {cart.discount_total > 0 && <Row label={t('shop.cart.discount')} value={`− ${formatINR(cart.discount_total)}`} tone="green" />}
          <Row label={t('shop.cart.delivery')} value={cart.shipping_methods?.length ? (cart.shipping_total === 0 ? t('shop.cart.free') : formatINR(cart.shipping_total)) : '—'} tone={cart.shipping_total === 0 ? 'green' : undefined} />
          <View style={styles.divider} />
          <Row label={t('shop.cart.toPay')} value={formatINR(cart.total)} strong />
          <Text style={styles.tax}>{t('shop.inclTaxes')}</Text>
        </View>

        <Text style={styles.section}>{t('shop.checkout.payment')}</Text>
        <View style={styles.card}>
          <View style={styles.addrHead}>
            <Icon name={provider === RAZORPAY_PROVIDER_ID ? 'shield-lock-outline' : 'flask-outline'} size={22} color={Colors.primary} />
            <Text style={[styles.addrText, styles.flex]}>{provider === RAZORPAY_PROVIDER_ID ? t('shop.checkout.payWith') : t('shop.checkout.testMode')}</Text>
          </View>
          {provider === RAZORPAY_PROVIDER_ID && (
            <View style={styles.methods}>{['UPI', 'Cards', 'Netbanking', 'Wallets'].map(m => <Text key={m} style={styles.method}>{m}</Text>)}</View>
          )}
        </View>
        {!!error && <Notice tone="error" text={error} style={styles.mt} />}
        <GlyphText name="lock" style={styles.fine}>{t('shop.checkout.secure')}</GlyphText>
        <Text style={styles.fine}>{t('shop.checkout.agree')}</Text>
      </ScrollView>

      <BottomBar bottomInset={insets.bottom}>
        <View style={styles.flex}>
          <Text style={styles.payLabel}>{t('shop.cart.toPay')}</Text>
          <Text style={styles.payValue}>{formatINR(cart.total)}</Text>
        </View>
        <PrimaryButton label={t('shop.checkout.pay', { amount: formatINR(cart.total) })} icon="lock" onPress={pay} disabled={!ready} busy={!!phase} style={styles.payBtn} />
      </BottomBar>

      <Modal visible={phase === 'verifying' || phase === 'placing'} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.overlay}>
          <View style={styles.overlayCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.overlayText}>{phase === 'verifying' ? t('shop.checkout.verifying') : t('shop.checkout.placing')}</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 14 },
  section: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 20, marginBottom: 10 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 16, ...Shadow.sm },
  addCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed' },
  addText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
  addrHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  addrName: { flex: 1, fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  addrText: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20, marginTop: 4 },
  link: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  thumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden' },
  itemTitle: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain },
  itemPrice: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.textMain },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
  tax: { fontSize: 12, color: Colors.textMuted, textAlign: 'right' },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  method: { fontSize: 11, fontWeight: '800', color: Colors.primaryDark, backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, overflow: 'hidden' },
  fine: { fontSize: 12, color: Colors.textMuted, marginTop: 12, lineHeight: 18 },
  payLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '700' },
  payValue: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain },
  payBtn: { flex: 1.6 },
  overlay: { flex: 1, backgroundColor: 'rgba(6,24,16,0.55)', alignItems: 'center', justifyContent: 'center' },
  overlayCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 28, alignItems: 'center', gap: 14, width: '78%' },
  overlayText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, textAlign: 'center' },
});
