import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { CheckRow, ChoiceChips, Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { DateTimeField } from '../../components/events/DateTimeField';
import { fetchEventCategories, fetchMyHostedEvents, HostEventInput, submitEvent, updateHostedEvent } from '../../services/api/events';
import { pickAndUploadPhotos } from '../../lib/upload';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<AppStackParams, 'HostEvent'>;

const MAX_PHOTOS = 5;
const int = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

export const HostEventScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const eventId = route.params?.eventId;
  const editing = !!eventId;

  const catsQ = useQuery({ queryKey: ['eventCategories'], queryFn: fetchEventCategories });
  const mineQ = useQuery({ queryKey: ['hostedEvents'], queryFn: fetchMyHostedEvents, enabled: editing });
  const existing = mineQ.data?.find(e => e.id === eventId);

  const [photos, setPhotos] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);
  const [closes, setCloses] = useState<Date | null>(null);
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [bring, setBring] = useState('');
  const [capacity, setCapacity] = useState('');
  const [paid, setPaid] = useState<'free' | 'paid'>('free');
  const [adultPrice, setAdultPrice] = useState('');
  const [kidPrice, setKidPrice] = useState('');
  const [hostName, setHostName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [parking, setParking] = useState(false);
  const [pets, setPets] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setPhotos(existing.images);
    setName(existing.title);
    setCategoryId(existing.categoryId ?? '');
    setStart(new Date(existing.startIso));
    setEnd(existing.endIso ? new Date(existing.endIso) : null);
    setCloses(existing.registrationClosesAt ? new Date(existing.registrationClosesAt) : null);
    setAddress(existing.address);
    setDescription(existing.description);
    setBring(existing.whatToBring ?? '');
    setCapacity(existing.capacity ? String(existing.capacity) : '');
    const tk = existing.tickets[0];
    setPaid(tk && tk.adultPrice > 0 ? 'paid' : 'free');
    setAdultPrice(tk ? String(tk.adultPrice) : '');
    setKidPrice(tk && tk.kidPrice ? String(tk.kidPrice) : '');
    setHostName(existing.organizer);
    setPhone(existing.contactPhone ?? '');
    setParking(!!existing.parking);
    setPets(!!existing.petFriendly);
  }, [existing]);

  const addPhotos = async () => {
    setUploading(true);
    try {
      const urls = await pickAndUploadPhotos('events', MAX_PHOTOS - photos.length);
      setPhotos(p => [...p, ...urls].slice(0, MAX_PHOTOS));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const validate = (): string | null => {
    if (name.trim().length < 4) return t('ev.form.errName');
    if (!start) return t('ev.form.errStart');
    if (start.getTime() < Date.now() + 60 * 60 * 1000) return t('ev.form.errStartSoon');
    if (end && end.getTime() <= start.getTime()) return t('ev.form.errEnd');
    if (closes && closes.getTime() > start.getTime()) return t('ev.form.errCloses');
    if (address.trim().length < 5) return t('ev.form.errAddress');
    if (description.trim().length < 20) return t('ev.form.errDescription');
    if (capacity.trim() && !(int(capacity) > 0)) return t('ev.form.errCapacity');
    if (paid === 'paid' && !(int(adultPrice) > 0)) return t('ev.form.errPrice');
    if (paid === 'paid' && kidPrice.trim() && Number.isNaN(int(kidPrice))) return t('ev.form.errPrice');
    if (!/^[0-9+ ]{10,15}$/.test(phone.trim())) return t('ev.form.errPhone');
    return null;
  };

  const save = async () => {
    const err = validate();
    setError(err);
    // The inline notice sits at the end of a long form, so also flash it where the user is looking.
    if (err) { toast.error(err); return; }
    const input: HostEventInput = {
      name, categoryId: categoryId || null, start: start!, end, registrationCloses: closes, address, description,
      whatToBring: bring, capacity: capacity.trim() ? int(capacity) : null, contactPhone: phone, hostName, photos,
      parking, petFriendly: pets,
      price: paid === 'paid' ? { adult: int(adultPrice), kid: kidPrice.trim() ? int(kidPrice) : 0 } : null,
    };
    setBusy(true);
    try {
      if (editing) await updateHostedEvent(eventId!, input);
      else await submitEvent(input);
      qc.invalidateQueries({ queryKey: ['hostedEvents'] });
      qc.invalidateQueries({ queryKey: ['event', eventId] });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <View style={[styles.root, styles.doneWrap, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.doneIcon}><Icon name="calendar-check" size={56} color={Colors.primary} /></View>
        <Text style={styles.doneTitle}>{t('ev.form.submittedTitle')}</Text>
        <Text style={styles.doneBody}>{t('ev.form.submittedBody')}</Text>
        <PrimaryButton label={t('ev.host.myEvents')} icon="calendar-account" onPress={() => navigation.replace('HostedEvents')} style={styles.doneBtn} />
        <PrimaryButton label={t('ev.done')} variant="outline" onPress={() => navigation.goBack()} style={styles.doneBtn} />
      </View>
    );
  }

  if (editing && mineQ.isLoading) {
    return <View style={[styles.root, styles.center]}><ActivityIndicator color={Colors.primary} /></View>;
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={editing ? t('ev.form.editTitle') : t('ev.form.title')} subtitle={t('ev.form.subtitle')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {existing?.review === 'rejected' && (
          <Notice tone="warn" icon="alert-circle-outline" text={t('ev.host.rejected', { reason: existing.rejectionReason ?? '' })} style={styles.mb} />
        )}

        <Text style={styles.label}>{t('ev.form.photos')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
          {photos.map((p, i) => (
            <View key={p} style={styles.photo}>
              <SmartImage uri={p} style={StyleSheet.absoluteFill} />
              {i === 0 && <Text style={styles.cover}>{t('ev.form.cover')}</Text>}
              <PressableScale style={styles.removePhoto} onPress={() => setPhotos(ps => ps.filter(x => x !== p))} accessibilityLabel={t('ev.form.removePhoto')}>
                <Icon name="close" size={14} color="#fff" />
              </PressableScale>
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <PressableScale style={[styles.photo, styles.addPhoto]} onPress={addPhotos} disabled={uploading}>
              {uploading ? <ActivityIndicator color={Colors.primary} /> : (
                <>
                  <Icon name="camera-plus-outline" size={26} color={Colors.primary} />
                  <Text style={styles.addText}>{t('ev.form.addPhoto')}</Text>
                </>
              )}
            </PressableScale>
          )}
        </ScrollView>

        <Field label={t('ev.form.name')} placeholder={t('ev.form.namePh')} value={name} onChangeText={setName} required maxLength={120} />

        <Text style={styles.label}>{t('ev.form.category')}</Text>
        <View style={styles.mb}>
          <ChoiceChips options={(catsQ.data ?? []).map(c => ({ key: c.id, label: c.name }))} value={categoryId} onChange={k => setCategoryId(k === categoryId ? '' : k)} />
        </View>

        <DateTimeField label={t('ev.form.start')} value={start} onChange={d => { setStart(d); if (d && end && end <= d) setEnd(null); }} minDate={new Date()} required />
        <DateTimeField label={t('ev.form.end')} value={end} onChange={setEnd} minDate={start ?? new Date()} clearable defaultHour={(start?.getHours() ?? 9) + 3}
          hint={t('ev.form.endHint')} />
        <DateTimeField label={t('ev.form.closes')} value={closes} onChange={setCloses} minDate={new Date()} clearable defaultHour={18}
          hint={t('ev.form.closesHint')} />

        <Field label={t('ev.form.address')} placeholder={t('ev.form.addressPh')} value={address} onChangeText={setAddress} icon="map-marker-outline" required />
        <Field label={t('ev.form.description')} placeholder={t('ev.form.descriptionPh')} value={description} onChangeText={setDescription} multiline required
          hint={t('ev.form.descriptionHint')} />
        <Field label={t('ev.form.bring')} placeholder={t('ev.form.bringPh')} value={bring} onChangeText={setBring} multiline />
        <Field label={t('ev.form.capacity')} placeholder="30" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" icon="account-group-outline"
          hint={t('ev.form.capacityHint')} maxLength={5} />

        <Text style={styles.label}>{t('ev.form.entry')}</Text>
        <View style={styles.mb}>
          <ChoiceChips<'free' | 'paid'> options={[{ key: 'free', label: t('ev.form.free'), icon: 'gift-outline' }, { key: 'paid', label: t('ev.form.paid'), icon: 'cash' }]}
            value={paid} onChange={setPaid} />
        </View>
        {paid === 'paid' && (
          <View style={styles.row}>
            <View style={styles.flex}><Field label={t('ev.form.adultPrice')} placeholder="500" value={adultPrice} onChangeText={setAdultPrice} keyboardType="number-pad" required maxLength={6} /></View>
            <View style={styles.flex}><Field label={t('ev.form.kidPrice')} placeholder="0" value={kidPrice} onChangeText={setKidPrice} keyboardType="number-pad" maxLength={6} /></View>
          </View>
        )}
        {paid === 'paid' && <Notice tone="info" icon="cash" text={t('ev.form.payNote')} style={styles.mb} />}

        <Field label={t('ev.form.hostName')} value={hostName} onChangeText={setHostName} icon="account-outline" />
        <Field label={t('ev.form.phone')} value={phone} onChangeText={setPhone} icon="phone-outline" keyboardType="phone-pad" required maxLength={15}
          hint={t('ev.form.phoneHint')} />
        <CheckRow label={t('eventDetail.parking')} checked={parking} onToggle={() => setParking(v => !v)} />
        <CheckRow label={t('eventDetail.petFriendly')} checked={pets} onToggle={() => setPets(v => !v)} />

        {!!error && <Notice tone="error" icon="alert-circle-outline" text={error} style={styles.mt} />}
        <Notice tone="info" icon="shield-check-outline" text={t('ev.form.reviewNote')} style={styles.mt} />
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={editing ? t('ev.form.resubmit') : t('ev.form.submit')} icon="send" busy={busy} disabled={uploading} onPress={save} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  mt: { marginTop: 12 },
  mb: { marginBottom: 16 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginBottom: 8 },
  photos: { gap: 10, paddingBottom: 18 },
  photo: { width: 104, height: 104, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.primaryLight },
  addPhoto: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary },
  addText: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.primary, marginTop: 4 },
  cover: { position: 'absolute', left: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 10, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  removePhoto: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  doneWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  doneIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginTop: 20, textAlign: 'center' },
  doneBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 10, textAlign: 'center', lineHeight: 23 },
  doneBtn: { alignSelf: 'stretch', marginTop: 14 },
});
