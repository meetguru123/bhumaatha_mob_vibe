import React from 'react';
import {
  View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, FlatList, StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Badge } from '../../components/common/Badge';
import { fetchProductById } from '../../services/api/marketplace';
import { SkeletonCard } from '../../components/common/SkeletonCard';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'ProductDetail'>;

export const ProductDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { productId } = route.params;
  const { t } = useTranslation();
  const { data: product, isLoading } = useQuery({ queryKey: ['product', productId], queryFn: () => fetchProductById(productId) });

  if (isLoading) return <View style={styles.flex}><SkeletonCard /></View>;
  if (!product) return <View style={styles.flex}><Text>Product not found</Text></View>;

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrapper}>
          <Image source={{ uri: product.images[0] }} style={styles.hero} resizeMode="cover" />
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.name}>{product.name}</Text>
            <Text style={styles.price}>₹{product.price}/{product.unit}</Text>
          </View>
          <Text style={styles.farm}>🌿 {product.farmName}</Text>
          <Text style={styles.location}>📍 {product.location}</Text>
          {product.distance && <Text style={styles.distance}>{product.distance} km away</Text>}

          <View style={styles.badgeRow}>
            <Badge
              label={product.inStock ? t('marketplace.inStock') : t('marketplace.outOfStock')}
              color={product.inStock ? '#E8F5E9' : '#FFEBEE'}
              textColor={product.inStock ? Colors.success : Colors.error}
            />
          </View>

          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{product.description}</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.chatBtn}>
          <Icon name="chat-outline" size={20} color={Colors.primary} />
          <Text style={styles.chatText}>{t('marketplace.contactSeller')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  heroWrapper: { position: 'relative' },
  hero: { width: '100%', height: 280 },
  backBtn: { position: 'absolute', top: 48, left: 16, backgroundColor: 'rgba(0,0,0,0.4)', width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 18 },
  body: { padding: Spacing.lg },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  name: { flex: 1, fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginRight: 8 },
  price: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.primary },
  farm: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  location: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  distance: { fontSize: FontSize.xs, color: Colors.primary, marginTop: 2 },
  badgeRow: { marginTop: Spacing.sm },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  description: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24 },
  footer: { padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface },
  chatBtn: { backgroundColor: Colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16, borderRadius: Radius.md, gap: 8 },
  chatText: { color: '#fff', fontWeight: '700', fontSize: FontSize.lg },
});
