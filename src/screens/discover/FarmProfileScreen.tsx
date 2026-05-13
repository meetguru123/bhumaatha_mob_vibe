import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { DiscoverTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { Badge } from '../../components/common/Badge';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { ImageSlider } from '../../components/common/ImageSlider';
import { getCategoryByKey } from '../../constants/categories';
import { fetchFarmById } from '../../services/api/farms';

type Props = NativeStackScreenProps<DiscoverTabParams, 'FarmProfile'>;

export const FarmProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const { farmId } = route.params;
  const { t } = useTranslation();
  const { data: farm, isLoading } = useQuery({ queryKey: ['farm', farmId], queryFn: () => fetchFarmById(farmId) });

  if (isLoading) return <View style={styles.flex}><SkeletonCard /></View>;
  if (!farm) return <View style={styles.flex}><Text style={styles.error}>Farm not found</Text></View>;

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.sliderWrapper}>
          <ImageSlider images={farm.images} height={280} />
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          {farm.verified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓ BHUMATA Verified</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{farm.name}</Text>
          <Text style={styles.owner}>by {farm.owner}</Text>
          <Text style={styles.location}>📍 {farm.location}</Text>

          <Text style={styles.sectionTitle}>{t('farm.methods')}</Text>
          <View style={styles.methodsRow}>
            {farm.methods.map(m => {
              const cat = getCategoryByKey(m);
              return cat ? (
                <Badge key={m} label={t(cat.labelKey)} color={`${cat.color}22`} textColor={cat.color} />
              ) : null;
            })}
          </View>

          <Text style={styles.sectionTitle}>{t('farm.about')}</Text>
          <Text style={styles.description}>{farm.description}</Text>

          <View style={{ height: Spacing.xl }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.footerBtn, styles.outlineBtn]}>
          <Text style={styles.outlineBtnText}>{t('farm.visitFarm')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.footerBtn, styles.primaryBtn]}>
          <Text style={styles.primaryBtnText}>{t('farm.connectFarmer')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  sliderWrapper: { position: 'relative' },
  backBtn: {
    position: 'absolute', top: 48, left: 16,
    backgroundColor: 'rgba(0,0,0,0.4)', width: 36, height: 36,
    borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },
  backArrow: { color: '#fff', fontSize: 18 },
  verifiedBadge: {
    position: 'absolute', bottom: 44, right: 12,
    backgroundColor: Colors.success, paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: Radius.full,
  },
  verifiedText: { color: '#fff', fontSize: FontSize.xs, fontWeight: '700' },
  body: { padding: Spacing.lg },
  name: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain },
  owner: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 2 },
  location: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4, marginBottom: Spacing.md },
  sectionTitle: {
    fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain,
    marginTop: Spacing.lg, marginBottom: Spacing.sm,
  },
  methodsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  description: { fontSize: FontSize.md, color: Colors.textMain, lineHeight: 24 },
  footer: {
    flexDirection: 'row', gap: 12, padding: Spacing.md,
    borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface,
  },
  footerBtn: { flex: 1, paddingVertical: 14, borderRadius: Radius.md, alignItems: 'center' },
  outlineBtn: { borderWidth: 1.5, borderColor: Colors.primary },
  outlineBtnText: { color: Colors.primary, fontWeight: '700', fontSize: FontSize.md },
  primaryBtn: { backgroundColor: Colors.primary },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: FontSize.md },
  error: { padding: Spacing.lg, color: Colors.error },
});
