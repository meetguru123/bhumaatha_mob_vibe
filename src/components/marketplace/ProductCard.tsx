import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Product } from '../../types';

interface Props {
  product: Product;
  onPress: () => void;
  compact?: boolean;
}

export const ProductCard: React.FC<Props> = ({ product, onPress, compact = false }) => {
  if (compact) {
    return (
      <TouchableOpacity style={styles.compactCard} onPress={onPress} activeOpacity={0.9}>
        {product.images[0] ? (
          <Image source={{ uri: product.images[0] }} style={styles.compactImage} resizeMode="cover" />
        ) : (
          <View style={[styles.compactImage, styles.placeholder]}>
            <Text style={{ fontSize: 28 }}>🛒</Text>
          </View>
        )}
        <View style={styles.compactBody}>
          <Text style={styles.compactName} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.compactFarm} numberOfLines={1}>{product.farmName}</Text>
          <View style={styles.compactFooter}>
            <Text style={styles.price}>₹{product.price}<Text style={styles.unit}>/{product.unit}</Text></Text>
            <TouchableOpacity style={styles.addBtn} onPress={onPress}>
              <Icon name="plus" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          {!product.inStock && (
            <Text style={styles.outOfStock}>Out of stock</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {product.images[0] ? (
        <Image source={{ uri: product.images[0] }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Text style={{ fontSize: 32 }}>🛒</Text>
        </View>
      )}
      <View style={styles.content}>
        <View>
          <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.farm} numberOfLines={1}>{product.farmName}</Text>
          {product.distance && (
            <View style={styles.distRow}>
              <Icon name="map-marker-outline" size={12} color={Colors.textMuted} />
              <Text style={styles.distance}>{product.distance} km away</Text>
            </View>
          )}
        </View>
        <View style={styles.footer}>
          <View>
            <Text style={styles.priceLabel}>Price</Text>
            <Text style={styles.price}>₹{product.price}<Text style={styles.unit}>/{product.unit}</Text></Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, !product.inStock && styles.addBtnDisabled]}
            onPress={onPress}
            disabled={!product.inStock}>
            <Icon name="plus" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
    ...Shadow.sm,
    flexDirection: 'row',
  },
  image: { width: 110, height: 120 },
  placeholder: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, padding: Spacing.md, justifyContent: 'space-between' },
  name: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain, lineHeight: 20 },
  farm: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2, marginBottom: 4 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  distance: { fontSize: FontSize.xs, color: Colors.textMuted },
  footer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  priceLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },
  price: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.primary },
  unit: { fontSize: FontSize.xs, fontWeight: '400', color: Colors.textMuted },
  addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryBright, alignItems: 'center', justifyContent: 'center' },
  addBtnDisabled: { backgroundColor: Colors.textMuted },
  outOfStock: { fontSize: FontSize.xs, color: Colors.error, fontWeight: '600', marginTop: 2 },

  compactCard: {
    width: 160,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  compactImage: { width: '100%', height: 120 },
  compactBody: { padding: 10 },
  compactName: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, lineHeight: 18 },
  compactFarm: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2, marginBottom: 6 },
  compactFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
