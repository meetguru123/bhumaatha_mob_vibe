import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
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
import { BottomBar, PrimaryButton } from '../../components/shop/ShopKit';
import { fetchMyStays, Stay } from '../../services/api/stays';
import { inr } from '../../components/stays/stayKit';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'MyStays'>;
type HostState = 'pending' | 'rejected' | 'live' | 'paused';

export const stayState = (s: Stay): HostState => (!s.verified ? (s.rejectionReason ? 'rejected' : 'pending') : s.active ? 'live' : 'paused');
export const STATE_PILL: Record<HostState, { icon: string; fg: string; bg: string }> = {
  pending: { icon: 'progress-clock', fg: Colors.warning, bg: '#FFF1DB' },
  rejected: { icon: 'alert-circle-outline', fg: Colors.error, bg: '#FDE4E4' },
  live: { icon: 'check-decagram', fg: Colors.success, bg: '#DDF5E6' },
  paused: { icon: 'pause-circle-outline', fg: Colors.textMuted, bg: Colors.separator },
};

export const MyStaysScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['myStays'], queryFn: fetchMyStays, refetchOnMount: 'always' });

  const render = ({ item: s }: { item: Stay }) => {
    const st = stayState(s);
    const pill = STATE_PILL[st];
    return (
      <View style={styles.card}>
        <PressableScale style={styles.top} onPress={() => navigation.navigate('ManageStay', { stayId: s.id })} to={0.98}>
          <SmartImage uri={s.cover} style={styles.thumb} />
          <View style={styles.flex}>
            <View style={[styles.pill, { backgroundColor: pill.bg }]}>
              <Icon name={pill.icon} size={13} color={pill.fg} />
              <Text style={[styles.pillText, { color: pill.fg }]}>{t(`st.host.state.${st}`)}</Text>
            </View>
            <Text style={styles.title} numberOfLines={2}>{s.name}</Text>
            <Text style={styles.meta}>{t('st.roomTypes', { count: s.rooms.filter(r => r.active).length })} · {t('st.fromNight', { price: inr(s.priceFrom) })}</Text>
          </View>
        </PressableScale>
        {st === 'rejected' && <Text style={styles.why}>{t('st.host.rejected', { reason: s.rejectionReason ?? '' })}</Text>}
        {st === 'pending' && <Text style={styles.small}>{t('st.host.pendingNote')}</Text>}
        <View style={styles.actions}>
          <PrimaryButton label={t('st.host.bookings')} icon="clipboard-list-outline" onPress={() => navigation.navigate('ManageStay', { stayId: s.id })} style={styles.flex} />
          <PrimaryButton label={t('st.host.edit')} icon="pencil-outline" variant="outline" onPress={() => navigation.navigate('HostStay', { stayId: s.id })} style={styles.flex} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('st.host.myStays')} subtitle={t('st.host.myStaysSub')} onBack={() => navigation.goBack()} />
      <FlatList
        data={q.data ?? []}
        keyExtractor={s => s.id}
        renderItem={render}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 110 }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} />}
        ListEmptyComponent={q.isLoading ? (
          <View style={styles.list}>{[0, 1].map(i => <SkeletonBox key={i} height={150} borderRadius={Radius.lg} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Glyph name="home" size={53} />
            <Text style={styles.emptyTitle}>{t('st.host.noneTitle')}</Text>
            <Text style={styles.emptyBody}>{t('st.host.noneBody')}</Text>
          </View>
        )}
      />
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={t('st.host.listNew')} icon="home-plus-outline" onPress={() => navigation.navigate('HostStay')} style={styles.flex} />
      </BottomBar>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { paddingHorizontal: Spacing.lg, gap: 12 },
  card: { padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  top: { flexDirection: 'row', gap: 12 },
  thumb: { width: 110, height: 84, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: FontSize.xs, fontWeight: '800' },
  title: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 6 },
  meta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  why: { fontSize: FontSize.xs, color: Colors.error, marginTop: 8, lineHeight: 16 },
  small: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 8, lineHeight: 16 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 10, textAlign: 'center' },
  emptyBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 6, textAlign: 'center', lineHeight: 22 },
});
