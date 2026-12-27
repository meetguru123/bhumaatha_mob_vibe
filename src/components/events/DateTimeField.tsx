import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { PrimaryButton } from '../shop/ShopKit';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const MINUTES = [0, 15, 30, 45];
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const formatDateTime = (d: Date) =>
  `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })}`;

/** Date + time picker in plain JS (no native module): month calendar, then hour and minute chips. */
export const DateTimeField: React.FC<{
  label: string;
  value: Date | null;
  onChange: (d: Date | null) => void;
  minDate?: Date;
  required?: boolean;
  clearable?: boolean;
  hint?: string;
  /** Default time when a day is picked before any time (e.g. 9:00). */
  defaultHour?: number;
}> = ({ label, value, onChange, minDate, required, clearable, hint, defaultHour = 9 }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date | null>(value);
  const [month, setMonth] = useState(() => {
    const d = value ?? minDate ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const show = () => {
    setDraft(value);
    const d = value ?? minDate ?? new Date();
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setOpen(true);
  };

  const days = useMemo(() => {
    const first = month.getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))] as (Date | null)[];
  }, [month]);

  const minDay = minDate ? startOfDay(minDate) : null;
  const pickDay = (d: Date) => {
    const n = new Date(d);
    n.setHours(draft?.getHours() ?? defaultHour, draft?.getMinutes() ?? 0, 0, 0);
    setDraft(n);
  };
  const pickHour = (h: number) => {
    const n = new Date(draft ?? minDate ?? new Date());
    n.setHours(h, draft ? draft.getMinutes() : 0, 0, 0);
    setDraft(n);
  };
  const pickMinute = (m: number) => {
    const n = new Date(draft ?? minDate ?? new Date());
    if (!draft) n.setHours(defaultHour);
    n.setMinutes(m, 0, 0);
    setDraft(n);
  };
  const tooEarly = !!(draft && minDate && draft.getTime() < minDate.getTime());

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}{required ? <Text style={styles.req}> *</Text> : null}</Text>
      <PressableScale style={styles.input} onPress={show} to={0.99} accessibilityRole="button" accessibilityLabel={label}>
        <Icon name="calendar-clock" size={20} color={Colors.primary} />
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>{value ? formatDateTime(value) : t('ev.form.pickDate')}</Text>
        {clearable && value ? (
          <PressableScale onPress={() => onChange(null)} accessibilityLabel={t('ev.form.clear')}>
            <Icon name="close-circle" size={20} color={Colors.textMuted} />
          </PressableScale>
        ) : <Icon name="chevron-down" size={20} color={Colors.textMuted} />}
      </PressableScale>
      {!!hint && <Text style={styles.hint}>{hint}</Text>}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <PressableScale style={styles.scrim} onPress={() => setOpen(false)} to={1} accessibilityLabel={t('ev.close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.monthRow}>
            <PressableScale style={styles.navBtn} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} accessibilityLabel="Previous month">
              <Icon name="chevron-left" size={24} color={Colors.primaryDark} />
            </PressableScale>
            <Text style={styles.monthText}>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Text>
            <PressableScale style={styles.navBtn} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} accessibilityLabel="Next month">
              <Icon name="chevron-right" size={24} color={Colors.primaryDark} />
            </PressableScale>
          </View>
          <View style={styles.grid}>
            {WEEK.map((w, i) => <Text key={`w${i}`} style={styles.weekday}>{w}</Text>)}
            {days.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={styles.cell} />;
              const disabled = !!minDay && d < minDay;
              const on = !!draft && startOfDay(draft).getTime() === d.getTime();
              const today = startOfDay(new Date()).getTime() === d.getTime();
              return (
                <PressableScale key={d.toISOString()} style={styles.cell} onPress={() => pickDay(d)} disabled={disabled} to={0.9}>
                  <View style={[styles.day, on && styles.dayOn, today && !on && styles.dayToday]}>
                    <Text style={[styles.dayText, disabled && styles.dayDisabled, on && styles.dayTextOn]}>{d.getDate()}</Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>

          <Text style={styles.timeLabel}>{t('ev.form.time')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}
            contentOffset={{ x: Math.max(0, ((draft?.getHours() ?? defaultHour) - 2) * 74), y: 0 }}>
            {HOURS.map(h => {
              const on = draft?.getHours() === h;
              return (
                <PressableScale key={h} style={[styles.chip, on && styles.chipOn]} onPress={() => pickHour(h)}>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{hourLabel(h)}</Text>
                </PressableScale>
              );
            })}
          </ScrollView>
          <View style={[styles.chips, styles.minutes]}>
            {MINUTES.map(m => {
              const on = !!draft && draft.getMinutes() === m;
              return (
                <PressableScale key={m} style={[styles.chip, styles.minuteChip, on && styles.chipOn]} onPress={() => pickMinute(m)}>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>:{String(m).padStart(2, '0')}</Text>
                </PressableScale>
              );
            })}
          </View>

          <Text style={[styles.preview, tooEarly && styles.previewErr]}>
            {draft ? (tooEarly ? t('ev.form.tooEarly') : formatDateTime(draft)) : t('ev.form.pickDate')}
          </Text>
          <PrimaryButton label={t('ev.form.done')} icon="check" disabled={!draft || tooEarly}
            onPress={() => { onChange(draft); setOpen(false); }} />
        </View>
      </Modal>
    </View>
  );
};

// Rounded down: 7 × 14.2857…% can exceed 100% and wrap the last column.
const CELL = `${Math.floor(10000 / 7) / 100}%` as const;
const styles = StyleSheet.create({
  field: { marginBottom: 16 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginBottom: 8 },
  req: { color: Colors.error },
  input: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingHorizontal: 16, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  value: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  placeholder: { color: Colors.textMuted, fontWeight: '400' },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 6, lineHeight: 17 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing.lg, paddingTop: 16 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  monthText: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: CELL, textAlign: 'center', fontSize: FontSize.xs, fontWeight: '800', color: Colors.textMuted, paddingVertical: 6 },
  cell: { width: CELL, alignItems: 'center', paddingVertical: 2 },
  day: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: Colors.primary },
  dayToday: { borderWidth: 1.5, borderColor: Colors.primary },
  dayText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  dayTextOn: { color: '#fff' },
  dayDisabled: { color: Colors.border },
  timeLabel: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', gap: 8, paddingRight: 8 },
  minutes: { marginTop: 10 },
  chip: { minWidth: 66, height: 40, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  minuteChip: { flex: 1 },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain },
  chipTextOn: { color: '#fff' },
  preview: { textAlign: 'center', fontSize: FontSize.md, fontWeight: '800', color: Colors.primaryDark, marginVertical: 14 },
  previewErr: { color: Colors.error },
});
