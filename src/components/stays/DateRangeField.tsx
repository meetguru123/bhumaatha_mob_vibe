import React, { useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { PrimaryButton } from '../shop/ShopKit';
import { fmtDay, isoDay, nightsBetween } from '../../services/api/stays';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
// Rounded down: 7 × 14.2857…% can exceed 100% and wrap the last column.
const CELL = `${Math.floor(10000 / 7) / 100}%` as const;

/** One month of days. `tone` colours a day; days before `min` are disabled. */
export const MonthGrid: React.FC<{
  month: Date;
  onMonth: (d: Date) => void;
  min?: string;
  tone: (day: string) => 'start' | 'end' | 'mid' | 'blocked' | null;
  onPick: (day: string) => void;
}> = ({ month, onMonth, min, tone, onPick }) => {
  const days = useMemo(() => {
    const first = month.getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => isoDay(new Date(month.getFullYear(), month.getMonth(), i + 1)))] as (string | null)[];
  }, [month]);
  const today = isoDay(new Date());
  return (
    <View>
      <View style={styles.monthRow}>
        <PressableScale style={styles.navBtn} onPress={() => onMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} accessibilityLabel="Previous month">
          <Icon name="chevron-left" size={24} color={Colors.primaryDark} />
        </PressableScale>
        <Text style={styles.monthText}>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Text>
        <PressableScale style={styles.navBtn} onPress={() => onMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} accessibilityLabel="Next month">
          <Icon name="chevron-right" size={24} color={Colors.primaryDark} />
        </PressableScale>
      </View>
      <View style={styles.grid}>
        {WEEK.map((w, i) => <Text key={`w${i}`} style={styles.weekday}>{w}</Text>)}
        {days.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={styles.cell} />;
          const disabled = !!min && d < min;
          const tn = tone(d);
          const edge = tn === 'start' || tn === 'end';
          return (
            <PressableScale key={d} style={[styles.cell, tn === 'mid' && styles.cellMid]} onPress={() => onPick(d)} disabled={disabled} to={0.9}
              accessibilityLabel={fmtDay(d)}>
              <View style={[styles.day, edge && styles.dayOn, tn === 'blocked' && styles.dayBlocked, d === today && !edge && styles.dayToday]}>
                <Text style={[styles.dayText, disabled && styles.dayDisabled, edge && styles.dayTextOn, tn === 'blocked' && styles.dayTextBlocked]}>
                  {Number(d.slice(8))}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
};

/** Check-in → check-out picker: first tap is arrival, second is departure. */
export const DateRangeField: React.FC<{
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string, checkOut: string) => void;
  minNights?: number;
}> = ({ checkIn, checkOut, onChange, minNights = 1 }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [a, setA] = useState<string | null>(checkIn);
  const [b, setB] = useState<string | null>(checkOut);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = isoDay(new Date());

  const show = () => {
    setA(checkIn);
    setB(checkOut);
    const base = checkIn ? new Date(checkIn) : new Date();
    setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setOpen(true);
  };
  const pick = (d: string) => {
    if (!a || b || d <= a) { setA(d); setB(null); return; }
    setB(d);
  };
  const nights = a && b ? nightsBetween(a, b) : 0;
  const tooShort = !!b && nights < minNights;

  return (
    <View>
      <PressableScale style={styles.input} onPress={show} to={0.99} accessibilityRole="button" accessibilityLabel={t('st.dates')}>
        <View style={styles.half}>
          <Text style={styles.small}>{t('st.checkIn')}</Text>
          <Text style={[styles.value, !checkIn && styles.placeholder]}>{checkIn ? fmtDay(checkIn) : t('st.addDate')}</Text>
        </View>
        <Icon name="arrow-right" size={18} color={Colors.textMuted} />
        <View style={styles.half}>
          <Text style={styles.small}>{t('st.checkOut')}</Text>
          <Text style={[styles.value, !checkOut && styles.placeholder]}>{checkOut ? fmtDay(checkOut) : t('st.addDate')}</Text>
        </View>
      </PressableScale>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <PressableScale style={styles.scrim} onPress={() => setOpen(false)} to={1} accessibilityLabel={t('st.close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.sheetTitle}>{a && b ? t('st.dates') : a ? t('st.pickCheckOut') : t('st.pickCheckIn')}</Text>
          <MonthGrid month={month} onMonth={setMonth} min={today} onPick={pick}
            tone={d => (d === a ? 'start' : d === b ? 'end' : a && b && d > a && d < b ? 'mid' : null)} />
          <Text style={[styles.preview, tooShort && styles.previewErr]}>
            {a && b
              ? tooShort ? t('st.minNights', { count: minNights }) : `${fmtDay(a)} → ${fmtDay(b)} · ${t('st.nights', { count: nights })}`
              : a ? t('st.pickCheckOut') : t('st.pickCheckIn')}
          </Text>
          <PrimaryButton label={t('st.done')} icon="check" disabled={!a || !b || tooShort} onPress={() => { onChange(a!, b!); setOpen(false); }} />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  input: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  half: { flex: 1 },
  small: { fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMuted },
  value: { fontSize: FontSize.md, color: Colors.textMain, fontWeight: '800', marginTop: 2 },
  placeholder: { color: Colors.textMuted, fontWeight: '500' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing.lg, paddingTop: 16 },
  sheetTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginBottom: 8 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  monthText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: CELL, textAlign: 'center', fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMuted, paddingVertical: 6 },
  cell: { width: CELL, alignItems: 'center', paddingVertical: 2 },
  cellMid: { backgroundColor: Colors.primaryLight },
  day: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: Colors.primary },
  dayBlocked: { backgroundColor: '#FDE4E4' },
  dayToday: { borderWidth: 1.5, borderColor: Colors.primary },
  dayText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  dayTextOn: { color: '#fff' },
  dayTextBlocked: { color: Colors.error, textDecorationLine: 'line-through' },
  dayDisabled: { color: Colors.border },
  preview: { textAlign: 'center', fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark, marginVertical: 14 },
  previewErr: { color: Colors.error },
});
