import React, { useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { ProfileTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Badge } from '../../components/common/Badge';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { fetchSeeds } from '../../services/api/seeds';

type Props = NativeStackScreenProps<ProfileTabParams, 'SeedDatabase'>;

export const SeedDatabaseScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const { data: seeds, isLoading } = useQuery({ queryKey: ['seeds', query], queryFn: () => fetchSeeds(query) });

  const availColor = (a: string) => a === 'available' ? Colors.success : a === 'limited' ? Colors.warning : Colors.error;
  const availBg = (a: string) => a === 'available' ? '#E8F5E9' : a === 'limited' ? '#FFF8E1' : '#FFEBEE';

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('seeds.title')}</Text>
        <View style={styles.searchBox}>
          <Icon name="magnify" size={20} color={Colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('seeds.search')}
            placeholderTextColor={Colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>
      <FlatList
        data={seeds}
        keyExtractor={s => s.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('SeedDatabase')}
          >
            <View style={styles.seedIcon}><Text style={{ fontSize: 28 }}>🌱</Text></View>
            <View style={styles.cardBody}>
              <Text style={styles.name}>{item.name}</Text>
              {item.localName && <Text style={styles.localName}>{item.localName}</Text>}
              <Text style={styles.sub}>{item.cropType}  •  {item.origin}</Text>
              <Text style={styles.grower}>by {item.grower}</Text>
              <Badge label={t(`seeds.${item.availability}`)} color={availBg(item.availability)} textColor={availColor(item.availability)} size="sm" />
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          isLoading
            ? <View style={{ padding: Spacing.md }}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View>
            : <View style={styles.empty}><Text style={styles.emptyText}>No seeds found</Text></View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 48, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  back: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600', marginBottom: Spacing.sm },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginBottom: Spacing.sm },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: Spacing.md, height: 44, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: FontSize.sm, color: Colors.textMain },
  list: { padding: Spacing.md },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, flexDirection: 'row', overflow: 'hidden', marginBottom: Spacing.md, ...Shadow.sm },
  seedIcon: { width: 80, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accent },
  cardBody: { flex: 1, padding: Spacing.md },
  name: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  localName: { fontSize: FontSize.xs, color: Colors.secondary, fontStyle: 'italic', marginTop: 2 },
  sub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  grower: { fontSize: FontSize.xs, color: Colors.primary, marginTop: 2, marginBottom: 6 },
  empty: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { color: Colors.textMuted },
});
