import React, { useMemo, useState } from 'react';
import { Dimensions, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useInfiniteQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { ProductTile } from '../../components/shop/ProductTile';
import { CartButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchCatalog } from '../../services/shop/api';
import { SortKey } from '../../services/shop/types';
import { useCart } from '../../hooks/shop/useCart';
import { Glyph } from '../../components/art/Glyph';

/** Two tiles per row; fixed width so a lone last tile doesn't stretch across the row. */
const TILE_W = (Dimensions.get('window').width - Spacing.lg * 2 - 12) / 2;

type Props = NativeStackScreenProps<MarketplaceTabParams, 'ProductList'>;
const SORTS: SortKey[] = ['newest', 'discount', 'price_asc', 'price_desc', 'rating'];

export const ProductListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const { count } = useCart();
  const p = route.params ?? {};
  const [sort, setSort] = useState<SortKey>(p.sort ?? 'newest');
  const [inStock, setInStock] = useState(false);

  const q = useInfiniteQuery({
    queryKey: ['shop', 'list', p.category, p.farm, p.q, sort, inStock],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchCatalog({ category: p.category, farm: p.farm, q: p.q, sort, in_stock: inStock || undefined, limit: 20, offset: pageParam }),
    getNextPageParam: last => (last.offset + last.limit < last.count ? last.offset + last.limit : undefined),
  });
  const products = useMemo(() => q.data?.pages.flatMap(x => x.products) ?? [], [q.data]);
  const total = q.data?.pages[0]?.count;

  return (
    <View style={styles.root}>
      <TopBar
        title={p.title ?? (p.q ? `"${p.q}"` : t('shop.allProducts'))}
        subtitle={total !== undefined ? t('shop.products', { count: total }) : undefined}
        onBack={() => navigation.goBack()}
        right={<CartButton count={count} onPress={() => appNav.navigate('Cart')} />}
      />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <PressableScale onPress={() => setInStock(v => !v)} style={[styles.chip, inStock && styles.chipOn]} accessibilityRole="checkbox" accessibilityState={{ checked: inStock }}>
            <Icon name={inStock ? 'check' : 'package-variant'} size={15} color={inStock ? '#fff' : Colors.primary} />
            <Text style={[styles.chipText, inStock && styles.chipTextOn]}>{t('shop.inStockOnly')}</Text>
          </PressableScale>
          {SORTS.map(s => (
            <PressableScale key={s} onPress={() => setSort(s)} style={[styles.chip, sort === s && styles.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: sort === s }}>
              <Text style={[styles.chipText, sort === s && styles.chipTextOn]}>{t(`shop.sort.${s}`)}</Text>
            </PressableScale>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={products}
        numColumns={2}
        keyExtractor={x => x.id}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => (
          <ProductTile index={index} product={item} width={TILE_W} onPress={() => navigation.navigate('ProductDetail', { handle: item.handle })} onAddError={m => toast.error(m)} />
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} colors={[Colors.primary]} />}
        contentContainerStyle={styles.content}
        ListEmptyComponent={q.isLoading
          ? <View style={styles.skel}>{[0, 1, 2, 3].map(i => <SkeletonBox key={i} width="48%" height={280} borderRadius={Radius.md} />)}</View>
          : (
            <View style={styles.empty}>
              <Glyph name={q.isError ? 'offline' : p.q ? 'search' : 'sprout'} size={64} />
              <Text style={styles.emptyTitle}>{q.isError ? (q.error as Error).message : p.q ? t('shop.noResults', { q: p.q }) : t('shop.emptyCategory')}</Text>
              {!!p.q && !q.isError && <Text style={styles.emptySub}>{t('shop.noResultsSub')}</Text>}
            </View>
          )}
        ListFooterComponent={q.isFetchingNextPage ? <Text style={styles.more}>{t('shop.loadMore')}</Text> : null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  chips: { paddingHorizontal: Spacing.lg, gap: 8, paddingBottom: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  chipText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  chipTextOn: { color: '#fff' },
  content: { paddingBottom: 40 },
  row: { gap: 12, paddingHorizontal: Spacing.lg, marginBottom: 12 },
  skel: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: Spacing.lg },
  empty: { alignItems: 'center', padding: Spacing.xl, marginTop: 30 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain, marginTop: 10, textAlign: 'center' },
  emptySub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 6, textAlign: 'center' },
  more: { textAlign: 'center', color: Colors.textMuted, padding: 16 },
});
