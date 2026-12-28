import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { ChoiceChips, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { cancelStayBooking, fetchMyStayBookings, fmtClock, fmtDay, isoDay, MyStayBooking, payForBooking, refundPreview } from '../../services/api/stays';
import { inr, moneyLine, STATUS_PILL } from '../../components/stays/stayKit';
import { callNumber } from '../../lib/contact';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'MyStayBookings'>;
type Tab = 'upcoming' | 'past' | 'cancelled';

const bucket = (b: MyStayBooking): Tab => {
  if (b.status === 'cancelled' || b.status === 'expired') return 'cancelled';
  if (b.status === 'completed' || b.status === 'no_show' || b.checkOut < isoDay(new Date())) return 'past';
  return 'upcoming';
};

export const MyStayBookingsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [working, setWorking] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['myStayBookings'], queryFn: fetchMyStayBookings, refetchOnMount: 'always' });
  const all = q.data ?? [];
  const list = all.filter(b => bucket(b) === tab).sort((a, b) => (tab === 'upcoming' ? a.checkIn.localeCompare(b.checkIn) : b.checkIn.localeCompare(a.checkIn)));
  const count = (k: Tab) => all.filter(b => bucket(b) === k).length;

  const done = () => { setWorking(null); qc.invalidateQueries({ queryKey: ['myStayBookings'] }); qc.invalidateQueries({ queryKey: ['stayQuote'] }); };

  const cancel = async (b: MyStayBooking) => {
    setWorking(b.id);
    try {
      const pv = b.amountPaid > 0 ? await refundPreview(b.id) : { refund: 0, pct: 0 };
      setWorking(null);
      const body = b.amountPaid <= 0 ? t('st.cancel.bodyUnpaid')
        : pv.refund > 0 ? t('st.cancel.bodyRefund', { amount: inr(pv.refund), paid: inr(b.amountPaid), pct: pv.pct })
          : t('st.cancel.bodyNoRefund', { paid: inr(b.amountPaid) });
      Alert.alert(t('st.cancel.title'), body, [
        { text: t('st.cancel.keep'), style: 'cancel' },
        {
          text: t('st.cancel.yes'), style: 'destructive', onPress: async () => {
            setWorking(b.id);
            try {
              const r = await cancelStayBooking(b.id, null);
              if (r.refund_error) toast.error(t('st.cancel.refundLater'));
              else toast.success(r.booking.refund_amount > 0 ? t('st.cancel.doneRefund', { amount: inr(r.booking.refund_amount) }) : t('st.cancel.done'));
            } catch (e) {
              Alert.alert(t('common.error'), (e as Error).message);
            } finally { done(); }
          },
        },
      ]);
    } catch (e) {
      setWorking(null);
      Alert.alert(t('common.error'), (e as Error).message);
    }
  };

  const finishPayment = async (b: MyStayBooking) => {
    setWorking(b.id);
    try {
      const r = await payForBooking(b.id, `${b.stayName} · ${b.roomName}`);
      if (r.kind === 'paid') toast.success(t('st.book.doneTitle'));
      else if (r.kind === 'refunded') Alert.alert(t('st.book.soldTitle'), r.message);
      else if (r.kind === 'failed') toast.error(r.message);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { done(); }
  };

  const render = ({ item: b }: { item: MyStayBooking }) => {
    const st = STATUS_PILL[b.status];
    const canCancel = (b.status === 'confirmed' || b.status === 'pending') && b.checkIn >= isoDay(new Date());
    const why = b.status === 'cancelled'
      ? b.cancelledBy === 'guest' ? t('st.youCancelled') : b.cancelledBy === 'system' ? (b.cancelReason ?? t('st.status.cancelled')) : t('st.cancelledByHost', { reason: b.cancelReason ?? '' })
      : null;
    return (
      <View style={styles.card}>
        <PressableScale style={styles.top} onPress={() => navigation.navigate('StayDetail', { stayId: b.stayId })} to={0.98}>
          <SmartImage uri={b.cover} style={styles.thumb} />
          <View style={styles.body}>
            <Text style={styles.title} numberOfLines={2}>{b.stayName}</Text>
            <Text style={styles.meta} numberOfLines={1}>{b.roomName}{b.rooms > 1 ? ` × ${b.rooms}` : ''} · {t('st.guestCount', { count: b.guests })}</Text>
            <GlyphText name="calendar" style={styles.meta}>{fmtDay(b.checkIn)} → {fmtDay(b.checkOut)} · {t('st.nights', { count: b.nights })}</GlyphText>
            <View style={styles.footer}>
              <View style={[styles.pill, { backgroundColor: st.bg }]}>
                <Icon name={st.icon} size={13} color={st.fg} />
                <Text style={[styles.pillText, { color: st.fg }]}>{t(`st.status.${b.status}`)}</Text>
              </View>
              {b.status !== 'cancelled' && b.status !== 'pending' && <Text style={styles.code}>#{b.code}</Text>}
            </View>
          </View>
        </PressableScale>
        <Text style={styles.money}>{moneyLine(t, b)}</Text>
        {!!why && <Text style={styles.why}>{why}</Text>}
        {b.status === 'confirmed' && tab === 'upcoming' && (
          <Text style={styles.small}>{t('st.arriveFrom', { time: fmtClock(b.checkInTime), date: fmtDay(b.checkIn) })}</Text>
        )}
        {b.status === 'pending' && <Text style={styles.small}>{t('st.book.held')}</Text>}
        {(canCancel || b.status === 'pending' || (!!b.contactPhone && tab === 'upcoming')) && (
          <View style={styles.actions}>
            {b.status === 'pending' && (
              <PrimaryButton label={t('st.completePayment', { amount: inr(b.total) })} icon="lock-outline" busy={working === b.id} onPress={() => finishPayment(b)} style={styles.flex} />
            )}
            {!!b.contactPhone && tab === 'upcoming' && b.status !== 'pending' && (
              <PrimaryButton label={t('st.callHost')} icon="phone-outline" variant="outline" onPress={() => callNumber(b.contactPhone!)} style={styles.flex} />
            )}
            {canCancel && b.status === 'confirmed' && (
              <PrimaryButton label={t('st.cancel.button')} icon="close" variant="outline" busy={working === b.id} onPress={() => cancel(b)} style={styles.flex} />
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('st.myBookings')} subtitle={t('st.myBookingsSub')} onBack={() => navigation.goBack()} />
      <FlatList
        data={list}
        keyExtractor={b => b.id}
        renderItem={render}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <ChoiceChips<Tab> options={(['upcoming', 'past', 'cancelled'] as Tab[]).map(k => ({ key: k, label: `${t(`st.tabs.${k}`)} · ${count(k)}` }))} value={tab} onChange={setTab} />
        }
        ListEmptyComponent={q.isLoading ? (
          <View style={styles.gap}>{[0, 1].map(i => <SkeletonBox key={i} height={150} borderRadius={Radius.lg} />)}</View>
        ) : (
          <View style={styles.empty}>
            <Glyph name="home" size={53} />
            <Text style={styles.emptyTitle}>{t(`st.empty.${tab}`)}</Text>
            {tab === 'upcoming' && <PrimaryButton label={t('st.browse')} icon="home-search-outline" style={styles.mt} onPress={() => navigation.navigate('Stays')} />}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { paddingHorizontal: Spacing.lg, gap: 12 },
  gap: { gap: 12 },
  mt: { marginTop: 16 },
  card: { padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  top: { flexDirection: 'row', gap: 12 },
  thumb: { width: 84, height: 96, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  body: { flex: 1 },
  title: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, lineHeight: 21 },
  meta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: FontSize.xs, fontWeight: '800' },
  code: { fontSize: FontSize.sm, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 1 },
  money: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, marginTop: 10 },
  why: { fontSize: FontSize.xs, color: Colors.error, marginTop: 4, lineHeight: 16 },
  small: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4, lineHeight: 16 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textSecondary, marginTop: 10, textAlign: 'center' },
});
