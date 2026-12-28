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
import { Attendee, cancelEvent, checkInByCode, fetchAttendees, cachedEvent, fetchEventById, manageRegistration, RegAction } from '../../services/api/events';
import { callNumber } from '../../lib/contact';
import { HOST_PILL, hostState } from './HostedEventsScreen';
import { peopleLabel } from '../../components/events/people';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'ManageEvent'>;
type Filter = 'all' | 'toCheckIn' | 'checkedIn' | 'cancelled';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export const ManageEventScreen: React.FC<Props> = ({ navigation, route }) => {
  const { eventId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const eventQ = useQuery({ queryKey: ['event', eventId], queryFn: () => fetchEventById(eventId), placeholderData: () => cachedEvent(qc, eventId) });
  const attQ = useQuery({ queryKey: ['attendees', eventId], queryFn: () => fetchAttendees(eventId) });
  const [filter, setFilter] = useState<Filter>('all');
  const [code, setCode] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReg, setCancelReg] = useState<Attendee | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['attendees', eventId] });
    qc.invalidateQueries({ queryKey: ['event', eventId] });
    qc.invalidateQueries({ queryKey: ['hostedEvents'] });
    qc.invalidateQueries({ queryKey: ['events'] });
  };

  const act = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: RegAction; reason?: string }) => manageRegistration(id, action, reason),
    onSuccess: () => { setCancelReg(null); refresh(); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  const checkIn = useMutation({
    mutationFn: () => checkInByCode(eventId, code),
    onSuccess: who => { setCode(''); toast.success(t('ev.manage.checkedInName', { name: who })); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const cancelAll = useMutation({
    mutationFn: (reason: string) => cancelEvent(eventId, reason),
    onSuccess: n => { setCancelOpen(false); toast.success(t('ev.manage.eventCancelled', { count: n })); refresh(); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const all = useMemo(() => attQ.data ?? [], [attQ.data]);
  const stats = useMemo(() => {
    const live = all.filter(a => a.status !== 'cancelled');
    const seats = (xs: Attendee[]) => xs.reduce((n, a) => n + a.adults + a.kids, 0);
    return {
      seats: seats(live.filter(a => a.status !== 'no_show')),
      checkedIn: seats(live.filter(a => a.status === 'attended')),
      collected: live.filter(a => a.paid).reduce((n, a) => n + a.total, 0),
      due: live.filter(a => !a.paid).reduce((n, a) => n + a.total, 0),
    };
  }, [all]);
  const list = all.filter(a =>
    filter === 'all' ? true : filter === 'toCheckIn' ? a.status === 'confirmed' : filter === 'checkedIn' ? a.status === 'attended' : a.status === 'cancelled');

  const e = eventQ.data;
  const st = e ? hostState(e) : null;
  const canCancelEvent = e && e.status === 'scheduled' && !e.past;
  const inReview = st === 'pending' || st === 'rejected';

  const rowActions = (a: Attendee) => {
    const opts: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[] = [];
    if (a.status === 'confirmed') opts.push({ text: t('ev.manage.checkIn'), onPress: () => act.mutate({ id: a.id, action: 'check_in' }) });
    if (a.status === 'attended') opts.push({ text: t('ev.manage.undoCheckIn'), onPress: () => act.mutate({ id: a.id, action: 'undo_check_in' }) });
    if (a.status === 'confirmed' && e?.past) opts.push({ text: t('ev.manage.noShow'), onPress: () => act.mutate({ id: a.id, action: 'no_show' }) });
    if (a.total > 0 && !a.paid && a.status !== 'cancelled') opts.push({ text: t('ev.manage.markPaid'), onPress: () => act.mutate({ id: a.id, action: 'mark_paid' }) });
    if (a.total > 0 && a.paid) opts.push({ text: t('ev.manage.markUnpaid'), onPress: () => act.mutate({ id: a.id, action: 'mark_unpaid' }) });
    if (a.status === 'confirmed') opts.push({ text: t('ev.manage.cancelReg'), style: 'destructive', onPress: () => setCancelReg(a) });
    if (!opts.length) return;
    opts.push({ text: t('ev.keep'), style: 'cancel' });
    Alert.alert(a.name, `#${a.ticketCode}`, opts);
  };

  const header = (
    <View>
      {!e ? <SkeletonBox height={120} borderRadius={Radius.lg} /> : (
        <View style={styles.summary}>
          <View style={[styles.pill, { backgroundColor: HOST_PILL[st!].bg }]}>
            <Icon name={HOST_PILL[st!].icon} size={13} color={HOST_PILL[st!].fg} />
            <Text style={[styles.pillText, { color: HOST_PILL[st!].fg }]}>{t(`ev.host.state.${st}`)}</Text>
          </View>
          <Text style={styles.title}>{e.title}</Text>
          <GlyphText name="calendar" style={styles.meta}>{e.dateLabel} · {e.timeLabel}</GlyphText>
          {!!e.location && <GlyphText name="pin" style={styles.meta}>{e.location}</GlyphText>}
          {e.status === 'cancelled' && <Notice tone="error" icon="calendar-remove" text={t('ev.eventCancelled', { reason: e.cancelReason ?? '' })} style={styles.mt} />}
          {inReview && (
            <>
              <Notice tone={st === 'rejected' ? 'warn' : 'info'} icon={st === 'rejected' ? 'alert-circle-outline' : 'progress-clock'}
                text={st === 'rejected' ? t('ev.host.rejected', { reason: e.rejectionReason ?? '' }) : t('ev.host.pendingNote')} style={styles.mt} />
              <PrimaryButton label={t(st === 'rejected' ? 'ev.host.editResubmit' : 'ev.host.editEvent')} icon="pencil"
                onPress={() => navigation.navigate('HostEvent', { eventId })} style={styles.mt} />
            </>
          )}
          <PressableScale onPress={() => navigation.navigate('Tabs', { screen: 'Discover', params: { screen: 'EventDetail', params: { eventId } } })} style={styles.link}>
            <Text style={styles.linkText}>{t('ev.manage.viewPublic')} ›</Text>
          </PressableScale>
        </View>
      )}

      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.statNum}>{e?.capacity ? `${stats.seats}/${e.capacity}` : stats.seats}</Text><Text style={styles.statLabel}>{t('ev.manage.registered')}</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{stats.checkedIn}</Text><Text style={styles.statLabel}>{t('ev.manage.checkedIn')}</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{inr(stats.collected)}</Text><Text style={styles.statLabel}>{stats.due > 0 ? t('ev.manage.dueAmount', { amount: inr(stats.due) }) : t('ev.manage.collected')}</Text></View>
      </View>

      {e?.status === 'scheduled' && !inReview && (
        <View style={styles.checkin}>
          <Text style={styles.sectionTitle}>{t('ev.manage.checkInTitle')}</Text>
          <View style={styles.checkRow}>
            <TextInput style={styles.codeInput} value={code} onChangeText={v => setCode(v.toUpperCase())} placeholder="AB12CD34" placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters" autoCorrect={false} maxLength={8} onSubmitEditing={() => code.length === 8 && checkIn.mutate()} />
            <PrimaryButton label={t('ev.manage.checkIn')} icon="account-check" busy={checkIn.isPending} disabled={code.length !== 8} onPress={() => checkIn.mutate()} />
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>{t('ev.manage.attendees', { count: all.filter(a => a.status !== 'cancelled').length })}</Text>
      <ChoiceChips<Filter> options={(['all', 'toCheckIn', 'checkedIn', 'cancelled'] as Filter[]).map(k => ({ key: k, label: t(`ev.manage.filter.${k}`) }))} value={filter} onChange={setFilter} />
      <View style={styles.gap8} />
    </View>
  );

  const renderRow = ({ item: a }: { item: Attendee }) => (
    <PressableScale style={[styles.row, a.status === 'cancelled' && styles.rowOff]} onPress={() => rowActions(a)} to={0.99}>
      <View style={[styles.avatar, a.status === 'attended' && styles.avatarOn]}>
        <Icon name={a.status === 'attended' ? 'check' : a.status === 'cancelled' ? 'close' : a.status === 'no_show' ? 'account-off-outline' : 'account-outline'} size={20}
          color={a.status === 'attended' ? '#fff' : Colors.primaryDark} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.name} numberOfLines={1}>{a.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>#{a.ticketCode} · {peopleLabel(t, a.adults, a.kids)}{a.ticketName ? ` · ${a.ticketName}` : ''}</Text>
        <Text style={[styles.sub, a.total > 0 && !a.paid && styles.due]} numberOfLines={1}>
          {a.status === 'cancelled' ? (a.cancelReason ?? t('ev.status.cancelled')) : a.total > 0 ? `${inr(a.total)} · ${a.paid ? t('ev.paid') : t('ev.manage.unpaid')}` : t('ev.free')}
        </Text>
      </View>
      {!!a.phone && a.status !== 'cancelled' && (
        <PressableScale style={styles.call} onPress={() => callNumber(a.phone!)} accessibilityLabel={t('ev.manage.call', { name: a.name })}>
          <Icon name="phone" size={18} color={Colors.primary} />
        </PressableScale>
      )}
    </PressableScale>
  );

  return (
    <View style={styles.root}>
      <TopBar title={t('ev.host.manage')} onBack={() => navigation.goBack()} />
      <FlatList
        data={list}
        keyExtractor={a => a.id}
        renderItem={renderRow}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={attQ.isRefetching} onRefresh={() => { attQ.refetch(); eventQ.refetch(); }} tintColor={Colors.primary} />}
        ListEmptyComponent={attQ.isLoading ? <SkeletonBox height={70} borderRadius={Radius.md} /> : <Text style={styles.empty}>{t('ev.manage.noAttendees')}</Text>}
        ListFooterComponent={canCancelEvent ? (
          <PrimaryButton label={t('ev.manage.cancelEvent')} icon="calendar-remove" variant="outline" onPress={() => setCancelOpen(true)} style={styles.cancelBtn} />
        ) : null}
      />
      <ReasonSheet visible={cancelOpen} title={t('ev.manage.cancelEventTitle')} body={stats.seats > 0 ? t('ev.manage.cancelEventBody', { count: stats.seats }) : t('ev.manage.cancelEventBodyNone')}
        placeholder={t('ev.manage.cancelEventPh')} confirmLabel={t('ev.manage.cancelEvent')} busy={cancelAll.isPending}
        onConfirm={r => cancelAll.mutate(r)} onClose={() => setCancelOpen(false)} />
      <ReasonSheet visible={!!cancelReg} title={t('ev.manage.cancelRegTitle', { name: cancelReg?.name ?? '' })} body={t('ev.manage.cancelRegBody')}
        placeholder={t('ev.manage.cancelRegPh')} confirmLabel={t('ev.manage.cancelReg')} busy={act.isPending}
        onConfirm={r => cancelReg && act.mutate({ id: cancelReg.id, action: 'cancel', reason: r })} onClose={() => setCancelReg(null)} />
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
  meta: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4 },
  link: { marginTop: 10 },
  linkText: { color: Colors.primary, fontWeight: '800', fontSize: FontSize.sm },
  stats: { flexDirection: 'row', gap: 10, marginTop: 12 },
  stat: { flex: 1, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.primaryLight, alignItems: 'center' },
  statNum: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2, textAlign: 'center' },
  checkin: { marginTop: 4 },
  checkRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  codeInput: { flex: 1, height: 52, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 14, fontSize: FontSize.lg, fontWeight: '900', letterSpacing: 3, color: Colors.textMain },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, ...Shadow.sm },
  rowOff: { opacity: 0.55 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarOn: { backgroundColor: Colors.success },
  name: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  sub: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  due: { color: Colors.warning, fontWeight: '800' },
  call: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: Colors.textMuted, marginTop: 20 },
  cancelBtn: { marginTop: 24 },
});
