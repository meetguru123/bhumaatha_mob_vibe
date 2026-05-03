import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, StatusBar } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProfileTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Badge } from '../../components/common/Badge';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { fetchVolunteerListings } from '../../services/api/volunteer';

type Props = NativeStackScreenProps<ProfileTabParams, 'VolunteerListings'>;

export const VolunteerScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { data: listings, isLoading } = useQuery({ queryKey: ['volunteer'], queryFn: fetchVolunteerListings });
  const [applied, setApplied] = useState<string[]>([]);

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('volunteer.title')}</Text>
        <Text style={styles.subtitle}>{t('volunteer.subtitle')}</Text>
      </View>

      <FlatList
        data={listings}
        keyExtractor={l => l.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.image && <Image source={{ uri: item.image }} style={styles.cardImage} resizeMode="cover" />}
            <View style={styles.cardBody}>
              <Text style={styles.farmName}>{item.farmName}</Text>
              <Text style={styles.location}>📍 {item.location}</Text>
              <Text style={styles.dates}>🗓 Starts {item.startDate}  •  {item.duration}</Text>
              <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>

              <View style={styles.tagsRow}>
                {item.skills.slice(0, 3).map((s, i) => (
                  <Badge key={i} label={s} color={Colors.accent} textColor={Colors.primary} size="sm" />
                ))}
              </View>

              <View style={styles.amenities}>
                <Text style={styles.amenity}>🏠 {item.accommodation ? t('volunteer.provided') : t('volunteer.notProvided')}</Text>
                <Text style={styles.amenity}>🍽 {item.meals ? t('volunteer.provided') : t('volunteer.notProvided')}</Text>
              </View>

              <TouchableOpacity
                style={[styles.applyBtn, applied.includes(item.id) && styles.appliedBtn]}
                onPress={() => setApplied(a => a.includes(item.id) ? a.filter(x => x !== item.id) : [...a, item.id])}>
                <Text style={styles.applyText}>
                  {applied.includes(item.id) ? '✓ Applied' : t('volunteer.apply')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          isLoading
            ? <View style={{ padding: Spacing.md }}>{[1, 2].map(i => <SkeletonCard key={i} />)}</View>
            : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 48, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  back: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600', marginBottom: Spacing.sm },
  title: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain },
  subtitle: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2, marginBottom: Spacing.sm },
  list: { padding: Spacing.md },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', marginBottom: Spacing.md, ...Shadow.sm },
  cardImage: { width: '100%', height: 150 },
  cardBody: { padding: Spacing.md },
  farmName: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.textMain },
  location: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  dates: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2, marginBottom: Spacing.sm },
  desc: { fontSize: FontSize.sm, color: Colors.textMain, lineHeight: 20, marginBottom: Spacing.sm },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: Spacing.sm },
  amenities: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  amenity: { fontSize: FontSize.xs, color: Colors.textMuted },
  applyBtn: { backgroundColor: Colors.primary, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center' },
  appliedBtn: { backgroundColor: Colors.success },
  applyText: { color: '#fff', fontWeight: '700', fontSize: FontSize.md },
});
