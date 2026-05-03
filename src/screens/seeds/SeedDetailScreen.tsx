import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar, Image } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { fetchSeedById } from '../../services/api/seeds';
import { Badge } from '../../components/common/Badge';

type Props = NativeStackScreenProps<DiscoverTabParams, 'SeedDetail'>;

export const SeedDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { seedId } = route.params;
  const { t } = useTranslation();
  const [requested, setRequested] = useState(false);
  const { data: seed, isLoading } = useQuery({ queryKey: ['seed', seedId], queryFn: () => fetchSeedById(seedId) });

  if (isLoading || !seed) return <View style={styles.flex} />;

  const availColor = seed.availability === 'available' ? Colors.success : seed.availability === 'limited' ? Colors.warning : Colors.error;
  const availBg = seed.availability === 'available' ? '#E8F5E9' : seed.availability === 'limited' ? '#FFF8E1' : '#FFEBEE';

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView>
        <View style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← {t('common.back')}</Text>
          </TouchableOpacity>
          {seed.image ? (
            <Image source={{ uri: seed.image }} style={styles.seedImg} resizeMode="cover" />
          ) : (
            <View style={styles.seedPlaceholder}><Text style={{ fontSize: 64 }}>🌱</Text></View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{seed.name}</Text>
          {seed.localName && <Text style={styles.localName}>{seed.localName}</Text>}
          <Badge label={t(`seeds.${seed.availability}`)} color={availBg} textColor={availColor} />

          <View style={styles.infoGrid}>
            <InfoRow label={t('seeds.origin')} value={seed.origin} />
            <InfoRow label={t('seeds.grower')} value={seed.grower} />
            <InfoRow label="Crop Type" value={seed.cropType} />
            <InfoRow label="Location" value={seed.location} />
            <InfoRow label="Variety" value={t(`seeds.${seed.category}`)} />
          </View>

          <Text style={styles.sectionTitle}>About this Seed</Text>
          <Text style={styles.description}>{seed.description}</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.requestBtn, requested && styles.requestedBtn, seed.availability === 'unavailable' && styles.disabledBtn]}
          onPress={() => seed.availability !== 'unavailable' && setRequested(r => !r)}>
          <Text style={styles.requestText}>
            {seed.availability === 'unavailable' ? t('seeds.unavailable') : requested ? '✓ Requested' : t('seeds.requestSeed')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  hero: { backgroundColor: Colors.accent, padding: Spacing.lg, paddingTop: 48 },
  backBtn: { marginBottom: Spacing.md },
  backText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600' },
  seedImg: { width: '100%', height: 200, borderRadius: Radius.md },
  seedPlaceholder: { height: 180, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.lg },
  name: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginBottom: 4 },
  localName: { fontSize: FontSize.md, color: Colors.secondary, fontStyle: 'italic', marginBottom: Spacing.sm },
  infoGrid: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.lg },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  infoLabel: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  infoValue: { fontSize: FontSize.sm, color: Colors.textMain, fontWeight: '500' },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  description: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24 },
  footer: { padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface },
  requestBtn: { backgroundColor: Colors.primary, paddingVertical: 16, borderRadius: Radius.md, alignItems: 'center' },
  requestedBtn: { backgroundColor: Colors.success },
  disabledBtn: { backgroundColor: Colors.border },
  requestText: { color: '#fff', fontWeight: '700', fontSize: FontSize.lg },
});
