import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { ChoiceChips, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { ReasonSheet } from '../../components/events/ReasonSheet';
import { MonthGrid } from '../../components/stays/DateRangeField';
import {
  cancelStayBooking, checkInStayByCode, fetchBlockedDates, fetchMyStays, fetchStayBookings, fmtDay, HostBooking, isoDay, manageStayBooking,
  setDateBlocked, StayAction,
} from '../../services/api/stays';
import { inr, moneyLine, STATUS_PILL } from '../../components/stays/stayKit';
import { callNumber } from '../../lib/contact';
import { STATE_PILL, stayState } from './MyStaysScreen';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'ManageStay'>;
type Filter = 'upcoming' | 'inHouse' | 'past' | 'cancelled';

const filterOf = (b: HostBooking, today: string): Filter =>
  b.status === 'cancelled' || b.status === 'expired' ? 'cancelled'
    : b.status === 'checked_in' ? 'inHouse'
      : b.status === 'completed' || b.status === 'no_show' || b.checkOut < today ? 'past'
        : 'upcoming';

export const ManageStayScreen: React.FC<Props> = ({ navigation, route }) => {
  const { stayId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const today = isoDay(new Date());
  const staysQ = useQuery({ queryKey: ['myStays'], queryFn: fetchMyStays, refetchOnMount: 'always' });
  const stay = staysQ.data?.find(s => s.id === stayId);
  const bookingsQ = useQuery({ queryKey: ['stayBookings', stayId], queryFn: () => fetchStayBookings(stayId), refetchOnMount: 'always' });
  const blockedQ = useQuery({ queryKey: ['stayBlocked', stayId], queryFn: () => fetchBlockedDates(stayId) });
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [code, setCode] = useState('');
  const [cancelling, setCancelling] = useState<HostBooking | null>(null);
  const [showCal, setShowCal] = useState(false);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['stayBookings', stayId] });
    qc.invalidateQueries({ queryKey: ['stayQuote'] });
  };

  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: StayAction }) => manageStayBooking(id, action),
    onSuccess: refresh,
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  const checkIn = useMutation({
    mutationFn: () => checkInStayByCode(stayId, code),
    onSuccess: who => { setCode(''); toast.success(t('st.manage.checkedIn', { name: who })); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const cancel = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => cancelStayBooking(id, reason),
    onSuccess: r => {
      setCancelling(null);
      if (r.refund_error) toast.error(t('st.cancel.refundLater'));
      else toast.success(t('st.manage.cancelled', { amount: inr(r.booking.refund_amount) }));
      refresh();
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const activeRoomIds = useMemo(() => (stay?.rooms ?? []).filter(r => r.active).map(r => r.id), [stay]);
  // A day counts as closed when every open room is blocked on it.
  const closedDays = useMemo(() => {
    const byDay = new Map<string, Set<string>>();
    (blockedQ.data ?? []).forEach(b => { if (!byDay.has(b.date)) byDay.set(b.date, new Set()); byDay.get(b.date)!.add(b.roomId); });
    return new Set([...byDay.entries()].filter(([, ids]) => activeRoomIds.length > 0 && activeRoomIds.every(id => ids.has(id))).map(([d]) => d));
  }, [blockedQ.data, activeRoomIds]);
  const block = useMutation({
    mutationFn: (day: string) => setDateBlocked(stayId, activeRoomIds, day, !closedDays.has(day)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stayBlocked', stayId] }); qc.invalidateQueries({ queryKey: ['stayQuote'] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const all = useMemo(() => bookingsQ.data ?? [], [bookingsQ.data]);
  const stats = useMemo(() => {
    const live = all.filter(b => b.status !== 'cancelled' && b.status !== 'expired');
    return {
      upcoming: live.filter(b => filterOf(b, today) === 'upcoming').length,
      inHouse: live.filter(b => b.status === 'checked_in').reduce((n, b) => n + b.guests, 0),
      earned: all.reduce((n, b) => n + b.amountPaid - (b.paymentStatus === 'refunded' || b.paymentStatus === 'partially_refunded' || b.paymentStatus === 'refund_pending' ? b.refundAmount : 0), 0),
    };
  }, [all, today]);
  const list = all.filter(b => filterOf(b, today) === filter);

  const rowActions = (b: HostBooking) => {
    const opts: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[] = [];
    if (b.status === 'confirmed' && b.checkIn <= today) opts.push({ text: t('st.manage.checkIn'), onPress: () => act.mutate({ id: b.id, action: 'check_in' }) });
    if (b.status === 'checked_in') {
      opts.push({ text: t('st.manage.checkOut'), onPress: () => act.mutate({ id: b.id, action: 'check_out' }) });
      opts.push({ text: t('st.manage.undoCheckIn'), onPress: () => act.mutate({ id: b.id, action: 'undo_check_in' }) });
    }
    if (b.status === 'confirmed' && b.checkIn <= today) opts.push({ text: t('st.manage.noShow'), onPress: () => act.mutate({ id: b.id, action: 'no_show' }) });
    if (b.status === 'confirmed' || b.status === 'pending') opts.push({ text: t('st.manage.cancel'), style: 'destructive', onPress: () => setCancelling(b) });
    if (!opts.length) return;
    opts.push({ text: t('st.close'), style: 'cancel' });
    Alert.alert(b.guestName, `#${b.code} · ${fmtDay(b.checkIn)} → ${fmtDay(b.checkOut)}`, opts);
  };

  const st = stay ? stayState(stay) : null;
  const header = (
    <View>
      {!stay ? <SkeletonBox height={110} borderRadius={Radius.lg} /> : (
        <View style={styles.summary}>
          <View style={[styles.pill, { backgroundColor: STATE_PILL[st!].bg }]}>
            <Icon name={STATE_PILL[st!].icon} size={13} color={STATE_PILL[st!].fg} />
            <Text style={[styles.pillText, { color: STATE_PILL[st!].fg }]}>{t(`st.host.state.${st}`)}</Text>
          </View>
          <Text style={styles.title}>{stay.name}</Text>
          {st === 'pending' && <Notice tone="info" icon="progress-clock" text={t('st.host.pendingNote')} style={styles.mt} />}
          {st === 'rejected' && <Notice tone="warn" icon="alert-circle-outline" text={t('st.host.rejected', { reason: stay.rejectionReason ?? '' })} style={styles.mt} />}
          <View style={styles.links}>
            <PressableScale onPress={() => navigation.navigate('StayDetail', { stayId })}><Text style={styles.linkText}>{t('st.manage.viewPublic')} ›</Text></PressableScale>
            <PressableScale onPress={() => navigation.navigate('HostStay', { stayId })}><Text style={styles.linkText}>{t('st.host.edit')} ›</Text></PressableScale>
          </View>
        </View>
      )}

      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.statNum}>{stats.upcoming}</Text><Text style={styles.statLabel}>{t('st.manage.upcoming')}</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{stats.inHouse}</Text><Text style={styles.statLabel}>{t('st.manage.inHouse')}</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{inr(stats.earned)}</Text><Text style={styles.statLabel}>{t('st.manage.earned')}</Text></View>
      </View>

      <Text style={styles.sectionTitle}>{t('st.manage.checkInTitle')}</Text>
      <View style={styles.checkRow}>
        <TextInput style={styles.codeInput} value={code} onChangeText={v => setCode(v.toUpperCase())} placeholder="AB12CD34" placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters" autoCorrect={false} maxLength={8} onSubmitEditing={() => code.length === 8 && checkIn.mutate()} />
        <PrimaryButton label={t('st.manage.checkIn')} icon="account-check" busy={checkIn.isPending} disabled={code.length !== 8} onPress={() => checkIn.mutate()} />
      </View>

      <PressableScale style={styles.calToggle} onPress={() => setShowCal(v => !v)} to={0.99}>
        <Icon name="calendar-remove-outline" size={20} color={Colors.primary} />
        <View style={styles.flex}>
          <Text style={styles.calTitle}>{t('st.manage.closeDates')}</Text>
          <Text style={styles.calSub}>{closedDays.size ? t('st.manage.closedCount', { count: closedDays.size }) : t('st.manage.closeDatesSub')}</Text>
        </View>
        <Icon name={showCal ? 'chevron-up' : 'chevron-down'} size={22} color={Colors.textMuted} />
      </PressableScale>
      {showCal && (
        <View style={styles.cal}>
          <MonthGrid month={month} onMonth={setMonth} min={today} tone={d => (closedDays.has(d) ? 'blocked' : null)} onPick={d => !block.isPending && block.mutate(d)} />
          <Text style={styles.calHint}>{t('st.manage.closeHint')}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>{t('st.manage.bookings')}</Text>
      <ChoiceChips<Filter> options={(['upcoming', 'inHouse', 'past', 'cancelled'] as Filter[]).map(k => ({ key: k, label: `${t(`st.manage.filter.${k}`)} · ${all.filter(b => filterOf(b, today) === k).length}` }))}
        value={filter} onChange={setFilter} />
      <View style={styles.gap8} />
    </View>
  );

  const renderRow = ({ item: b }: { item: HostBooking }) => {
    const pill = STATUS_PILL[b.status];
    return (
      <PressableScale style={[styles.row, b.status === 'cancelled' && styles.rowOff]} onPress={() => rowActions(b)} to={0.99}>
        <View style={styles.flex}>
          <View style={styles.rowTop}>
            <Text style={styles.name} numberOfLines={1}>{b.guestName}</Text>
            <View style={[styles.pill, { backgroundColor: pill.bg }]}>
              <Icon name={pill.icon} size={12} color={pill.fg} />
              <Text style={[styles.pillText, { color: pill.fg }]}>{t(`st.status.${b.status}`)}</Text>
            </View>
          </View>
          <Text style={styles.sub}>#{b.code} · {b.roomName}{b.rooms > 1 ? ` × ${b.rooms}` : ''} · {t('st.guestCount', { count: b.guests })}</Text>
          <GlyphText name="calendar" style={styles.sub}>{fmtDay(b.checkIn)} → {fmtDay(b.checkOut)} · {t('st.nights', { count: b.nights })}</GlyphText>
          <Text style={styles.money}>{moneyLine(t, b)}</Text>
          {!!b.notes && <GlyphText name="chat" style={styles.note} numberOfLines={3}>{b.notes}</GlyphText>}
          {!!b.cancelReason && b.status === 'cancelled' && <Text style={styles.why}>{b.cancelReason}</Text>}
        </View>
        {!!b.guestPhone && b.status !== 'cancelled' && (
          <PressableScale style={styles.call} onPress={() => callNumber(b.guestPhone!)} accessibilityLabel={t('st.manage.call', { name: b.guestName })}>
            <Icon name="phone" size={18} color={Colors.primary} />
          </PressableScale>
        )}
      </PressableScale>
    );
  };

  return (
    <View style={styles.root}>
      <TopBar title={t('st.host.manage')} onBack={() => navigation.goBack()} />
      <FlatList
        data={list}
        keyExtractor={b => b.id}
        renderItem={renderRow}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={bookingsQ.isRefetching} onRefresh={() => { bookingsQ.refetch(); staysQ.refetch(); blockedQ.refetch(); }} tintColor={Colors.primary} />}
        ListEmptyComponent={bookingsQ.isLoading ? <SkeletonBox height={90} borderRadius={Radius.md} /> : <Text style={styles.empty}>{t('st.manage.none')}</Text>}
      />
      <ReasonSheet visible={!!cancelling} title={t('st.manage.cancelTitle', { name: cancelling?.guestName ?? '' })}
        body={cancelling && cancelling.amountPaid > 0 ? t('st.manage.cancelBodyPaid', { amount: inr(cancelling.amountPaid) }) : t('st.manage.cancelBody')}
        placeholder={t('st.manage.cancelPh')} confirmLabel={t('st.manage.cancel')} busy={cancel.isPending}
        onConfirm={r => cancelling && cancel.mutate({ id: cancelling.id, reason: r })} onClose={() => setCancelling(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  mt: { marginTop: 12 },
  gap8: { height: 8 },
  list: { paddingHorizontal: Spacing.lg, gap: 10 },
  summary: { padding: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: FontSize.xs, fontWeight: '800' },
  title: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 8 },
  links: { flexDirection: 'row', gap: 20, marginTop: 10 },
  linkText: { color: Colors.primary, fontWeight: '800', fontSize: FontSize.sm },
  stats: { flexDirection: 'row', gap: 10, marginTop: 12 },
  stat: { flex: 1, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.primaryLight, alignItems: 'center' },
  statNum: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 18, marginBottom: 10 },
  checkRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  codeInput: { flex: 1, height: 52, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 14, fontSize: FontSize.lg, fontWeight: '900', letterSpacing: 3, color: Colors.textMain },
  calToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  calTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  calSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  cal: { marginTop: 8, padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface },
  calHint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 8, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, ...Shadow.sm },
  rowOff: { opacity: 0.6 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  sub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  money: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMain, marginTop: 4 },
  note: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 4, fontStyle: 'italic' },
  why: { fontSize: FontSize.xs, color: Colors.error, marginTop: 4 },
  call: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: Colors.textMuted, marginTop: 20 },
});
