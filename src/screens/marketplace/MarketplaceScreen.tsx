import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar, TextInput,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { ProductCard } from '../../components/marketplace/ProductCard';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { EmptyState } from '../../components/common/EmptyState';
import { fetchProducts } from '../../services/api/marketplace';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'MarketplaceScreen'>;

export const MarketplaceScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [search, setSearch] = useState('');

  const { data: products, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => fetchProducts(),
  });

  const filtered = products?.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.farmName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('marketplace.title')}</Text>
        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'buy' && styles.toggleActive]}
            onPress={() => setMode('buy')}>
            <Text style={[styles.toggleText, mode === 'buy' && styles.toggleTextActive]}>Buy</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'sell' && styles.toggleActive]}
            onPress={() => setMode('sell')}>
            <Text style={[styles.toggleText, mode === 'sell' && styles.toggleTextActive]}>Sell</Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'buy' ? (
        <>
          {/* Search */}
          <View style={styles.searchWrap}>
            <View style={styles.searchBar}>
              <Icon name="magnify" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search produce, farms..."
                placeholderTextColor={Colors.textMuted}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Icon name="close-circle" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={p => p.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <ProductCard
                product={item}
                onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
              />
            )}
            ListEmptyComponent={
              isLoading
                ? <View>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View>
                : <EmptyState title="No products found" subtitle="Try a different search term" />
            }
          />

          <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddProduct')}>
            <Icon name="plus" size={26} color="#fff" />
          </TouchableOpacity>
        </>
      ) : (
        <View style={styles.sellView}>
          <EmptyState
            title="Your Listings"
            subtitle="You haven't listed any products yet. Start selling your natural produce!"
            actionLabel={t('marketplace.addProduct')}
            onAction={() => navigation.navigate('AddProduct')}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: FontSize.xxl, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.5 },
  toggle: { flexDirection: 'row', backgroundColor: Colors.border, borderRadius: Radius.full, padding: 3 },
  toggleBtn: { paddingHorizontal: 18, paddingVertical: 7, borderRadius: Radius.full },
  toggleActive: { backgroundColor: Colors.primary },
  toggleText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted },
  toggleTextActive: { color: '#fff' },
  searchWrap: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 11, ...Shadow.sm },
  searchInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0 },
  list: { padding: Spacing.md, paddingBottom: 100 },
  sellView: { flex: 1 },
  fab: { position: 'absolute', bottom: 28, right: 20, width: 54, height: 54, borderRadius: 27, backgroundColor: Colors.primaryBright, alignItems: 'center', justifyContent: 'center', ...Shadow.md },
});
