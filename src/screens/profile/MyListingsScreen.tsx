import React from 'react';
import { Alert, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { fetchMyFarms } from '../../services/api/farms';
import { deleteSeed, fetchMySeeds, setSeedAvailable } from '../../services/api/seeds';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { SectionTitle, StatusPill, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { SmartImage } from '../../components/common/SmartImage';
import { GlyphText } from '../../components/art/Glyph';

export const MyListingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const userId = useAuthStore(s => s.user?.id)!;
  const farmsQ = useQuery({ queryKey: ['myFarms', userId], queryFn: () => fetchMyFarms(userId) });
  const seedsQ = useQuery({ queryKey: ['mySeeds', userId], queryFn: () => fetchMySeeds(userId) });
  const queryClient = useQueryClient();
  const refreshSeeds = () => {
    queryClient.invalidateQueries({ queryKey: ['mySeeds'] });
    queryClient.invalidateQueries({ queryKey: ['seeds'] });
  };
  const onError = (e: Error) => Alert.alert(t('common.error'), e.message);
  const toggleSeed = useMutation({ mutationFn: (v: { id: string; on: boolean }) => setSeedAvailable(v.id, v.on), onSuccess: refreshSeeds, onError });
  const removeSeed = useMutation({ mutationFn: deleteSeed, onSuccess: refreshSeeds, onError });
  const confirmRemove = (id: string) => Alert.alert(t('eg.ls.removeTitle'), t('eg.ls.removeBody'), [
    { text: t('common.cancel'), style: 'cancel' },
    { text: t('eg.ls.remove'), style: 'destructive', onPress: () => removeSeed.mutate(id) },
  ]);

  const Action = ({ icon, label, onPress, danger }: { icon: string; label: string; onPress: () => void; danger?: boolean }) => (
    <PressableScale style={styles.action} onPress={onPress}>
      <Icon name={icon} size={16} color={danger ? Colors.error : Colors.primaryDark} />
      <Text style={[styles.actionText, danger && styles.actionDanger]}>{label}</Text>
    </PressableScale>
  );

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
        <SectionTitle glyph="wheat">{t('listings.farms')}</SectionTitle>
        {farmsQ.isLoading ? <SkeletonBox height={90} borderRadius={Radius.lg} /> : !farmsQ.data?.length ? (
          <Text style={styles.empty}>{t('listings.noFarms')}</Text>
        ) : farmsQ.data.map(f => (
          <View key={f.id} style={styles.itemWrap}>
            <View style={styles.itemTop}>
              {f.images[0] ? <SmartImage uri={f.images[0]} style={styles.thumb} /> : <View style={[styles.thumb, styles.thumbEmpty]}><Icon name="barn" size={22} color={Colors.primary} /></View>}
              <View style={styles.flex}>
                <Text style={styles.itemTitle}>{f.name}</Text>
                <GlyphText name="pin" style={styles.itemSub} numberOfLines={1}>{f.location}</GlyphText>
              </View>
              <StatusPill status={f.status ?? 'pending'} />
            </View>
            {f.status === 'rejected' && !!f.rejectionReason && (
              <Text style={styles.reason}>{t('farmerCard.rejectedSub', { reason: f.rejectionReason })}</Text>
            )}
            <View style={styles.actions}>
              <Action icon="pencil-outline" label={f.status === 'rejected' ? t('eg.ls.fixAndResend') : t('eg.ls.edit')} onPress={() => navigation.navigate('RegisterFarm', { farmId: f.id })} />
            </View>
          </View>
        ))}
        <AddButton label={t('listings.addFarm')} icon="barn" onPress={() => navigation.navigate('RegisterFarm')} />

        <SectionTitle glyph="sprout">{t('listings.seeds')}</SectionTitle>
        {seedsQ.isLoading ? <SkeletonBox height={90} borderRadius={Radius.lg} /> : !seedsQ.data?.length ? (
          <Text style={styles.empty}>{t('listings.noSeeds')}</Text>
        ) : seedsQ.data.map(s => (
          <View key={s.id} style={[styles.itemWrap, !s.isAvailable && styles.paused]}>
            <View style={styles.itemTop}>
              {s.image ? <SmartImage uri={s.image} style={styles.thumb} /> : <View style={[styles.thumb, styles.thumbEmpty]}><Icon name="seed-outline" size={22} color={Colors.primary} /></View>}
              <View style={styles.flex}>
                <Text style={styles.itemTitle}>{s.name}</Text>
                {!!s.localName && <Text style={styles.itemSub}>{s.localName}</Text>}
              </View>
              <View style={[styles.exchange, !s.isAvailable && styles.exchangeOff]}>
                <Text style={[styles.exchangeText, !s.isAvailable && styles.exchangeTextOff]}>
                  {!s.isAvailable ? t('eg.ls.hidden') : s.exchangeType === 'sale' ? t('seedDetail.sale', { price: s.price ?? 0 }) : t(`seedDetail.${s.exchangeType ?? 'exchange'}`)}
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <Action icon="pencil-outline" label={t('eg.ls.edit')} onPress={() => navigation.navigate('ShareSeed', { seedId: s.id })} />
              <Action
                icon={s.isAvailable ? 'pause-circle-outline' : 'play-circle-outline'}
                label={s.isAvailable ? t('eg.ls.hide') : t('eg.ls.show')}
                onPress={() => toggleSeed.mutate({ id: s.id, on: !s.isAvailable })}
              />
              <Action icon="trash-can-outline" label={t('eg.ls.remove')} danger onPress={() => confirmRemove(s.id)} />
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
  itemWrap: { padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 10, ...Shadow.sm },
  paused: { opacity: 0.75 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 52, height: 52, borderRadius: Radius.md },
  thumbEmpty: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.background },
  actionText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  actionDanger: { color: Colors.error },
  exchangeOff: { backgroundColor: Colors.border },
  exchangeTextOff: { color: Colors.textSecondary },
  itemTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  itemSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3 },
  reason: { fontSize: FontSize.xs, color: Colors.error, marginTop: 10 },
  exchange: { backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  exchangeText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed', marginTop: 4 },
  addText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark },
});
