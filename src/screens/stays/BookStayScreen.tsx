import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { createStayBooking, fetchStay, fmtClock, fmtDay, payForBooking, quoteStay } from '../../services/api/stays';
import { useAuthStore } from '../../store/useAuthStore';
import { Field, TopBar } from '../../components/common/ui';
import { SmartImage } from '../../components/common/SmartImage';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { BottomBar, Notice, PrimaryButton, Row } from '../../components/shop/ShopKit';
import { inr, policyLines } from '../../components/stays/stayKit';
import { CouponBox } from '../../components/common/CouponBox';
import type { AppliedCoupon } from '../../services/api/coupons';

type Props = NativeStackScreenProps<AppStackParams, 'BookStay'>;

export const BookStayScreen: React.FC<Props> = ({ navigation, route }) => {
  const { stayId, roomId, checkIn, checkOut, guests, rooms } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const stayQ = useQuery({ queryKey: ['stay', stayId], queryFn: () => fetchStay(stayId) });
  const quoteQ = useQuery({ queryKey: ['stayQuote', roomId, checkIn, checkOut, rooms], queryFn: () => quoteStay(roomId, checkIn, checkOut, rooms) });

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  // Once a booking is created we keep paying for that same booking, so a retry never double-books.
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string } | null>(null);
  const [refunded, setRefunded] = useState<string | null>(null);

  const stay = stayQ.data;
  const room = stay?.rooms.find(r => r.id === roomId);
  const quote = quoteQ.data;
  const discount = quote && coupon ? Math.min(coupon.discount, quote.total) : 0;
  const payable = quote ? quote.total - discount : 0;
  const phoneOk = /^[0-9+ ]{10,15}$/.test(phone.trim());
  const canPay = !!quote && name.trim().length > 1 && phoneOk && !busy;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['myStayBookings'] });
    qc.invalidateQueries({ queryKey: ['stayQuote'] });
  };

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      let id = bookingId;
      if (!id) {
        const b = await createStayBooking({ roomId, checkIn, checkOut, guests, rooms, name, phone, notes, coupon: coupon?.code ?? null });
        if (b.status === 'confirmed') { refresh(); setDone({ code: b.code }); return; }
        id = b.id;
        setBookingId(id);
      }
      const res = await payForBooking(id, `${stay?.name ?? ''} · ${room?.name ?? ''}`);
      refresh();
      if (res.kind === 'paid') setDone({ code: res.code });
      else if (res.kind === 'refunded') setRefunded(res.message);
      else if (res.kind === 'closed') setError(t('st.book.notPaid'));
      else setError(res.message);
    } catch (e) {
      const msg = (e as Error).message;
      // The hold ran out: the next tap starts a fresh booking.
      if (/hold ran out|not waiting for payment/i.test(msg)) setBookingId(null);
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  if (done || refunded) {
    return (
      <View style={[styles.root, styles.doneWrap, { paddingBottom: insets.bottom + 24 }]}>
        <View style={[styles.doneIcon, !!refunded && styles.doneIconWarn]}>
          <Icon name={refunded ? 'cash-refund' : 'home-heart'} size={56} color={refunded ? Colors.warning : Colors.primary} />
        </View>
        <Text style={styles.doneTitle}>{refunded ? t('st.book.soldTitle') : t('st.book.doneTitle')}</Text>
        <Text style={styles.doneBody}>{refunded ?? t('st.book.doneBody', { stay: stay?.name ?? '', date: fmtDay(checkIn), time: fmtClock(stay?.checkInTime ?? '12:00') })}</Text>
        {done && (
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>{t('st.bookingCode')}</Text>
            <Text style={styles.code} selectable>{done.code}</Text>
            <Text style={styles.codeHint}>{t('st.showCode')}</Text>
          </View>
        )}
        <PrimaryButton label={t('st.myBookings')} icon="bag-suitcase-outline" onPress={() => navigation.replace('MyStayBookings')} style={styles.doneBtn} />
        <PrimaryButton label={t('st.done')} variant="outline" onPress={() => navigation.pop(2)} style={styles.doneBtn} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <TopBar title={t('st.book.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!stay ? <SkeletonBox height={110} borderRadius={Radius.lg} /> : (
          <View style={styles.summary}>
            <SmartImage uri={room?.photos[0] ?? stay.cover} style={styles.thumb} />
            <View style={styles.flex}>
              <Text style={styles.stayName} numberOfLines={2}>{stay.name}</Text>
              <Text style={styles.meta}>{room?.name}{rooms > 1 ? ` × ${rooms}` : ''}</Text>
              <Text style={styles.meta}>{fmtDay(checkIn)} → {fmtDay(checkOut)}</Text>
              <Text style={styles.meta}>{t('st.guestCount', { count: guests })}</Text>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('st.book.price')}</Text>
          {!quote ? <SkeletonBox height={60} style={styles.mt} /> : (
            <>
              <Row label={t('st.book.line', { rooms, nights: quote.nights, count: quote.nights })} value={inr(quote.total)} />
              {discount > 0 && <Row label={`${t('cp.discount')} (${coupon!.code})`} value={`− ${inr(discount)}`} tone="green" />}
              <Row label={t('st.book.total')} value={inr(payable)} strong />
              <Text style={styles.note}>{t('st.book.payNote')}</Text>
            </>
          )}
        </View>

        {!!quote && quote.total > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('cp.title')}</Text>
            <View style={styles.mt} />
            <CouponBox scope="stays" targetId={stayId} amount={quote.total} value={coupon} onChange={setCoupon} disabled={!!bookingId} />
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('st.book.guestDetails')}</Text>
          <View style={styles.mt} />
          <Field label={t('st.book.name')} value={name} onChangeText={setName} icon="account-outline" autoCapitalize="words" required editable={!bookingId} />
          <Field label={t('st.book.phone')} value={phone} onChangeText={setPhone} icon="phone-outline" keyboardType="phone-pad" maxLength={15} required editable={!bookingId}
            hint={t('st.book.phoneHint')} />
          <Field label={t('st.book.notes')} placeholder={t('st.book.notesPh')} value={notes} onChangeText={setNotes} multiline maxLength={400} editable={!bookingId} />
        </View>

        {stay && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('st.cancellation')} · {t(`st.preset.${stay.preset}`)}</Text>
            {policyLines(t, stay.preset).map(l => <Text key={l} style={styles.policyLine}>•  {l}</Text>)}
          </View>
        )}

        {!!bookingId && !error && <Notice tone="info" icon="timer-sand" text={t('st.book.held')} style={styles.mt} />}
        {!!error && <Notice tone="error" icon="alert-circle-outline" text={error} style={styles.mt} />}
        {quoteQ.isError && <Notice tone="error" icon="alert-circle-outline" text={(quoteQ.error as Error).message} style={styles.mt} />}
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={quote ? (payable > 0 ? t('st.book.pay', { amount: inr(payable) }) : t('st.book.confirmFree')) : t('st.checking')}
          icon="lock-outline" busy={busy} disabled={!canPay} onPress={pay} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  mt: { marginTop: 12 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 130, gap: 14 },
  summary: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  thumb: { width: 96, height: 96, borderRadius: Radius.md, backgroundColor: Colors.primaryLight },
  stayName: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  meta: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 3 },
  card: { padding: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, ...Shadow.sm },
  cardTitle: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginBottom: 6 },
  note: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 8, lineHeight: 17 },
  policyLine: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20, marginTop: 2 },
  doneWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  doneIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  doneIconWarn: { backgroundColor: '#FFF1DB' },
  doneTitle: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, marginTop: 20, textAlign: 'center' },
  doneBody: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 10, textAlign: 'center', lineHeight: 23 },
  codeBox: { alignSelf: 'stretch', marginTop: 20, padding: 16, borderRadius: Radius.lg, backgroundColor: '#F7FBF5', borderWidth: 1, borderColor: Colors.primaryLight, alignItems: 'center' },
  codeLabel: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1 },
  code: { fontSize: 32, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 4, marginTop: 2 },
  codeHint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  doneBtn: { alignSelf: 'stretch', marginTop: 14 },
});
