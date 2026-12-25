import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SmartImage } from '../common/SmartImage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Product } from '../../types';
import { PressableScale } from '../common/PressableScale';

interface Props {
  product: Product;
  onPress: () => void;
  compact?: boolean;
}

/** Shows a real price, or "price on request" — never a misleading ₹0. Tapping opens details (no fake cart). */
export const ProductCard: React.FC<Props> = ({ product, onPress, compact = false }) => {
  const { t } = useTranslation();
  const price = product.price != null && product.price > 0
    ? <Text style={styles.price}>₹{product.price}{!!product.unit && <Text style={styles.unit}>/{product.unit}</Text>}</Text>
    : <Text style={styles.onRequest}>{t('marketplace.priceOnRequest')}</Text>;

  const image = product.images[0]
    ? <SmartImage uri={product.images[0]} style={compact ? styles.compactImage : styles.image} />
    : <View style={[compact ? styles.compactImage : styles.image, styles.placeholder]}><Text style={styles.placeholderEmoji}>🧺</Text></View>;

  if (compact) {
    return (
      <PressableScale style={styles.compactCard} onPress={onPress}>
        {image}
        <View style={styles.compactBody}>
          <Text style={styles.compactName} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.farm} numberOfLines={1}>{product.farmName}</Text>
          <View style={styles.footer}>{price}</View>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale style={styles.card} onPress={onPress} to={0.98}>
      {image}
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.farm} numberOfLines={1}>🌿 {product.farmName}</Text>
        <View style={styles.footerRow}>
          {price}
          <View style={styles.go}><Icon name="chevron-right" size={20} color={Colors.primaryDark} /></View>
        </View>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden', marginBottom: Spacing.md, ...Shadow.sm },
  image: { width: 120, height: 120 },
  placeholder: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  placeholderEmoji: { fontSize: 34 },
  content: { flex: 1, padding: 14, justifyContent: 'space-between' },
  name: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain },
  farm: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  price: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primary },
  unit: { fontSize: FontSize.sm, fontWeight: '500', color: Colors.textMuted },
  onRequest: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.secondary },
  go: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  compactCard: { width: 160, backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.sm },
  compactImage: { width: '100%', height: 120 },
  compactBody: { padding: 12 },
  compactName: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  footer: { marginTop: 8 },
});
