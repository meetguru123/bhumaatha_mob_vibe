import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Shadow } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { SmartImage } from '../common/SmartImage';
import { ShopProduct } from '../../services/shop/types';
import { useCart } from '../../hooks/shop/useCart';
import { sizedImage } from '../../utils/money';
import { PriceTag, QtyStepper, Stars } from './ShopKit';
import { WishHeart } from './WishHeart';
import { FadeIn } from '../common/FadeIn';

type Props = {
  /** position in a list: fades the tile in */
  index?: number;
  product: ShopProduct;
  onPress: () => void;
  width?: number;
  onAddError?: (message: string) => void;
};

/**
 * Grid / rail card. "Add" puts the cheapest in-stock size straight into the cart;
 * once added it becomes a quantity stepper, like every good grocery app.
 */
export const ProductTile: React.FC<Props> = ({ product, onPress, width, onAddError, index }) => {
  const { t } = useTranslation();
  const { add, setQty, lineOf } = useCart();
  const [busy, setBusy] = useState(false);
  const variant = product.variants.find(v => v.in_stock) ?? product.variants[0];
  const line = variant ? lineOf(variant.id) : undefined;
  const multiSize = product.variants.length > 1;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); } catch (e) { onAddError?.((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <FadeIn index={index ?? 99} style={width ? { width } : styles.flex}>
    <PressableScale onPress={onPress} style={[styles.card, width ? { width } : styles.flex]} to={0.97} accessibilityLabel={product.title}>
      <View style={styles.imageWrap}>
        <SmartImage uri={sizedImage(product.thumbnail, 360)} style={styles.image} />
        {product.discount_percent > 0 && product.in_stock && (
          <View style={styles.offBadge}><Text style={styles.offText}>{t('shop.off', { n: product.discount_percent })}</Text></View>
        )}
        {!product.in_stock && (
          <View style={styles.soldOut}><Text style={styles.soldOutText}>{t('shop.outOfStock')}</Text></View>
        )}
        <WishHeart productId={product.id} size={16} quiet style={styles.heart} />
      </View>
      <View style={styles.body}>
        {!!product.farm && (
          <View style={styles.farmRow}>
            <Icon name="sprout" size={12} color={Colors.primary} />
            <Text style={styles.farm} numberOfLines={1}>{product.farm.name}</Text>
          </View>
        )}
        <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
        <Text style={styles.size} numberOfLines={1}>{multiSize ? `${variant?.title} · +${product.variants.length - 1}` : variant?.title}</Text>
        {product.rating.count > 0 && <Stars value={product.rating.average} count={product.rating.count} size={12} />}
        <View style={styles.bottom}>
          <PriceTag price={variant?.price ?? product.price_from} mrp={variant?.mrp} size="sm" style={styles.flex} />
        </View>
        {product.in_stock && variant && (
          line ? (
            <QtyStepper compact value={line.quantity} max={variant.available_quantity} busy={busy}
              onChange={n => run(() => setQty.mutateAsync({ lineId: line.id, quantity: n }))} />
          ) : (
            <PressableScale style={styles.addBtn} disabled={busy}
              onPress={() => (multiSize ? onPress() : run(() => add.mutateAsync({ product, variant, quantity: 1 })))}
              accessibilityLabel={t('shop.addToCart')}>
              {busy ? <Icon name="loading" size={16} color={Colors.primary} /> : <Icon name="plus" size={16} color={Colors.primary} />}
              <Text style={styles.addText}>{multiSize ? t('shop.chooseSize') : t('shop.add')}</Text>
            </PressableScale>
          )
        )}
      </View>
    </PressableScale>
    </FadeIn>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  imageWrap: { aspectRatio: 1, backgroundColor: Colors.primaryLight },
  image: { width: '100%', height: '100%' },
  heart: { position: 'absolute', top: 6, right: 6 },
  offBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: Colors.success, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  offText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  soldOut: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.65)', alignItems: 'center', justifyContent: 'center' },
  soldOutText: { backgroundColor: Colors.textMain, color: '#fff', fontSize: 11, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
  body: { padding: 10, gap: 4 },
  farmRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  farm: { flex: 1, fontSize: 11, color: Colors.primary, fontWeight: '700' },
  title: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, lineHeight: 18, minHeight: 36 },
  size: { fontSize: 12, color: Colors.textMuted },
  bottom: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  addBtn: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', height: 36, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: Colors.primaryLight, marginTop: 4 },
  addText: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primary },
});
