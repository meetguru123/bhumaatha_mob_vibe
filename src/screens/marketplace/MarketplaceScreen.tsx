import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, StatusBar,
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
import { usePreferencesStore } from '../../store/usePreferencesStore';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'MarketplaceScreen'>;

export const MarketplaceScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const { selectedCategories } = usePreferencesStore();

  const { data: products, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => fetchProducts(),
  });

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <Text style={styles.title}>{t('marketplace.title')}</Text>
        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'buy' && styles.toggleActive]}
            onPress={() => setMode('buy')}>
            <Text style={[styles.toggleText, mode === 'buy' && styles.toggleTextActive]}>{t('marketplace.buy')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, mode === 'sell' && styles.toggleActive]}
            onPress={() => setMode('sell')}>
            <Text style={[styles.toggleText, mode === 'sell' && styles.toggleTextActive]}>{t('marketplace.sell')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'buy' ? (
        <FlatList
          data={products}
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
              : <EmptyState title="No products yet" subtitle="Be the first to list your natural produce" />
          }
        />
      ) : (
        <View style={styles.sellView}>
          <EmptyState
            title={t('marketplace.myListings')}
            subtitle="You haven't listed any products yet. Start selling your natural produce!"
            actionLabel={t('marketplace.addProduct')}
            onAction={() => navigation.navigate('AddProduct')}
          />
        </View>
      )}

      {mode === 'buy' && (
        <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddProduct')}>
          <Icon name="plus" size={28} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 52, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, backgroundColor: Colors.background },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginBottom: Spacing.md },
  toggle: { flexDirection: 'row', backgroundColor: Colors.border, borderRadius: Radius.full, padding: 3, alignSelf: 'flex-start' },
  toggleBtn: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: Radius.full },
  toggleActive: { backgroundColor: Colors.primary },
  toggleText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted },
  toggleTextActive: { color: '#fff' },
  list: { padding: Spacing.md },
  sellView: { flex: 1 },
  fab: { position: 'absolute', bottom: 24, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', ...Shadow.md },
});
