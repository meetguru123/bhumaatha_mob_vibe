import React from 'react';
import { Dimensions, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ProductTile } from '../../components/shop/ProductTile';
import { PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchProductsByIds } from '../../services/shop/api';
import { useWishlist } from '../../hooks/shop/useWishlist';
import { Glyph } from '../../components/art/Glyph';

/** Two tiles per row; fixed width so a lone last tile doesn't stretch across the row. */
const TILE_W = (Dimensions.get('window').width - Spacing.lg * 2 - 12) / 2;

/** Saved products, with live price and stock and one-tap add to cart. */
export const WishlistScreen: React.FC<NativeStackScreenProps<AppStackParams, 'Wishlist'>> = ({ navigation }) => {
  const { t } = useTranslation();
  const { ids, isLoading: idsLoading, signedIn } = useWishlist();
  // Keyed on the saved set so un-hearting removes the tile right away.
  const q = useQuery({ queryKey: ['shop', 'wishlistProducts', ids], queryFn: () => fetchProductsByIds(ids), enabled: ids.length > 0, placeholderData: prev => prev });
  const products = (q.data ?? []).filter(p => ids.includes(p.id));
  const loading = idsLoading || (ids.length > 0 && q.isLoading);
  const openProduct = (handle: string) =>
    navigation.navigate('Tabs', { screen: 'Marketplace', params: { screen: 'ProductDetail', params: { handle } } });

  return (
    <View style={styles.root}>
      <TopBar title={t('shop.wishlist.title')} onBack={() => navigation.goBack()} />
      <FlatList
        data={products}
        numColumns={2}
        keyExtractor={x => x.id}
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => <ProductTile index={index} product={item} width={TILE_W} onPress={() => openProduct(item.handle)} onAddError={m => toast.error(m)} />}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
        ListEmptyComponent={loading
          ? <View style={styles.skel}>{[0, 1, 2, 3].map(i => <SkeletonBox key={i} width="48%" height={280} borderRadius={Radius.md} />)}</View>
          : (
            <View style={styles.empty}>
              <Glyph name="heart" size={64} />
              <Text style={styles.emptyTitle}>{signedIn ? t('shop.wishlist.empty') : t('shop.wishlist.signIn')}</Text>
              <Text style={styles.emptySub}>{t('shop.wishlist.emptySub')}</Text>
              <PrimaryButton label={t('shop.cart.startShopping')} onPress={() => navigation.navigate('Tabs', { screen: 'Marketplace', params: { screen: 'MarketplaceScreen' } })} style={styles.cta} />
            </View>
          )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingTop: 8, paddingBottom: 40 },
  row: { gap: 12, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  skel: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: Spacing.lg },
  empty: { alignItems: 'center', padding: Spacing.xl, marginTop: 40 },
  emptyEmoji: { fontSize: 52, color: '#E0245E' },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain, marginTop: 10, textAlign: 'center' },
  emptySub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 6, textAlign: 'center' },
  cta: { marginTop: 20, alignSelf: 'stretch' },
});
