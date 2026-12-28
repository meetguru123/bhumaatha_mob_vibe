import React, { useEffect, useState, useRef } from 'react';
import { Animated, FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { fetchStay, fmtClock, quoteStay, Room, Stay } from '../../services/api/stays';
import { useAuthStore } from '../../store/useAuthStore';
import { DetailHero } from '../../components/common/DetailHero';
import { CollapsingBar } from '../../components/common/CollapsingBar';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { DetailSkeleton, NotFound } from '../discover/FarmProfileScreen';
import { DateRangeField } from '../../components/stays/DateRangeField';
import { amenityIcon, amenityLabel, inr, policyLines } from '../../components/stays/stayKit';
import { callNumber, openMaps, shareText } from '../../lib/contact';
import { ReviewsSection } from '../../components/reviews/ReviewsSection';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'StayDetail'>;

export const Stepper: React.FC<{ label: string; sub?: string; value: number; min: number; max: number; onChange: (v: number) => void }> = ({ label, sub, value, min, max, onChange }) => (
  <View style={styles.stepper}>
    <View style={styles.flex}>
      <Text style={styles.stepLabel}>{label}</Text>
      {!!sub && <Text style={styles.stepSub}>{sub}</Text>}
    </View>
    <View style={styles.stepCtrls}>
      <PressableScale style={[styles.stepBtn, value <= min && styles.off]} onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min} accessibilityLabel={`- ${label}`}>
        <Icon name="minus" size={18} color={Colors.primaryDark} />
      </PressableScale>
      <Text style={styles.stepValue}>{value}</Text>
      <PressableScale style={[styles.stepBtn, value >= max && styles.off]} onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max} accessibilityLabel={`+ ${label}`}>
        <Icon name="plus" size={18} color={Colors.primaryDark} />
      </PressableScale>
    </View>
  </View>
);

/** Swipeable, full-width photos of one room, with a "2 / 5" counter. */
const RoomGallery: React.FC<{ photos: string[] }> = ({ photos }) => {
  const { t } = useTranslation();
  const [w, setW] = useState(0);
  const [i, setI] = useState(0);
  if (!photos.length) {
    return (
      <View style={styles.roomNoPhoto}>
        <Icon name="bed-outline" size={28} color={Colors.textMuted} />
        <Text style={styles.roomNoPhotoText}>{t('st.noRoomPhotos')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.roomGallery} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <FlatList
          data={photos}
          keyExtractor={p => p}
          horizontal
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
          renderItem={({ item }) => <SmartImage uri={item} style={[styles.roomPhoto, { width: w }]} />}
        />
      )}
      {photos.length > 1 && (
        <View style={styles.roomCounter}>
          <Icon name="image-multiple-outline" size={12} color="#fff" />
          <Text style={styles.roomCounterText}>{i + 1} / {photos.length}</Text>
        </View>
      )}
    </View>
  );
};

const RoomCard: React.FC<{ room: Room; on: boolean; onPress: () => void }> = ({ room, on, onPress }) => {
  const { t } = useTranslation();
  return (
    <View style={[styles.room, on && styles.roomOn]}>
      <RoomGallery photos={room.photos} />
      <PressableScale style={styles.roomBody} onPress={onPress} to={0.99} accessibilityRole="radio" accessibilityState={{ checked: on }}>
        <View style={styles.roomHead}>
          <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={on ? Colors.primary : Colors.textMuted} />
          <View style={styles.flex}>
            <Text style={styles.roomName}>{room.name}</Text>
            <Text style={styles.roomMeta}>{t('st.sleeps', { count: room.capacity })} · {t('st.unitsOf', { count: room.units })}</Text>
          </View>
          <View style={styles.right}>
            <Text style={styles.roomPrice}>{inr(room.price)}</Text>
            <Text style={styles.roomMeta}>{t('st.perNight')}</Text>
          </View>
        </View>
        {!!room.description && <Text style={styles.roomDesc}>{room.description}</Text>}
        {room.amenities.length > 0 && (
          <View style={styles.ams}>
            {room.amenities.map(a => (
              <View key={a} style={styles.amSm}>
                <Icon name={amenityIcon(a)} size={12} color={Colors.textSecondary} />
                <Text style={styles.amSmText}>{amenityLabel(t, a)}</Text>
              </View>
            ))}
          </View>
        )}
      </PressableScale>
    </View>
  );
};

export const StayDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { stayId, roomId: wantedRoom } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const userId = useAuthStore(s => s.user?.id);
  const { data: stay, isLoading } = useQuery({
    queryKey: ['stay', stayId],
    queryFn: () => fetchStay(stayId),
    placeholderData: () => qc.getQueryData<Stay[]>(['stays'])?.find(s => s.id === stayId),
  });

  const rooms = (stay?.rooms ?? []).filter(r => r.active);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [guests, setGuests] = useState(2);
  const [count, setCount] = useState(1);
  useEffect(() => {
    if (!roomId && rooms.length) setRoomId(rooms.find(r => r.id === wantedRoom)?.id ?? rooms[0].id);
  }, [roomId, rooms, wantedRoom]);

  const room = rooms.find(r => r.id === roomId) ?? null;
  const quoteQ = useQuery({
    queryKey: ['stayQuote', roomId, checkIn, checkOut, count],
    queryFn: () => quoteStay(roomId!, checkIn!, checkOut!, count),
    enabled: !!roomId && !!checkIn && !!checkOut,
  });

  const scrollY = useRef(new Animated.Value(0)).current;

  if (isLoading && !stay) return <DetailSkeleton />;
  if (!stay) return <NotFound label={t('st.title')} onBack={() => navigation.goBack()} />;

  const hosting = !!userId && stay.ownerId === userId;
  const maxGuests = room ? room.capacity * count : 1;
  const quote = quoteQ.data;
  const soldOut = !!quote && quote.unitsLeft < count;
  const tooShort = !!quote && quote.nights < quote.minNights;
  const tooMany = guests > maxGuests;
  const problem = !checkIn || !checkOut ? null
    : soldOut ? (quote!.unitsLeft === 0 ? t('st.soldOut') : t('st.onlyLeft', { count: quote!.unitsLeft }))
      : tooShort ? t('st.minNights', { count: quote!.minNights })
        : tooMany ? t('st.tooManyGuests', { count: maxGuests })
          : null;
  const canBook = !!room && !!quote && !problem && !hosting && stay.verified && stay.active;

  const facts = [
    stay.address ? { key: 'addr', icon: 'map-marker-outline', text: stay.address, onPress: stay.lat ? () => openMaps(stay.lat ?? 0, stay.lng ?? 0, stay.name) : undefined, trail: stay.lat ? 'directions' : undefined } : null,
    { key: 'times', icon: 'clock-outline', text: t('st.times', { in: fmtClock(stay.checkInTime), out: fmtClock(stay.checkOutTime) }) },
    stay.farmName ? { key: 'farm', icon: 'barn', text: t('st.onFarm', { farm: stay.farmName }), onPress: stay.farmId ? () => navigation.navigate('Tabs', { screen: 'Discover', params: { screen: 'FarmProfile', params: { farmId: stay.farmId! } } }) : undefined, trail: 'chevron-right' } : null,
    stay.contactPhone ? { key: 'phone', icon: 'phone-outline', text: stay.contactPhone, onPress: () => callNumber(stay.contactPhone!), trail: 'phone' } : null,
  ].filter(Boolean) as { key: string; icon: string; text: string; onPress?: () => void; trail?: string }[];

  const book = () => navigation.navigate('BookStay', { stayId, roomId: room!.id, checkIn: checkIn!, checkOut: checkOut!, guests, rooms: count });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <DetailHero
          scrollY={scrollY}
          images={stay.farmPhotos.length ? stay.farmPhotos : stay.gallery}
          height={320}
          onBack={() => navigation.goBack()}
          onShare={() => shareText(t('st.shareMsg', { name: stay.name, place: stay.address, price: inr(stay.priceFrom) }))}
          saveItem={{ id: stay.id, kind: 'stay', title: stay.name, subtitle: stay.address, image: stay.cover }}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {stay.farmName ? <GlyphText name="wheat" style={styles.kicker}>{stay.farmName}</GlyphText> : <Text style={styles.kicker}>{t('st.kicker')}</Text>}
          <Text style={styles.title}>{stay.name}</Text>
          <Text style={styles.fromPrice}>{t('st.fromNight', { price: inr(stay.priceFrom) })}</Text>

          {hosting && !stay.verified && (
            <Notice tone={stay.rejectionReason ? 'warn' : 'info'} icon="progress-clock" style={styles.mt}
              text={stay.rejectionReason ? t('st.host.rejected', { reason: stay.rejectionReason }) : t('st.host.pendingNote')} />
          )}
          {!stay.active && <Notice tone="warn" icon="pause-circle-outline" text={t('st.paused')} style={styles.mt} />}

          <View style={styles.facts}>
            {facts.map(f => (
              <PressableScale key={f.key} style={styles.fact} onPress={f.onPress} disabled={!f.onPress} to={0.98}>
                <View style={styles.factIcon}><Icon name={f.icon} size={18} color={Colors.primary} /></View>
                <Text style={styles.factText}>{f.text}</Text>
                {f.trail && <Icon name={f.trail} size={18} color={Colors.primary} />}
              </PressableScale>
            ))}
          </View>

          {!!stay.description && (
            <>
              <Text style={styles.sectionTitle}>{t('st.about')}</Text>
              <Text style={styles.description}>{stay.description}</Text>
            </>
          )}

          {stay.amenities.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>{t('st.amenities')}</Text>
              <View style={styles.amGrid}>
                {stay.amenities.map(a => (
                  <View key={a} style={styles.amItem}>
                    <Icon name={amenityIcon(a)} size={20} color={Colors.primary} />
                    <Text style={styles.amItemText}>{amenityLabel(t, a)}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>{t('st.roomsAtFarm')} · {rooms.length}</Text>
          <Text style={styles.sectionSub}>{t('st.chooseRoom')}</Text>
          <View style={styles.rooms}>
            {rooms.map(r => <RoomCard key={r.id} room={r} on={r.id === roomId} onPress={() => setRoomId(r.id)} />)}
            {!rooms.length && <Text style={styles.description}>{t('st.noRooms')}</Text>}
          </View>

          {hosting ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('st.host.youHost')}</Text>
              <PrimaryButton label={t('st.host.manage')} icon="clipboard-list-outline" onPress={() => navigation.navigate('ManageStay', { stayId })} style={styles.mt} />
              <PrimaryButton label={t('st.host.edit')} icon="pencil-outline" variant="outline" onPress={() => navigation.navigate('HostStay', { stayId })} style={styles.mt} />
            </View>
          ) : rooms.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('st.yourTrip')}</Text>
              <View style={styles.mt} />
              <DateRangeField checkIn={checkIn} checkOut={checkOut} onChange={(a, b) => { setCheckIn(a); setCheckOut(b); }} />
              <Stepper label={t('st.guests')} sub={room ? t('st.maxGuests', { count: maxGuests }) : undefined} value={guests} min={1} max={Math.max(1, maxGuests)} onChange={setGuests} />
              <Stepper label={t('st.rooms')} sub={room?.name} value={count} min={1} max={Math.max(1, room?.units ?? 1)}
                onChange={n => { setCount(n); if (room && guests > room.capacity * n) setGuests(room.capacity * n); }} />
              {!!problem && <Notice tone="warn" icon="alert-circle-outline" text={problem} style={styles.mt} />}
            </View>
          )}

          {!!stay.houseRules && (
            <>
              <Text style={styles.sectionTitle}>{t('st.houseRules')}</Text>
              <Text style={styles.description}>{stay.houseRules}</Text>
            </>
          )}

          <Text style={styles.sectionTitle}>{t('st.cancellation')}</Text>
          <View style={styles.policy}>
            <Text style={styles.policyName}>{t(`st.preset.${stay.preset}`)}</Text>
            {policyLines(t, stay.preset).map(l => <Text key={l} style={styles.policyLine}>•  {l}</Text>)}
          </View>

          <ReviewsSection type="stay" id={stayId} />
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} title={stay.name} heroHeight={320} onBack={() => navigation.goBack()} />
      {!hosting && rooms.length > 0 && (
        <BottomBar bottomInset={insets.bottom}>
          <View style={styles.flex}>
            {quote && !problem ? (
              <>
                <Text style={styles.barTotal}>{inr(quote.total)}</Text>
                <Text style={styles.barSub}>{t('st.nights', { count: quote.nights })} · {t('st.roomCount', { count })}</Text>
              </>
            ) : (
              <Text style={styles.barSub}>{checkIn && checkOut ? (quoteQ.isFetching ? t('st.checking') : ' ') : t('st.pickDatesHint')}</Text>
            )}
          </View>
          <PrimaryButton label={t('st.reserve')} icon="calendar-check" disabled={!canBook} busy={quoteQ.isFetching} onPress={book} />
        </BottomBar>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  off: { opacity: 0.4 },
  mt: { marginTop: 12 },
  scroll: { paddingBottom: 140 },
  sheet: { marginTop: -36, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 14 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 18 },
  kicker: { alignSelf: 'flex-start', fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, marginBottom: 8, overflow: 'hidden' },
  title: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.8, lineHeight: 34 },
  fromPrice: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primary, marginTop: 6 },
  facts: { marginTop: 16, gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  factIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  factText: { flex: 1, fontSize: FontSize.md, color: Colors.textSecondary },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 26, marginBottom: 10 },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 25 },
  amGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  amItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 10 },
  amItemText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain },
  rooms: { gap: 12 },
  sectionSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: -6, marginBottom: 12 },
  room: { borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border, overflow: 'hidden' },
  roomOn: { borderColor: Colors.primary, backgroundColor: '#F7FBF5' },
  roomBody: { padding: 14 },
  roomGallery: { width: '100%', aspectRatio: 16 / 10, backgroundColor: Colors.primaryLight },
  roomPhoto: { height: '100%', backgroundColor: Colors.primaryLight },
  roomCounter: { position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, backgroundColor: 'rgba(0,0,0,0.55)' },
  roomCounterText: { fontSize: FontSize.xs, fontWeight: '700', color: '#fff' },
  roomNoPhoto: { height: 96, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: Colors.background },
  roomNoPhotoText: { fontSize: FontSize.xs, color: Colors.textMuted },
  roomHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roomName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  roomMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  roomPrice: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.primaryDark },
  roomDesc: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 8, lineHeight: 20 },
  ams: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  amSm: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, backgroundColor: Colors.background },
  amSmText: { fontSize: FontSize.xs, color: Colors.textSecondary },
  card: { marginTop: 24, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  stepLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  stepSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  stepCtrls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, minWidth: 22, textAlign: 'center' },
  policy: { padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.surface, gap: 4 },
  policyName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginBottom: 4 },
  policyLine: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  barTotal: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain },
  barSub: { fontSize: FontSize.xs, color: Colors.textMuted },
});
