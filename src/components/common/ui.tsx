import React from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { PressableScale } from './PressableScale';
import { Glyph, GlyphName, GlyphText } from '../art/Glyph';

/** Simple header for pushed screens: back arrow, title, optional subtitle. */
export const TopBar: React.FC<{ title: string; subtitle?: string; onBack: () => void; right?: React.ReactNode }> = ({ title, subtitle, onBack, right }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return (
    <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
      <PressableScale onPress={onBack} style={styles.back} accessibilityLabel={t('common.back')}>
        <Icon name="arrow-left" size={22} color={Colors.primaryDark} />
      </PressableScale>
      <View style={styles.flex}>
        <Text style={styles.topTitle} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={styles.topSub}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
};

export const Field: React.FC<TextInputProps & { label: string; icon?: string; required?: boolean; hint?: string }> = ({ label, icon, required, hint, style, multiline, ...rest }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}{required ? <Text style={styles.req}> *</Text> : null}</Text>
    <View style={[styles.inputWrap, multiline && styles.inputMulti]}>
      {icon && <Icon name={icon} size={20} color={Colors.primary} style={styles.inputIcon} />}
      <TextInput
        placeholderTextColor={Colors.textMuted}
        style={[styles.input, multiline && styles.inputTextMulti, style]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...rest}
      />
    </View>
    {!!hint && <Text style={styles.hint}>{hint}</Text>}
  </View>
);

export function ChoiceChips<T extends string>({ options, value, onChange, multi }: {
  options: { key: T; label: string; icon?: string }[];
  value: T | T[];
  onChange: (v: T) => void;
  multi?: boolean;
}) {
  const isOn = (k: T) => (multi ? (value as T[]).includes(k) : value === k);
  return (
    <View style={styles.chips}>
      {options.map(o => {
        const on = isOn(o.key);
        return (
          <PressableScale key={o.key} onPress={() => onChange(o.key)} style={[styles.chip, on && styles.chipOn]}
            accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }}>
            {o.icon && <Icon name={o.icon} size={16} color={on ? '#fff' : Colors.primary} />}
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export const CheckRow: React.FC<{ label: string; checked: boolean; onToggle: () => void; glyph?: GlyphName }> = ({ label, checked, onToggle, glyph }) => (
  <PressableScale onPress={onToggle} style={styles.checkRow} to={0.98} accessibilityRole="checkbox" accessibilityState={{ checked }}>
    <View style={[styles.box, checked && styles.boxOn]}>
      {checked && <Icon name="check" size={16} color="#fff" />}
    </View>
    {glyph && <Glyph name={glyph} size={22} />}
    <Text style={styles.checkLabel}>{label}</Text>
  </PressableScale>
);

export const Card: React.FC<{ style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({ style, children }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const SectionTitle: React.FC<{ children: React.ReactNode; glyph?: GlyphName }> = ({ children, glyph }) =>
  glyph ? <GlyphText name={glyph} style={[styles.sectionTitle, styles.noMargin]} containerStyle={styles.sectionTitleRow}>{children}</GlyphText> : <Text style={styles.sectionTitle}>{children}</Text>;

export const StatusPill: React.FC<{ status: 'pending' | 'approved' | 'rejected' }> = ({ status }) => {
  const { t } = useTranslation();
  const c = { pending: ['#FFF1DB', Colors.warning, 'clock-outline'], approved: ['#DDF5E6', Colors.success, 'check-decagram'], rejected: ['#FDE4E4', Colors.error, 'alert-circle-outline'] }[status];
  return (
    <View style={[styles.pill, { backgroundColor: c[0] }]}>
      <Icon name={c[2]} size={13} color={c[1]} />
      <Text style={[styles.pillText, { color: c[1] }]}>{t(`listings.${status}`)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.lg, paddingBottom: 12, backgroundColor: Colors.background },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  topTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.4 },
  topSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 1 },
  field: { marginTop: 18 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginBottom: 8 },
  req: { color: Colors.error },
  inputWrap: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16 },
  inputMulti: { alignItems: 'flex-start', paddingVertical: 12 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, padding: 0 },
  inputTextMulti: { minHeight: 96 },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  chipOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  chipText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  chipTextOn: { color: '#fff' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: Colors.separator, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  boxOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkLabel: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, lineHeight: 21 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 20, ...Shadow.sm },
  noMargin: { marginTop: 0, marginBottom: 0 },
  sectionTitleRow: { marginTop: 28, marginBottom: 12 },
  sectionTitle: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.5, marginTop: 28, marginBottom: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  pillText: { fontSize: 11, fontWeight: '800' },
});
