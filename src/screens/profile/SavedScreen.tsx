import React from 'react';
import { FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { SavedItem, useSavedStore } from '../../store/useSavedStore';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { Glyph, GlyphName, GlyphText } from '../../components/art/Glyph';

const KIND_GLYPH: Record<SavedItem['kind'], GlyphName> = { farm: 'wheat', forest: 'tree', event: 'calendar', seed: 'sprout', product: 'basket', stay: 'home' };

export const SavedScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const { items, toggle } = useSavedStore();

  const open = (item: SavedItem) => {
    const nav = navigation as any;
    if (item.kind === 'farm') nav.navigate('Tabs', { screen: 'Discover', params: { screen: 'FarmProfile', params: { farmId: item.id } } });
    else if (item.kind === 'forest') nav.navigate('Tabs', { screen: 'Discover', params: { screen: 'ForestSpaceDetail', params: { forestSpaceId: item.id } } });
    else if (item.kind === 'event') nav.navigate('Tabs', { screen: 'Discover', params: { screen: 'EventDetail', params: { eventId: item.id } } });
    else if (item.kind === 'product') nav.navigate('Tabs', { screen: 'Marketplace', params: { screen: 'ProductDetail', params: { handle: item.id.replace(/^product:/, '') } } });
    else if (item.kind === 'stay') nav.navigate('StayDetail', { stayId: item.id });
    else nav.navigate('Tabs', { screen: 'Discover', params: { screen: 'SeedDetail', params: { seedId: item.id } } });
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('saved.title')} onBack={() => navigation.goBack()} />
      <FlatList
        data={items}
        keyExtractor={i => `${i.kind}-${i.id}`}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <PressableScale style={[styles.item, styles.wishRow]} onPress={() => navigation.navigate('Wishlist')} to={0.98}>
            <View style={[styles.img, styles.wishIcon]}><Icon name="basket-outline" size={26} color={Colors.primaryDark} /></View>
            <View style={styles.flex}>
              <Text style={styles.title}>{t('shop.wishlist.title')}</Text>
              <Text style={styles.sub} numberOfLines={1}>{t('shop.title')}</Text>
            </View>
            <Icon name="chevron-right" size={22} color={Colors.textMuted} />
          </PressableScale>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Glyph name="heart" size={58} />
            <Text style={styles.emptyTitle}>{t('saved.empty')}</Text>
            <Text style={styles.emptySub}>{t('saved.emptySub')}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <PressableScale style={styles.item} onPress={() => open(item)} to={0.98}>
            <SmartImage uri={item.image} style={styles.img} />
            <View style={styles.flex}>
              <GlyphText name={KIND_GLYPH[item.kind]} style={styles.title} numberOfLines={2}>{item.title}</GlyphText>
              {!!item.subtitle && <Text style={styles.sub} numberOfLines={1}>{item.subtitle}</Text>}
            </View>
            <PressableScale onPress={() => toggle(item)} style={styles.heart} accessibilityLabel={t('common.delete')}>
              <Icon name="heart" size={22} color={Colors.error} />
            </PressableScale>
          </PressableScale>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wishRow: { borderWidth: 1, borderColor: Colors.primaryLight },
  wishIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 12, ...Shadow.sm },
  img: { width: 72, height: 72, borderRadius: Radius.md },
  title: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  sub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3 },
  heart: { padding: 8 },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: Spacing.xl },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginTop: 10 },
  emptySub: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
