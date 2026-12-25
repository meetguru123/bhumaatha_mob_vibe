import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DiscoverTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { cancelReservation, fetchEventById, fetchMyReservation, fetchReservationTypes, reserveEvent } from '../../services/api/events';
import { fetchMySignups, fetchMyVolunteerProfile, signUpForEvent, withdrawFromEvent } from '../../services/api/volunteer';
import { useAuthStore } from '../../store/useAuthStore';
import { DetailHero } from '../../components/common/DetailHero';
import { PressableScale } from '../../components/common/PressableScale';
import { Button } from '../../components/common/Button';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { openMaps, shareText } from '../../lib/contact';

type Props = NativeStackScreenProps<DiscoverTabParams, 'EventDetail'>;

const Stepper: React.FC<{ label: string; value: number; min: number; onChange: (v: number) => void }> = ({ label, value, min, onChange }) => (
  <View style={styles.stepper}>
    <Text style={styles.stepLabel}>{label}</Text>
    <View style={styles.stepCtrls}>
      <PressableScale style={styles.stepBtn} onPress={() => onChange(Math.max(min, value - 1))} accessibilityLabel={`- ${label}`}>
        <Icon name="minus" size={18} color={Colors.primaryDark} />
      </PressableScale>
      <Text style={styles.stepValue}>{value}</Text>
      <PressableScale style={styles.stepBtn} onPress={() => onChange(Math.min(20, value + 1))} accessibilityLabel={`+ ${label}`}>
        <Icon name="plus" size={18} color={Colors.primaryDark} />
      </PressableScale>
    </View>
  </View>
);

export const EventDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { eventId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const appNav = useAppNavigation();
  const queryClient = useQueryClient();
  const userId = useAuthStore(s => s.user?.id)!;
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);

  const { data: event, isLoading } = useQuery({ queryKey: ['event', eventId], queryFn: () => fetchEventById(eventId) });
  const typesQ = useQuery({ queryKey: ['reservationTypes', eventId], queryFn: () => fetchReservationTypes(eventId) });
  const myResQ = useQuery({ queryKey: ['myReservation', eventId, userId], queryFn: () => fetchMyReservation(eventId, userId) });
  const volQ = useQuery({ queryKey: ['volunteerProfile', userId], queryFn: () => fetchMyVolunteerProfile(userId) });
  const signupsQ = useQuery({ queryKey: ['volunteerSignups', volQ.data?.id], queryFn: () => fetchMySignups(volQ.data!.id), enabled: !!volQ.data });

  const type = typesQ.data?.[0];
  const total = type ? adults * type.adultPrice + kids * type.kidPrice : 0;
  const volunteering = !!signupsQ.data?.some(s => s.eventId === eventId);

  const reserve = useMutation({
    mutationFn: () => reserveEvent(eventId, userId, type!, adults, kids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.invalidateQueries({ queryKey: ['myReservation', eventId] });
      if (total > 0) Alert.alert(t('eventDetail.reserved'), t('eventDetail.payLater'));
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  const cancel = useMutation({
    mutationFn: () => cancelReservation(myResQ.data!.id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['myReservation', eventId] }); queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });
  const volunteer = useMutation({
    mutationFn: () => (volunteering ? withdrawFromEvent(volQ.data!.id, eventId) : signUpForEvent(volQ.data!.id, eventId)),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['volunteerSignups'] }); queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  if (isLoading) return <DetailSkeleton />;
  if (!event) return <NotFound label={t('actions.events')} onBack={() => navigation.goBack()} />;

  const facts = [
    { icon: 'calendar', text: `${event.date} · ${event.time}` },
    { icon: 'map-marker-outline', text: event.location, onPress: () => openMaps(event.lat ?? 0, event.lng ?? 0, event.title) },
    { icon: 'account-outline', text: t('eventDetail.host', { name: event.organizer }) },
    event.capacity ? { icon: 'account-group-outline', text: t('eventDetail.capacity', { n: event.capacity }) } : null,
    event.parking ? { icon: 'parking', text: t('eventDetail.parking') } : null,
    event.petFriendly ? { icon: 'paw', text: t('eventDetail.petFriendly') } : null,
  ].filter(Boolean) as { icon: string; text: string; onPress?: () => void }[];

  const myRes = myResQ.data;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <DetailHero
          images={event.image ? [event.image] : []}
          height={360}
          onBack={() => navigation.goBack()}
          onShare={() => shareText(t('eventDetail.shareMsg', { event: event.title, date: event.date, place: event.location }))}
          saveItem={{ id: event.id, kind: 'event', title: event.title, subtitle: event.date, image: event.image }}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{event.title}</Text>
          <View style={styles.facts}>
            {facts.map(f => (
              <PressableScale key={f.icon} style={styles.fact} onPress={f.onPress} disabled={!f.onPress} to={0.98}>
                <View style={styles.factIcon}><Icon name={f.icon} size={18} color={Colors.primary} /></View>
                <Text style={styles.factText}>{f.text}</Text>
                {f.onPress && <Icon name="directions" size={18} color={Colors.primary} />}
              </PressableScale>
            ))}
          </View>

          <Text style={styles.sectionTitle}>{t('eventDetail.about')}</Text>
          <Text style={styles.description}>{event.description}</Text>

          {/* Reserve a spot */}
          <View style={styles.card}>
            {typesQ.isLoading || myResQ.isLoading ? (
              <>
                <SkeletonBox width="55%" height={20} />
                <SkeletonBox height={52} borderRadius={Radius.full} style={styles.mt} />
              </>
            ) : myRes ? (
              <>
                <Text style={styles.cardTitle}>{t('eventDetail.reserved')}</Text>
                <Text style={styles.cardSub}>{t('eventDetail.reservedDetail', { adults: myRes.adults, kids: myRes.kids })}</Text>
                {!myRes.paid && myRes.total > 0 && <Text style={styles.note}>{t('eventDetail.payLater')}</Text>}
                {!myRes.paid && (
                  <Button title={t('eventDetail.cancel')} variant="outline" onPress={() => cancel.mutate()} loading={cancel.isPending} fullWidth style={styles.mt} />
                )}
              </>
            ) : !type ? (
              <Text style={styles.cardSub}>🗓️  {t('eventDetail.noRegistration')}</Text>
            ) : (
              <>
                <Text style={styles.cardTitle}>{t('eventDetail.reserve')}</Text>
                <Stepper label={t('eventDetail.adults')} value={adults} min={1} onChange={setAdults} />
                <Stepper label={t('eventDetail.kids')} value={kids} min={0} onChange={setKids} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t('eventDetail.total')}</Text>
                  <Text style={styles.totalValue}>{total > 0 ? `₹${total}` : t('eventDetail.free')}</Text>
                </View>
                {total > 0 && <Text style={styles.note}>{t('eventDetail.payLater')}</Text>}
                <Button title={t('eventDetail.confirm')} onPress={() => reserve.mutate()} loading={reserve.isPending} fullWidth size="lg" style={styles.mt} />
              </>
            )}
          </View>

          {/* Volunteer */}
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
        </View>
      </ScrollView>
      <View style={{ height: insets.bottom }} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  mt: { marginTop: 14 },
  scroll: { paddingBottom: 48 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  title: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.8, lineHeight: 34 },
  facts: { marginTop: 16, gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  factIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, fontSize: FontSize.md, color: Colors.textSecondary },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 26, marginBottom: 10 },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  card: { marginTop: 24, padding: 20, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  cardSub: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4, lineHeight: 22 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  stepLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  stepCtrls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, minWidth: 22, textAlign: 'center' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.border },
  totalLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  totalValue: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primary },
  note: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 10, lineHeight: 19 },
  volunteer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 16, borderRadius: Radius.lg, backgroundColor: '#FDEDEA' },
  volunteerOn: { backgroundColor: '#E6F7EC' },
  volTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  volSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
});
