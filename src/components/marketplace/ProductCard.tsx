import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Product } from '../../types';
import { Badge } from '../common/Badge';

interface Props {
  product: Product;
  onPress: () => void;
}

export const ProductCard: React.FC<Props> = ({ product, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
    {product.images[0] ? (
      <Image source={{ uri: product.images[0] }} style={styles.image} resizeMode="cover" />
    ) : (
      <View style={[styles.image, styles.placeholder]}>
        <Text style={{ fontSize: 32 }}>🛒</Text>
      </View>
    )}
    <View style={styles.content}>
      <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
      <Text style={styles.farm} numberOfLines={1}>{product.farmName}</Text>
      <View style={styles.footer}>
        <Text style={styles.price}>₹{product.price}/{product.unit}</Text>
        <Badge
          label={product.inStock ? 'In Stock' : 'Out of Stock'}
          color={product.inStock ? '#E8F5E9' : '#FFEBEE'}
          textColor={product.inStock ? Colors.success : Colors.error}
          size="sm"
        />
      </View>
      {product.distance && (
        <Text style={styles.distance}>📍 {product.distance} km</Text>
      )}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadow.sm,
    flexDirection: 'row',
  },
  image: { width: 110, height: 110 },
  placeholder: { backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, padding: Spacing.md, justifyContent: 'space-between' },
  name: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain, lineHeight: 20 },
  farm: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  price: { fontSize: FontSize.md, fontWeight: '700', color: Colors.primary },
  distance: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4 },
});
