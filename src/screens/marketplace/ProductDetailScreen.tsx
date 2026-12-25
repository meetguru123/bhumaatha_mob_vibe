import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { fetchProductById } from '../../services/api/marketplace';
import { DetailHero } from '../../components/common/DetailHero';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { shareText } from '../../lib/contact';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'ProductDetail'>;

export const ProductDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { productId } = route.params;
  const { t } = useTranslation();
  const { data: product, isLoading } = useQuery({ queryKey: ['product', productId], queryFn: () => fetchProductById(productId) });

  if (isLoading) return <DetailSkeleton />;
  if (!product) return <NotFound label={t('marketplace.title')} onBack={() => navigation.goBack()} />;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <DetailHero
          images={product.images}
          height={360}
          onBack={() => navigation.goBack()}
          onShare={() => shareText(`${product.name} — ${t('marketplace.store')} · BHUMATA 🌿`)}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>
            {product.price != null && product.price > 0 ? `₹${product.price}${product.unit ? `/${product.unit}` : ''}` : t('marketplace.priceOnRequest')}
          </Text>
          <View style={styles.seller}>
            <Icon name="storefront-outline" size={18} color={Colors.primary} />
            <Text style={styles.sellerText}>{product.farmName}</Text>
          </View>
          {!!product.description && <Text style={styles.description}>{product.description}</Text>}
          <View style={styles.note}>
            <Icon name="information-outline" size={20} color={Colors.primaryDark} />
            <Text style={styles.noteText}>{t('marketplace.sellerSoon')}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 48 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  name: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.8 },
  price: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.secondary, marginTop: 6 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  sellerText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textSecondary },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25, marginTop: 18 },
  note: { flexDirection: 'row', gap: 10, marginTop: 24, padding: 16, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  noteText: { flex: 1, fontSize: FontSize.sm, color: Colors.primaryDark, lineHeight: 20 },
});
