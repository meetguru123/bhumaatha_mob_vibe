import React, { useEffect, useState, useRef } from 'react';
import { CouponBox } from '../../components/common/CouponBox';
import type { AppliedCoupon } from '../../services/api/coupons';
import { Animated, ActivityIndicator, Alert, KeyboardAvoidingView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { cancelReservation, EventFull, cachedEvent, fetchEventById, fetchMyReservation, fmtWeekday, fmtTime, MyRegistration, registerForEvent } from '../../services/api/events';
import { fetchMySignups, fetchMyVolunteerProfile, signUpForEvent, withdrawFromEvent } from '../../services/api/volunteer';
import { useAuthStore } from '../../store/useAuthStore';
import { DetailHero } from '../../components/common/DetailHero';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { PressableScale } from '../../components/common/PressableScale';
import { Field } from '../../components/common/ui';
import { Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { callNumber, openMaps, shareText } from '../../lib/contact';
import { peopleLabel } from '../../components/events/people';
import { ReviewsSection } from '../../components/reviews/ReviewsSection';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<DiscoverTabParams, 'EventDetail'>;

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const Stepper: React.FC<{ label: string; sub?: string; value: number; min: number; max: number; onChange: (v: number) => void }> = ({ label, sub, value, min, max, onChange }) => (
  <View style={styles.stepper}>
    <View style={styles.flex}>
      <Text style={styles.stepLabel}>{label}</Text>
      {!!sub && <Text style={styles.stepSub}>{sub}</Text>}
    </View>
    <View style={styles.stepCtrls}>
      <PressableScale style={[styles.stepBtn, value <= min && styles.stepBtnOff]} onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min} accessibilityLabel={`- ${label}`}>
        <Icon name="minus" size={18} color={Colors.primaryDark} />
      </PressableScale>
      <Text style={styles.stepValue}>{value}</Text>
      <PressableScale style={[styles.stepBtn, value >= max && styles.stepBtnOff]} onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max} accessibilityLabel={`+ ${label}`}>
        <Icon name="plus" size={18} color={Colors.primaryDark} />
      </PressableScale>
    </View>
  </View>
);

/** The attendee's ticket: code to show at the gate, who's coming, what's owed. */
export const TicketCard: React.FC<{ reg: MyRegistration; event: Pick<EventFull, 'title' | 'dateLabel' | 'timeLabel'> }> = ({ reg, event }) => {
  const { t } = useTranslation();
  const attended = reg.status === 'attended';
  return (
    <View style={styles.ticket}>
      <View style={styles.ticketTop}>
        <Icon name={attended ? 'check-decagram' : 'ticket-confirmation'} size={22} color="#fff" />
        <Text style={styles.ticketTopText}>{attended ? t('ev.ticket.attended') : t('ev.ticket.going')}</Text>
      </View>
      <View style={styles.ticketBody}>
        <Text style={styles.ticketEvent} numberOfLines={2}>{event.title}</Text>
        <Text style={styles.ticketWhen}>{event.dateLabel} · {event.timeLabel}</Text>
        <View style={styles.ticketCut} />
        <Text style={styles.ticketCodeLabel}>{t('ev.ticket.code')}</Text>
        <Text style={styles.ticketCode} selectable>{reg.ticketCode}</Text>
        <Text style={styles.ticketHint}>{t('ev.ticket.showAtGate')}</Text>
        <View style={styles.ticketRows}>
          <GlyphText name="person" style={styles.ticketRow}>{reg.attendeeName ?? '—'}</GlyphText>
          <GlyphText name="people" style={styles.ticketRow}>{peopleLabel(t, reg.adults, reg.kids)}{reg.ticketName ? ` · ${reg.ticketName}` : ''}</GlyphText>
          <Text style={[styles.ticketRow, styles.bold]}>
            {reg.total > 0 ? `${inr(reg.total)} · ${reg.paid ? t('ev.paid') : t('ev.payAtVenue')}` : t('ev.free')}
          </Text>
        </View>
      </View>
    </View>
  );
};

export const EventDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { eventId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appNav = useAppNavigation();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const userId = user?.id;

  const { data: event, isLoading, refetch } = useQuery({ queryKey: ['event', eventId], queryFn: () => fetchEventById(eventId), placeholderData: () => cachedEvent(qc, eventId) });
  const myResQ = useQuery({ queryKey: ['myReservation', eventId], queryFn: () => fetchMyReservation(eventId), enabled: !!userId });
  const volQ = useQuery({ queryKey: ['volunteerProfile', userId], queryFn: () => fetchMyVolunteerProfile(userId!), enabled: !!userId });
  const signupsQ = useQuery({ queryKey: ['volunteerSignups', volQ.data?.id], queryFn: () => fetchMySignups(volQ.data!.id), enabled: !!volQ.data });

  const [ticketId, setTicketId] = useState<string | null>(null);
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);

  useEffect(() => { if (event?.tickets.length && !ticketId) setTicketId(event.tickets[0].id); }, [event, ticketId]);

  const ticket = event?.tickets.find(x => x.id === ticketId) ?? null;
  const subtotal = ticket ? adults * ticket.adultPrice + kids * ticket.kidPrice : 0;
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = subtotal - discount;
  const maxSeats = Math.min(10, event?.spotsLeft ?? 10);
  const volunteering = !!signupsQ.data?.some(s => s.eventId === eventId);

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['myReservation', eventId] });
    qc.invalidateQueries({ queryKey: ['event', eventId] });
    qc.invalidateQueries({ queryKey: ['events'] });
    qc.invalidateQueries({ queryKey: ['myTickets'] });
    qc.invalidateQueries({ queryKey: ['badgeStats'] });
  };

  const register = useMutation({
    mutationFn: () => registerForEvent({ eventId, ticketId: ticket?.id ?? null, adults, kids, name, phone, coupon: coupon?.code ?? null }),
    onSuccess: () => { refreshAll(); toast.success(t('ev.registered')); },
    onError: (e: Error) => { Alert.alert(t('ev.couldNotRegister'), e.message); refetch(); },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => cancelReservation(id),
    onSuccess: () => { refreshAll(); toast.success(t('ev.cancelled')); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  const volunteer = useMutation({
    mutationFn: () => (volunteering ? withdrawFromEvent(volQ.data!.id, eventId) : signUpForEvent(volQ.data!.id, eventId)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['volunteerSignups'] }); qc.invalidateQueries({ queryKey: ['badgeStats'] }); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const scrollY = useRef(new Animated.Value(0)).current;

  if (isLoading) return <DetailSkeleton />;
  if (!event) return <NotFound label={t('actions.events')} onBack={() => navigation.goBack()} />;

  const myRes = myResQ.data;
  const live = myRes && (myRes.status === 'confirmed' || myRes.status === 'attended');
  const hosting = !!userId && event.createdBy === userId;
  const started = new Date(event.startIso).getTime() <= Date.now();
  const full = event.spotsLeft === 0;
  const phoneOk = /^[0-9+ ]{10,15}$/.test(phone.trim());
  const canSubmit = name.trim().length > 1 && phoneOk && adults + kids > 0;

  const confirmCancel = () =>
    Alert.alert(t('ev.cancelTitle'), event.tickets.length && myRes!.paid && myRes!.total > 0 ? t('ev.cancelPaidBody') : t('ev.cancelBody'), [
      { text: t('ev.keep'), style: 'cancel' },
      { text: t('ev.cancelYes'), style: 'destructive', onPress: () => cancel.mutate(myRes!.id) },
    ]);

  const facts = [
    { key: 'date', icon: 'calendar', text: event.dateLabel },
    { key: 'time', icon: 'clock-outline', text: event.multiDay ? t('ev.starts', { time: event.timeLabel }) + (event.endIso ? ` · ${t('ev.ends', { time: fmtTime(event.endIso) })}` : '') : event.timeLabel },
    event.location ? { key: 'loc', icon: 'map-marker-outline', text: event.location, onPress: event.lat ? () => openMaps(event.lat ?? 0, event.lng ?? 0, event.title) : undefined, trail: 'directions' } : null,
    { key: 'host', icon: 'account-outline', text: t('eventDetail.host', { name: event.organizer }) },
    event.capacity ? { key: 'cap', icon: 'account-group-outline', text: full ? t('ev.full') : t('ev.spotsLeft', { left: event.spotsLeft, total: event.capacity }), tone: full ? 'error' : (event.spotsLeft ?? 99) <= 5 ? 'warn' : undefined } : null,
    event.registrationClosesAt ? { key: 'closes', icon: 'timer-sand', text: t('ev.closesOn', { when: `${fmtWeekday(event.registrationClosesAt)} · ${fmtTime(event.registrationClosesAt)}` }) } : null,
    event.contactPhone ? { key: 'phone', icon: 'phone-outline', text: event.contactPhone, onPress: () => callNumber(event.contactPhone!), trail: 'phone' } : null,
    event.parking ? { key: 'park', icon: 'parking', text: t('eventDetail.parking') } : null,
    event.petFriendly ? { key: 'pet', icon: 'paw', text: t('eventDetail.petFriendly') } : null,
  ].filter(Boolean) as { key: string; icon: string; text: string; onPress?: () => void; trail?: string; tone?: 'error' | 'warn' }[];

  const closedReason =
    event.status === 'cancelled' ? null
      : event.past ? t('ev.ended')
        : started ? t('ev.started')
          : event.review !== 'approved' ? t('ev.notLive')
            : t('ev.closed');

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <DetailHero
          scrollY={scrollY}
          images={event.images}
          height={340}
          onBack={() => navigation.goBack()}
          onShare={() => shareText(t('eventDetail.shareMsg', { event: event.title, date: event.dateLabel, place: event.location }))}
          saveItem={{ id: event.id, kind: 'event', title: event.title, subtitle: event.date, image: event.image }}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {!!event.categoryName && <Text style={styles.category}>{event.categoryName}</Text>}
          <Text style={styles.title}>{event.title}</Text>

          {event.status === 'cancelled' && (
            <Notice tone="error" icon="calendar-remove" text={t('ev.eventCancelled', { reason: event.cancelReason ?? '' })} style={styles.mt} />
          )}
          {event.status !== 'cancelled' && event.past && <Notice tone="info" icon="history" text={t('ev.ended')} style={styles.mt} />}
          {hosting && event.review !== 'approved' && (
            <Notice tone={event.review === 'rejected' ? 'warn' : 'info'} icon="progress-clock"
              text={event.review === 'rejected' ? t('ev.host.rejected', { reason: event.rejectionReason ?? '' }) : t('ev.host.pendingNote')} style={styles.mt} />
          )}

          <View style={styles.facts}>
            {facts.map(f => (
              <PressableScale key={f.key} style={styles.fact} onPress={f.onPress} disabled={!f.onPress} to={0.98}>
                <View style={styles.factIcon}><Icon name={f.icon} size={18} color={Colors.primary} /></View>
                <Text style={[styles.factText, f.tone === 'error' && styles.toneErr, f.tone === 'warn' && styles.toneWarn]}>{f.text}</Text>
                {f.trail && <Icon name={f.trail} size={18} color={Colors.primary} />}
              </PressableScale>
            ))}
          </View>

          {!!event.description && (
            <>
              <Text style={styles.sectionTitle}>{t('eventDetail.about')}</Text>
              <Text style={styles.description}>{event.description}</Text>
            </>
          )}
          {!!event.whatToBring && (
            <>
              <Text style={styles.sectionTitle}>{t('ev.whatToBring')}</Text>
              <Text style={styles.description}>{event.whatToBring}</Text>
            </>
          )}

          {/* Registration */}
          <View style={styles.card}>
            {myResQ.isLoading && !!userId ? (
              <>
                <SkeletonBox width="55%" height={20} />
                <SkeletonBox height={52} borderRadius={Radius.full} style={styles.mt} />
              </>
            ) : hosting ? (
              <>
                <Text style={styles.cardTitle}>{t('ev.host.youHost')}</Text>
                <Text style={styles.cardSub}>{event.capacity ? t('ev.host.seats', { taken: event.taken, total: event.capacity }) : t('ev.host.seatsNoCap', { taken: event.taken })}</Text>
                <PrimaryButton label={t('ev.host.manage')} icon="clipboard-list-outline" onPress={() => appNav.navigate('ManageEvent', { eventId })} style={styles.mt} />
              </>
            ) : live ? (
              <>
                <TicketCard reg={myRes!} event={event} />
                {myRes!.total > 0 && !myRes!.paid && <Notice tone="info" icon="cash" text={t('ev.payAtVenueNote')} style={styles.mt} />}
                <View style={styles.rowBtns}>
                  <PrimaryButton label={t('ev.myTickets')} icon="ticket-outline" variant="outline" onPress={() => appNav.navigate('MyEvents')} style={styles.flex} />
                  {myRes!.status === 'confirmed' && !started && (
                    <PrimaryButton label={t('ev.cancelReg')} icon="close" variant="outline" busy={cancel.isPending} onPress={confirmCancel} style={styles.flex} />
                  )}
                </View>
              </>
            ) : (
              <>
                {myRes?.status === 'cancelled' && (
                  <Notice tone="warn" icon="ticket-outline" style={styles.mb}
                    text={myRes.cancelledBy === 'attendee' ? t('ev.youCancelled') : t('ev.cancelledByHost', { reason: myRes.cancelReason ?? '' })} />
                )}
                {myRes?.status === 'no_show' && <Notice tone="warn" icon="account-off-outline" text={t('ev.noShow')} style={styles.mb} />}
                {!event.open ? (
                  closedReason ? <GlyphText name="calendar" style={styles.cardSub}>{closedReason}</GlyphText> : null
                ) : full ? (
                  <GlyphText name="weather" style={styles.cardSub}>{t('ev.fullBody')}</GlyphText>
                ) : !userId ? (
                  <Text style={styles.cardSub}>{t('ev.signInToRegister')}</Text>
                ) : (
                  <>
                    <Text style={styles.cardTitle}>{t('ev.register')}</Text>
                    {event.tickets.length > 1 && (
                      <View style={styles.tickets}>
                        {event.tickets.map(x => {
                          const on = x.id === ticketId;
                          return (
                            <PressableScale key={x.id} style={[styles.ticketOpt, on && styles.ticketOptOn]} onPress={() => setTicketId(x.id)} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                              <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={on ? Colors.primary : Colors.textMuted} />
                              <Text style={styles.ticketOptName}>{x.name}</Text>
                              <Text style={styles.ticketOptPrice}>{x.adultPrice > 0 ? inr(x.adultPrice) : t('ev.free')}</Text>
                            </PressableScale>
                          );
                        })}
                      </View>
                    )}
                    <Stepper label={t('eventDetail.adults')} sub={ticket ? (ticket.adultPrice ? `${inr(ticket.adultPrice)} ${t('ev.each')}` : t('ev.free')) : undefined}
                      value={adults} min={kids > 0 ? 0 : 1} max={maxSeats - kids} onChange={setAdults} />
                    <Stepper label={t('eventDetail.kids')} sub={ticket ? (ticket.kidPrice ? `${inr(ticket.kidPrice)} ${t('ev.each')}` : t('ev.free')) : undefined}
                      value={kids} min={adults > 0 ? 0 : 1} max={maxSeats - adults} onChange={setKids} />
                    <View style={styles.formGap} />
                    <Field label={t('ev.yourName')} value={name} onChangeText={setName} icon="account-outline" autoCapitalize="words" required />
                    <Field label={t('ev.yourPhone')} value={phone} onChangeText={setPhone} icon="phone-outline" keyboardType="phone-pad" maxLength={15} required
                      hint={t('ev.sharedWithHost')} />
                    {subtotal > 0 && (
                      <View style={styles.couponGap}>
                        <CouponBox scope="events" targetId={eventId} amount={subtotal} value={coupon} onChange={setCoupon} />
                      </View>
                    )}
                    {discount > 0 && (
                      <View style={styles.discountRow}>
                        <Text style={styles.discountLabel}>{t('cp.discount')} ({coupon!.code})</Text>
                        <Text style={styles.discountValue}>− {inr(discount)}</Text>
                      </View>
                    )}
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>{t('eventDetail.total')}</Text>
                      <Text style={styles.totalValue}>{total > 0 ? inr(total) : t('ev.free')}</Text>
                    </View>
                    {total > 0 && <Text style={styles.note}>{t('ev.payAtVenueNote')}</Text>}
                    <PrimaryButton label={total > 0 ? t('ev.registerPay', { amount: inr(total) }) : t('ev.registerFree')} icon="ticket-confirmation-outline"
                      busy={register.isPending} disabled={!canSubmit} onPress={() => register.mutate()} style={styles.mt} />
                  </>
                )}
              </>
            )}
          </View>

          {/* Volunteer */}
          {!hosting && event.open && (
            <PressableScale
              style={[styles.volunteer, volunteering && styles.volunteerOn]}
              onPress={() => (volQ.data ? volunteer.mutate() : appNav.navigate('Volunteer'))}
              disabled={volunteer.isPending}
              to={0.98}>
              {volunteer.isPending || volQ.isLoading
                ? <ActivityIndicator color="#C62828" />
                : <Icon name={volunteering ? 'check-circle' : 'hand-heart-outline'} size={24} color={volunteering ? Colors.success : '#C62828'} />}
              <View style={styles.flex}>
                <Text style={styles.volTitle}>{volunteering ? t('eventDetail.volunteering') : t('eventDetail.volunteerHere')}</Text>
                {!volQ.data && <Text style={styles.volSub}>{t('eventDetail.becomeVolunteerFirst')}</Text>}
              </View>
              <Icon name="chevron-right" size={22} color={Colors.textMuted} />
            </PressableScale>
          )}

          <ReviewsSection type="event" id={eventId} />
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={event.title} heroHeight={340} onBack={() => navigation.goBack()} />
      <View style={{ height: insets.bottom }} />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  bold: { fontWeight: '800', color: Colors.textMain },
  mt: { marginTop: 14 },
  mb: { marginBottom: 14 },
  formGap: { height: 18 },
  scroll: { paddingBottom: 48 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  category: { alignSelf: 'flex-start', fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, marginBottom: 8, overflow: 'hidden' },
  title: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.8, lineHeight: 34 },
  facts: { marginTop: 16, gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  factIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, fontSize: FontSize.md, color: Colors.textSecondary },
  toneErr: { color: Colors.error, fontWeight: '800' },
  toneWarn: { color: Colors.warning, fontWeight: '800' },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 26, marginBottom: 10 },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  card: { marginTop: 24, padding: 20, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  cardSub: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4, lineHeight: 22 },
  tickets: { marginTop: 12, gap: 8 },
  ticketOpt: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  ticketOptOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  ticketOptName: { flex: 1, fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  ticketOptPrice: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  stepLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  stepSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  stepCtrls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepBtnOff: { opacity: 0.4 },
  stepValue: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, minWidth: 22, textAlign: 'center' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.border },
  couponGap: { marginBottom: 14 },
  discountRow: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 10 },
  discountLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  discountValue: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary },
  totalLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  totalValue: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primary },
  note: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 10, lineHeight: 19 },
  rowBtns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  ticket: { borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: Colors.primaryLight },
  ticketTop: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.primary, paddingHorizontal: 16, paddingVertical: 10 },
  ticketTopText: { color: '#fff', fontWeight: '900', fontSize: FontSize.md },
  ticketBody: { padding: 16, backgroundColor: '#F7FBF5' },
  ticketEvent: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  ticketWhen: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4 },
  ticketCut: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.border, marginVertical: 14 },
  ticketCodeLabel: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMuted, textAlign: 'center', letterSpacing: 1 },
  ticketCode: { fontSize: 32, fontWeight: '900', color: Colors.primaryDark, textAlign: 'center', letterSpacing: 4, marginTop: 2 },
  ticketHint: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', marginTop: 2 },
  ticketRows: { marginTop: 14, gap: 4 },
  ticketRow: { fontSize: FontSize.sm, color: Colors.textSecondary },
  volunteer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 16, borderRadius: Radius.lg, backgroundColor: '#FDEDEA' },
  volunteerOn: { backgroundColor: '#E6F7EC' },
  volTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  volSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
});
