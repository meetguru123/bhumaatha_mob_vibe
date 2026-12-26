import React, { useEffect, useState } from 'react';
import { FlatList, Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { PriceTag } from '../../components/shop/ShopKit';
import { PincodeCheck } from '../../components/shop/PincodeCheck';
import { sizedImage } from '../../utils/money';
import { fetchCatalog, fetchCategories } from '../../services/shop/api';
import { useShopStore } from '../../store/useShopStore';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'Search'>;
const POPULAR = ['Coconut oil', 'Groundnut oil', 'Millet', 'Honey', 'Turmeric', 'Ragi', 'Rice', 'Dal'];

export const SearchScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  const recent = useShopStore(s => s.recentSearches);
  const addSearch = useShopStore(s => s.addSearch);
  const clearSearches = useShopStore(s => s.clearSearches);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(text.trim()), 300);
    return () => clearTimeout(id);
  }, [text]);

  const suggestQ = useQuery({
    queryKey: ['shop', 'suggest', debounced],
    queryFn: () => fetchCatalog({ q: debounced, limit: 8 }),
    enabled: debounced.length >= 2,
  });
  const categoriesQ = useQuery({ queryKey: ['shop', 'categories'], queryFn: fetchCategories });

  const submit = (q: string) => {
    const query = q.trim();
    if (!query) return;
    Keyboard.dismiss();
    addSearch(query);
    navigation.replace('ProductList', { q: query });
  };

  const showSuggestions = debounced.length >= 2;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <View style={styles.bar}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.back} accessibilityLabel={t('common.back')}>
          <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
        </PressableScale>
        <View style={styles.inputWrap}>
          <Icon name="magnify" size={20} color={Colors.primary} />
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder={t('shop.searchPlaceholder')}
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
            returnKeyType="search"
            onSubmitEditing={() => submit(text)}
          />
          {!!text && <PressableScale onPress={() => setText('')} hitSlop={8}><Icon name="close-circle" size={18} color={Colors.textMuted} /></PressableScale>}
        </View>
      </View>

      {showSuggestions ? (
        <FlatList
          data={suggestQ.data?.products ?? []}
          keyExtractor={p => p.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.pad}
          ListHeaderComponent={
            <PressableScale style={styles.searchFor} onPress={() => submit(text)}>
              <Icon name="magnify" size={18} color={Colors.primary} />
              <Text style={styles.searchForText}>“{debounced}”</Text>
              <Icon name="arrow-top-left" size={18} color={Colors.textMuted} />
            </PressableScale>
          }
          ListEmptyComponent={!suggestQ.isLoading ? <Text style={styles.muted}>{t('shop.noResults', { q: debounced })}</Text> : null}
          renderItem={({ item }) => (
            <PressableScale style={styles.suggest} onPress={() => { addSearch(debounced); navigation.replace('ProductDetail', { handle: item.handle }); }}>
              <SmartImage uri={sizedImage(item.thumbnail, 120)} style={styles.thumb} />
              <View style={styles.flex}>
                <Text style={styles.suggestTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.suggestFarm} numberOfLines={1}>{item.farm?.name}</Text>
              </View>
              <PriceTag price={item.price_from} size="sm" />
            </PressableScale>
          )}
        />
      ) : (
        <FlatList
          data={[]}
          renderItem={null}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.pad}
          ListHeaderComponent={
            <View>
              <PincodeCheck />
              {recent.length > 0 && (
                <>
                  <View style={styles.headRow}>
                    <Text style={styles.head}>{t('shop.recentSearches')}</Text>
                    <PressableScale onPress={clearSearches} hitSlop={8}><Text style={styles.clear}>{t('shop.clear')}</Text></PressableScale>
                  </View>
                  <View style={styles.chips}>
                    {recent.map(r => (
                      <PressableScale key={r} style={styles.chip} onPress={() => submit(r)}>
                        <Icon name="history" size={14} color={Colors.textMuted} />
                        <Text style={styles.chipText}>{r}</Text>
                      </PressableScale>
                    ))}
                  </View>
                </>
              )}
              <Text style={styles.head}>{t('shop.popular')}</Text>
              <View style={styles.chips}>
                {POPULAR.map(r => (
                  <PressableScale key={r} style={styles.chip} onPress={() => submit(r)}>
                    <Icon name="trending-up" size={14} color={Colors.primary} />
                    <Text style={styles.chipText}>{r}</Text>
                  </PressableScale>
                ))}
              </View>
              <Text style={styles.head}>{t('shop.categories')}</Text>
              {(categoriesQ.data ?? []).filter(c => c.product_count > 0).map(c => (
                <PressableScale key={c.id} style={styles.catRow} onPress={() => navigation.replace('ProductList', { category: c.handle, title: c.name })}>
                  <SmartImage uri={sizedImage(c.image, 120)} style={styles.thumb} />
                  <View style={styles.flex}>
                    <Text style={styles.suggestTitle}>{c.name}</Text>
                    <Text style={styles.suggestFarm}>{t('shop.products', { count: c.product_count })}</Text>
                  </View>
                  <Icon name="chevron-right" size={22} color={Colors.textMuted} />
                </PressableScale>
              ))}
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.lg, paddingBottom: 12 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: Radius.full, backgroundColor: Colors.surface, paddingHorizontal: 14, borderWidth: 1, borderColor: Colors.border },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0 },
  pad: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  searchFor: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchForText: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  thumb: { width: 48, height: 48, borderRadius: 10, overflow: 'hidden' },
  suggestTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  suggestFarm: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  muted: { color: Colors.textMuted, padding: 16, textAlign: 'center' },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  head: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 22, marginBottom: 10 },
  clear: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '800', marginTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: '600' },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
});
