import React from 'react';
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { fetchMyFarms } from '../../services/api/farms';
import { fetchMySeeds } from '../../services/api/seeds';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { SectionTitle, StatusPill, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SkeletonBox } from '../../components/common/SkeletonCard';

export const MyListingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const userId = useAuthStore(s => s.user?.id)!;
  const farmsQ = useQuery({ queryKey: ['myFarms', userId], queryFn: () => fetchMyFarms(userId) });
  const seedsQ = useQuery({ queryKey: ['mySeeds', userId], queryFn: () => fetchMySeeds(userId) });

  const AddButton = ({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) => (
    <PressableScale style={styles.add} onPress={onPress}>
      <Icon name={icon} size={20} color={Colors.primaryDark} />
      <Text style={styles.addText}>{label}</Text>
    </PressableScale>
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('listings.title')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={farmsQ.isRefetching || seedsQ.isRefetching} onRefresh={() => { farmsQ.refetch(); seedsQ.refetch(); }} tintColor={Colors.primary} colors={[Colors.primary]} />}>
        <SectionTitle>🌾  {t('listings.farms')}</SectionTitle>
        {farmsQ.isLoading ? <SkeletonBox height={90} borderRadius={Radius.lg} /> : !farmsQ.data?.length ? (
          <Text style={styles.empty}>{t('listings.noFarms')}</Text>
        ) : farmsQ.data.map(f => (
          <View key={f.id} style={styles.item}>
            <View style={styles.flex}>
              <Text style={styles.itemTitle}>{f.name}</Text>
              <Text style={styles.itemSub} numberOfLines={1}>📍 {f.location}</Text>
              {f.status === 'rejected' && !!f.rejectionReason && (
                <Text style={styles.reason}>{t('farmerCard.rejectedSub', { reason: f.rejectionReason })}</Text>
              )}
            </View>
            <StatusPill status={f.status ?? 'pending'} />
          </View>
        ))}
        <AddButton label={t('listings.addFarm')} icon="barn" onPress={() => navigation.navigate('RegisterFarm')} />

        <SectionTitle>🌱  {t('listings.seeds')}</SectionTitle>
        {seedsQ.isLoading ? <SkeletonBox height={90} borderRadius={Radius.lg} /> : !seedsQ.data?.length ? (
          <Text style={styles.empty}>{t('listings.noSeeds')}</Text>
        ) : seedsQ.data.map(s => (
          <View key={s.id} style={styles.item}>
            <View style={styles.flex}>
              <Text style={styles.itemTitle}>{s.name}</Text>
              {!!s.localName && <Text style={styles.itemSub}>{s.localName}</Text>}
            </View>
            <View style={styles.exchange}>
              <Text style={styles.exchangeText}>
                {s.exchangeType === 'sale' ? t('seedDetail.sale', { price: s.price ?? 0 }) : t(`seedDetail.${s.exchangeType ?? 'exchange'}`)}
              </Text>
            </View>
          </View>
        ))}
        <AddButton label={t('listings.addSeed')} icon="seed-outline" onPress={() => navigation.navigate('ShareSeed')} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  empty: { fontSize: FontSize.sm, color: Colors.textMuted, marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 10, ...Shadow.sm },
  itemTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  itemSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3 },
  reason: { fontSize: FontSize.xs, color: Colors.error, marginTop: 6 },
  exchange: { backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  exchangeText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed', marginTop: 4 },
  addText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark },
});
