import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { CheckRow, ChoiceChips, Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { PhotoStrip } from '../../components/stays/PhotoStrip';
import { AMENITIES, amenityLabel, policyLines } from '../../components/stays/stayKit';
import { CancellationPreset, fetchMyFarmsForStay, fetchMyStays, fmtClock, removeRoom, RoomInput, saveStay } from '../../services/api/stays';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<AppStackParams, 'HostStay'>;

const CHECK_IN_TIMES = ['11:00', '12:00', '13:00', '14:00', '15:00'];
const CHECK_OUT_TIMES = ['09:00', '10:00', '11:00', '12:00'];
const PRESETS: CancellationPreset[] = ['flexible', 'moderate', 'strict'];
const int = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

type RoomDraft = Omit<RoomInput, 'capacity' | 'units' | 'price'> & { key: string; capacity: string; units: string; price: string; open: boolean };
const newRoom = (): RoomDraft => ({ key: Math.random().toString(36).slice(2), name: '', description: '', capacity: '2', units: '1', price: '', photos: [], amenities: [], active: true, open: true });
const toggle = (xs: string[], k: string) => (xs.includes(k) ? xs.filter(x => x !== k) : [...xs, k]);

export const HostStayScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const stayId = route.params?.stayId;
  const editing = !!stayId;

  const mineQ = useQuery({ queryKey: ['myStays'], queryFn: fetchMyStays, enabled: editing });
  const farmsQ = useQuery({ queryKey: ['myFarmsForStay'], queryFn: fetchMyFarmsForStay });
  const existing = mineQ.data?.find(s => s.id === stayId);

  const [cover, setCover] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [farmId, setFarmId] = useState<string>('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [checkInTime, setCheckInTime] = useState('12:00');
  const [checkOutTime, setCheckOutTime] = useState('11:00');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [rules, setRules] = useState('');
  const [preset, setPreset] = useState<CancellationPreset>('moderate');
  const [active, setActive] = useState(true);
  const [rooms, setRooms] = useState<RoomDraft[]>([newRoom()]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setCover(existing.cover ? [existing.cover] : []);
    setPhotos(existing.photos.filter(p => p !== existing.cover));
    setName(existing.name);
    setDescription(existing.description);
    setAddress(existing.address);
    setFarmId(existing.farmId ?? '');
    setAmenities(existing.amenities);
    setCheckInTime(existing.checkInTime);
    setCheckOutTime(existing.checkOutTime);
    setPhone(existing.contactPhone ?? '');
    setRules(existing.houseRules);
    setPreset(existing.preset);
    setActive(existing.active);
    setRooms(existing.rooms.map(r => ({ ...r, key: r.id, capacity: String(r.capacity), units: String(r.units), price: String(r.price), open: false })));
  }, [existing]);

  const setRoom = (key: string, patch: Partial<RoomDraft>) => setRooms(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const dropRoom = (r: RoomDraft) =>
    Alert.alert(t('st.form.removeRoomTitle', { name: r.name || t('st.form.room') }), r.id ? t('st.form.removeRoomBody') : undefined, [
      { text: t('st.cancel.keep'), style: 'cancel' },
      { text: t('st.form.remove'), style: 'destructive', onPress: () => { setRooms(rs => rs.filter(x => x.key !== r.key)); if (r.id) setRemoved(x => [...x, r.id!]); } },
    ]);

  const validate = (): string | null => {
    if (!cover.length) return t('st.form.errCover');
    if (name.trim().length < 4) return t('st.form.errName');
    if (description.trim().length < 30) return t('st.form.errDescription');
    if (address.trim().length < 5) return t('st.form.errAddress');
    if (!/^[0-9+ ]{10,15}$/.test(phone.trim())) return t('st.form.errPhone');
    const live = rooms.filter(r => r.active);
    if (!live.length) return t('st.form.errRooms');
    for (const r of rooms) {
      const label = r.name.trim() || t('st.form.room');
      if (r.name.trim().length < 2) return t('st.form.errRoomName');
      if (!(int(r.capacity) >= 1 && int(r.capacity) <= 30)) return t('st.form.errCapacity', { room: label });
      if (!(int(r.units) >= 1 && int(r.units) <= 50)) return t('st.form.errUnits', { room: label });
      if (!(int(r.price) > 0)) return t('st.form.errPrice', { room: label });
    }
    return null;
  };

  const save = async () => {
    const err = validate();
    setError(err);
    if (err) { toast.error(err); return; }
    setBusy(true);
    try {
      for (const id of removed) {
        const how = await removeRoom(id);
        if (how === 'hidden') toast.info(t('st.form.roomHidden'));
      }
      await saveStay(stayId, {
        name, description, address, cover: cover[0] ?? null, photos: [...cover, ...photos], amenities, houseRules: rules,
        checkInTime, checkOutTime, contactPhone: phone, preset, farmId: farmId || null, active,
      }, rooms.map(r => ({
        id: r.id, name: r.name, description: r.description, capacity: int(r.capacity), units: int(r.units), price: int(r.price),
        photos: r.photos, amenities: r.amenities, active: r.active,
      })));
      qc.invalidateQueries({ queryKey: ['myStays'] });
      qc.invalidateQueries({ queryKey: ['stays'] });
      qc.invalidateQueries({ queryKey: ['stay', stayId] });
      setRemoved([]);
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const live = editing && existing?.verified;
    return (
      <View style={[styles.root, styles.doneWrap, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.doneIcon}><Icon name={live ? 'check-circle-outline' : 'progress-clock'} size={56} color={Colors.primary} /></View>
        <Text style={styles.doneTitle}>{live ? t('st.form.savedTitle') : t('st.form.submittedTitle')}</Text>
        <Text style={styles.doneBody}>{live ? t('st.form.savedBody') : t('st.form.submittedBody')}</Text>
        <PrimaryButton label={t('st.host.myStays')} icon="home-group" onPress={() => navigation.replace('MyStays')} style={styles.doneBtn} />
        <PrimaryButton label={t('st.done')} variant="outline" onPress={() => navigation.goBack()} style={styles.doneBtn} />
      </View>
    );
  }

  if (editing && mineQ.isLoading) {
    return <View style={[styles.root, styles.center]}><ActivityIndicator color={Colors.primary} /></View>;
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={editing ? t('st.form.editTitle') : t('st.form.title')} subtitle={t('st.form.subtitle')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!!existing?.rejectionReason && !existing.verified && (
          <Notice tone="warn" icon="alert-circle-outline" text={t('st.host.rejected', { reason: existing.rejectionReason })} style={styles.mb} />
        )}

        <Text style={styles.label}>{t('st.form.cover')} <Text style={styles.req}>*</Text></Text>
        <Text style={styles.hint}>{t('st.form.coverHint')}</Text>
        <PhotoStrip photos={cover} onChange={setCover} max={1} wide size={120} addLabel={t('st.form.addCover')} removeLabel={t('st.form.removePhoto')} />

        <Text style={styles.label}>{t('st.form.gallery')}</Text>
        <PhotoStrip photos={photos} onChange={setPhotos} max={8} addLabel={t('st.form.addPhoto')} removeLabel={t('st.form.removePhoto')} />

        <Field label={t('st.form.name')} placeholder={t('st.form.namePh')} value={name} onChangeText={setName} required maxLength={100} />
        <Field label={t('st.form.description')} placeholder={t('st.form.descriptionPh')} value={description} onChangeText={setDescription} multiline required maxLength={2000} />
        <Field label={t('st.form.address')} placeholder={t('st.form.addressPh')} value={address} onChangeText={setAddress} icon="map-marker-outline" required />

        {(farmsQ.data?.length ?? 0) > 0 && (
          <>
            <Text style={styles.label}>{t('st.form.farm')}</Text>
            <View style={styles.mb}>
              <ChoiceChips options={(farmsQ.data ?? []).map(f => ({ key: f.id, label: f.name, icon: 'barn' }))} value={farmId} onChange={k => setFarmId(k === farmId ? '' : k)} />
            </View>
          </>
        )}

        <Text style={styles.label}>{t('st.amenities')}</Text>
        <View style={styles.mb}>
          <ChoiceChips multi options={AMENITIES.map(a => ({ key: a.key, label: amenityLabel(t, a.key), icon: a.icon }))} value={amenities} onChange={k => setAmenities(x => toggle(x, k))} />
        </View>

        <Text style={styles.label}>{t('st.checkIn')}</Text>
        <View style={styles.mb}>
          <ChoiceChips options={CHECK_IN_TIMES.map(x => ({ key: x, label: fmtClock(x) }))} value={checkInTime} onChange={setCheckInTime} />
        </View>
        <Text style={styles.label}>{t('st.checkOut')}</Text>
        <View style={styles.mb}>
          <ChoiceChips options={CHECK_OUT_TIMES.map(x => ({ key: x, label: fmtClock(x) }))} value={checkOutTime} onChange={setCheckOutTime} />
        </View>

        <Field label={t('st.form.phone')} value={phone} onChangeText={setPhone} icon="phone-outline" keyboardType="phone-pad" required maxLength={15} hint={t('st.form.phoneHint')} />
        <Field label={t('st.houseRules')} placeholder={t('st.form.rulesPh')} value={rules} onChangeText={setRules} multiline maxLength={1500} />

        <Text style={styles.label}>{t('st.cancellation')}</Text>
        <ChoiceChips<CancellationPreset> options={PRESETS.map(p => ({ key: p, label: t(`st.preset.${p}`) }))} value={preset} onChange={setPreset} />
        <View style={styles.policy}>
          {policyLines(t, preset).map(l => <Text key={l} style={styles.policyLine}>•  {l}</Text>)}
        </View>

        <View style={styles.roomsHead}>
          <Text style={styles.section}>{t('st.form.rooms')}</Text>
          <Text style={styles.hint}>{t('st.form.roomsHint')}</Text>
        </View>
        {rooms.map((r, i) => (
          <View key={r.key} style={[styles.room, !r.active && styles.roomOff]}>
            <PressableScale style={styles.roomTop} onPress={() => setRoom(r.key, { open: !r.open })} to={0.99}>
              <View style={styles.roomNum}><Text style={styles.roomNumText}>{i + 1}</Text></View>
              <View style={styles.flex}>
                <Text style={styles.roomName}>{r.name || t('st.form.newRoom')}</Text>
                <Text style={styles.hint}>{r.price ? `₹${r.price} · ` : ''}{t('st.sleeps', { count: int(r.capacity) || 0 })} · {t('st.unitsOf', { count: int(r.units) || 0 })}</Text>
              </View>
              <Icon name={r.open ? 'chevron-up' : 'chevron-down'} size={22} color={Colors.textMuted} />
            </PressableScale>
            {r.open && (
              <View style={styles.roomBody}>
                <PhotoStrip photos={r.photos} onChange={p => setRoom(r.key, { photos: p })} max={6} size={84} addLabel={t('st.form.addRoomPhoto')} removeLabel={t('st.form.removePhoto')} />
                <Field label={t('st.form.roomName')} placeholder={t('st.form.roomNamePh')} value={r.name} onChangeText={v => setRoom(r.key, { name: v })} required maxLength={60} />
                <Field label={t('st.form.roomDesc')} placeholder={t('st.form.roomDescPh')} value={r.description} onChangeText={v => setRoom(r.key, { description: v })} multiline maxLength={500} />
                <View style={styles.row}>
                  <View style={styles.flex}><Field label={t('st.form.price')} placeholder="2500" value={r.price} onChangeText={v => setRoom(r.key, { price: v })} keyboardType="number-pad" required maxLength={6} /></View>
                  <View style={styles.flex}><Field label={t('st.form.capacity')} value={r.capacity} onChangeText={v => setRoom(r.key, { capacity: v })} keyboardType="number-pad" required maxLength={2} /></View>
                  <View style={styles.flex}><Field label={t('st.form.units')} value={r.units} onChangeText={v => setRoom(r.key, { units: v })} keyboardType="number-pad" required maxLength={2} /></View>
                </View>
                <Text style={styles.label}>{t('st.form.roomAmenities')}</Text>
                <View style={styles.mb}>
                  <ChoiceChips multi options={AMENITIES.slice(4, 8).map(a => ({ key: a.key, label: amenityLabel(t, a.key), icon: a.icon }))} value={r.amenities}
                    onChange={k => setRoom(r.key, { amenities: toggle(r.amenities, k) })} />
                </View>
                {!!r.id && <CheckRow label={t('st.form.roomOpen')} checked={r.active} onToggle={() => setRoom(r.key, { active: !r.active })} />}
                {rooms.length > 1 && (
                  <PressableScale style={styles.removeRoom} onPress={() => dropRoom(r)}>
                    <Icon name="delete-outline" size={18} color={Colors.error} />
                    <Text style={styles.removeText}>{t('st.form.removeRoom')}</Text>
                  </PressableScale>
                )}
              </View>
            )}
          </View>
        ))}
        <PrimaryButton label={t('st.form.addRoom')} icon="plus" variant="outline" onPress={() => setRooms(rs => [...rs.map(x => ({ ...x, open: false })), newRoom()])} style={styles.mt} />

        {editing && <View style={styles.mt}><CheckRow label={t('st.form.acceptBookings')} checked={active} onToggle={() => setActive(v => !v)} /></View>}

        {!!error && <Notice tone="error" icon="alert-circle-outline" text={error} style={styles.mt} />}
        {!existing?.verified && <Notice tone="info" icon="shield-check-outline" text={t('st.form.reviewNote')} style={styles.mt} />}
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={editing ? t('st.form.save') : t('st.form.submit')} icon="send" busy={busy} onPress={save} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 10 },
  mt: { marginTop: 14 },
  mb: { marginBottom: 16 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 130 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginBottom: 8 },
  req: { color: Colors.error },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: 8, lineHeight: 17 },
  policy: { marginTop: 10, marginBottom: 8, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface },
  policyLine: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  roomsHead: { marginTop: 18 },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginBottom: 4 },
  room: { marginTop: 10, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  roomOff: { opacity: 0.6 },
  roomTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  roomNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  roomNumText: { fontWeight: '900', color: Colors.primaryDark },
  roomName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  roomBody: { paddingHorizontal: 14, paddingBottom: 14 },
  removeRoom: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8, paddingVertical: 6 },
  removeText: { color: Colors.error, fontWeight: '800', fontSize: FontSize.sm },
  doneWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  doneIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginTop: 20, textAlign: 'center' },
  doneBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 10, textAlign: 'center', lineHeight: 23 },
  doneBtn: { alignSelf: 'stretch', marginTop: 14 },
});
