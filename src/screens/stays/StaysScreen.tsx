import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { fetchStays, Stay } from '../../services/api/stays';
import { amenityIcon, amenityLabel, inr } from '../../components/stays/stayKit';

type Props = NativeStackScreenProps<AppStackParams, 'Stays'>;

export const StaysScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['stays'], queryFn: fetchStays });
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    const all = q.data ?? [];
    return s ? all.filter(x => `${x.name} ${x.address} ${x.farmName ?? ''}`.toLowerCase().includes(s)) : all;
  }, [q.data, search]);

  const render = ({ item: s }: { item: Stay }) => (
    <PressableScale style={styles.card} onPress={() => navigation.navigate('StayDetail', { stayId: s.id })} to={0.98}>
      <SmartImage uri={s.cover} style={styles.cover} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
        {!!s.address && <Text style={styles.meta} numberOfLines={1}>📍 {s.address}</Text>}
        {s.amenities.length > 0 && (
          <View style={styles.ams}>
            {s.amenities.slice(0, 4).map(a => (
              <View key={a} style={styles.am}>
                <Icon name={amenityIcon(a)} size={13} color={Colors.primaryDark} />
                <Text style={styles.amText}>{amenityLabel(t, a)}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.foot}>
          <Text style={styles.price}>{t('st.fromNight', { price: inr(s.priceFrom) })}</Text>
          <Text style={styles.meta}>{t('st.roomTypes', { count: s.rooms.filter(r => r.active).length })}</Text>
        </View>
      </View>
    </PressableScale>
  );

  return (
    <View style={styles.root}>
      <TopBar title={t('st.title')} subtitle={t('st.subtitle')} onBack={() => navigation.goBack()} />
      <FlatList
        data={list}
        keyExtractor={s => s.id}
        renderItem={render}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.gap}>
            <View style={styles.search}>
              <Icon name="magnify" size={20} color={Colors.textMuted} />
              <TextInput style={styles.searchInput} value={search} onChangeText={setSearch} placeholder={t('st.searchPh')} placeholderTextColor={Colors.textMuted} />
            </View>
            <View style={styles.links}>
              <PressableScale style={styles.link} onPress={() => navigation.navigate('MyStayBookings')}>
                <Icon name="bag-suitcase-outline" size={18} color={Colors.primary} />
                <Text style={styles.linkText}>{t('st.myBookings')}</Text>
              </PressableScale>
              <PressableScale style={styles.link} onPress={() => navigation.navigate('MyStays')}>
                <Icon name="home-plus-outline" size={18} color={Colors.primary} />
                <Text style={styles.linkText}>{t('st.host.listYours')}</Text>
              </PressableScale>
            </View>
          </View>
        }
        ListEmptyComponent={q.isLoading ? (
          <View style={styles.gap}>{[0, 1].map(i => <SkeletonBox key={i} height={260} borderRadius={Radius.lg} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🏡</Text>
            <Text style={styles.emptyTitle}>{q.isError ? t('st.loadError') : search ? t('st.noMatch') : t('st.none')}</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, gap: 16 },
  gap: { gap: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 14, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, paddingVertical: 0 },
  links: { flexDirection: 'row', gap: 10 },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  linkText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  card: { borderRadius: Radius.lg, backgroundColor: Colors.surface, overflow: 'hidden', ...Shadow.sm },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.primaryLight },
  body: { padding: 14 },
  name: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  meta: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 3 },
  ams: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  am: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  amText: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.primaryDark },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  price: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primary },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textSecondary, marginTop: 10, textAlign: 'center' },
});
