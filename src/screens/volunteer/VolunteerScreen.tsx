import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { fetchEvents } from '../../services/api/events';
import { fetchMySignups, fetchMyVolunteerProfile, saveVolunteerProfile, signUpForEvent, withdrawFromEvent } from '../../services/api/volunteer';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Card, ChoiceChips, Field, SectionTitle, TopBar } from '../../components/common/ui';
import { Button } from '../../components/common/Button';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { GlyphText } from '../../components/art/Glyph';

type Avail = 'weekends' | 'weekdays' | 'occasional' | 'fullTime';

export const VolunteerScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const userId = useAuthStore(s => s.user?.id)!;

  const profileQ = useQuery({ queryKey: ['volunteerProfile', userId], queryFn: () => fetchMyVolunteerProfile(userId) });
  const eventsQ = useQuery({ queryKey: ['events', 'all'], queryFn: () => fetchEvents() });
  const profile = profileQ.data;
  const signupsQ = useQuery({ queryKey: ['volunteerSignups', profile?.id], queryFn: () => fetchMySignups(profile!.id), enabled: !!profile });

  const [bio, setBio] = useState('');
  const [avail, setAvail] = useState<Avail>('weekends');
  useEffect(() => {
    if (profile) { setBio(profile.bio); setAvail((profile.availability as Avail) || 'weekends'); }
  }, [profile]);

  const save = useMutation({
    mutationFn: () => saveVolunteerProfile(userId, bio, avail),
    onSuccess: p => {
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); // may unlock a badge
      queryClient.setQueryData(['volunteerProfile', userId], p);
      Alert.alert(t('volunteerScreen.saved'));
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const toggleSignup = useMutation({
    mutationFn: ({ eventId, on }: { eventId: string; on: boolean }) => (on ? signUpForEvent(profile!.id, eventId) : withdrawFromEvent(profile!.id, eventId)),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['volunteerSignups'] }); queryClient.invalidateQueries({ queryKey: ['badgeStats'] }); },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const signedUp = new Set((signupsQ.data ?? []).map(s => s.eventId));
  const availOptions: { key: Avail; label: string }[] = (['weekends', 'weekdays', 'occasional', 'fullTime'] as Avail[]).map(k => ({ key: k, label: t(`volunteerScreen.${k}`) }));

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('volunteerScreen.title')} subtitle={t('volunteerScreen.subtitle')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={eventsQ.isRefetching || profileQ.isRefetching}
            onRefresh={() => { eventsQ.refetch(); profileQ.refetch(); signupsQ.refetch(); }}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }>
        {profile && (
          <View style={styles.hours}>
            <Text style={styles.hoursNum}>{profile.hours}</Text>
            <GlyphText name="care" style={styles.hoursLabel}>{t('volunteerScreen.hours')}</GlyphText>
          </View>
        )}

        <Card>
          <Text style={styles.cardTitle}>{t('volunteerScreen.becomeTitle')}</Text>
          {profileQ.isLoading ? <SkeletonBox height={120} style={styles.mt} /> : (
            <>
              <Field label={t('volunteerScreen.bio')} placeholder={t('volunteerScreen.bioPh')} value={bio} onChangeText={setBio} multiline />
              <Text style={styles.label}>{t('volunteerScreen.availability')}</Text>
              <ChoiceChips options={availOptions} value={avail} onChange={setAvail} />
              <Button
                title={profile ? t('volunteerScreen.update') : t('volunteerScreen.join')}
                onPress={() => save.mutate()}
                loading={save.isPending}
                fullWidth
                style={styles.mt}
              />
            </>
          )}
        </Card>

        <SectionTitle>{t('volunteerScreen.opportunities')}</SectionTitle>
        {!profile && <Text style={styles.hint}>{t('volunteerScreen.profileFirst')}</Text>}
        {eventsQ.isLoading ? <SkeletonBox height={110} borderRadius={Radius.lg} /> : !eventsQ.data?.length ? (
          <View style={styles.empty}><GlyphText name="sprout" style={styles.emptyText}>{t('volunteerScreen.noOpportunities')}</GlyphText></View>
        ) : eventsQ.data.map(e => {
          const on = signedUp.has(e.id);
          return (
            <View key={e.id} style={styles.event}>
              <SmartImage uri={e.image} style={styles.eventImg} />
              <View style={styles.flex}>
                <Text style={styles.eventTitle} numberOfLines={2}>{e.title}</Text>
                <GlyphText name="calendar" style={styles.eventMeta} numberOfLines={1}>{e.date}</GlyphText>
              {!!e.location && <GlyphText name="pin" style={styles.eventMeta} numberOfLines={1}>{e.location}</GlyphText>}
                <PressableScale
                  disabled={!profile || toggleSignup.isPending}
                  onPress={() => toggleSignup.mutate({ eventId: e.id, on: !on })}
                  style={[styles.signBtn, on && styles.signBtnOn, !profile && styles.disabled]}>
                  {toggleSignup.isPending && toggleSignup.variables?.eventId === e.id
                    ? <ActivityIndicator size="small" color={Colors.primaryDark} />
                    : <Icon name={on ? 'check' : 'hand-heart'} size={16} color={on ? Colors.success : Colors.primaryDark} />}
                  <Text style={[styles.signText, on && styles.signTextOn]}>{on ? t('volunteerScreen.signedUp') : t('volunteerScreen.signUp')}</Text>
                </PressableScale>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  mt: { marginTop: 18 },
  hours: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 16, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.lime },
  hoursNum: { fontSize: 40, fontWeight: '900', color: Colors.primaryDark },
  hoursLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.primaryDark },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 18, marginBottom: 8 },
  hint: { fontSize: FontSize.sm, color: Colors.textMuted, marginBottom: 12 },
  empty: { padding: 20, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.border },
  emptyText: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  event: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, marginBottom: 12, ...Shadow.sm },
  eventImg: { width: 88, height: 104, borderRadius: Radius.md },
  eventTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  eventMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4 },
  signBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.lime },
  signBtnOn: { backgroundColor: '#DDF5E6' },
  signText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  signTextOn: { color: Colors.success },
  disabled: { opacity: 0.45 },
});
