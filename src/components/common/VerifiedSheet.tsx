import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { Button } from './Button';
import { BottomSheet } from './BottomSheet';

export const VERIFIED_RULES = ['rule1', 'rule2', 'rule3', 'rule4', 'rule5'] as const;
const RULE_ICONS = ['flask-off-outline', 'sprout-outline', 'seed-outline', 'cow', 'door-open'];

export const VerifiedRules: React.FC = () => {
  const { t } = useTranslation();
  return (
    <View style={styles.rules}>
      {VERIFIED_RULES.map((r, i) => (
        <View key={r} style={styles.rule}>
          <View style={styles.ruleIcon}><Icon name={RULE_ICONS[i]} size={18} color={Colors.primary} /></View>
          <Text style={styles.ruleText}>{t(`verified.${r}`)}</Text>
        </View>
      ))}
    </View>
  );
};

/** Bottom sheet explaining what the Verified badge promises. Opened by tapping any Verified badge. */
export const VerifiedSheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.badge}><Icon name="check-decagram" size={34} color={Colors.primary} /></View>
      <Text style={styles.title}>{t('verified.title')}</Text>
      <Text style={styles.intro}>{t('verified.intro')}</Text>
      <VerifiedRules />
      <Text style={styles.howTitle}>{t('verified.howTitle')}</Text>
      <Text style={styles.howBody}>{t('verified.howBody')}</Text>
      <Button title={t('common.done')} onPress={onClose} fullWidth size="lg" style={styles.btn} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  badge: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: FontSize.xxl - 2, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.6, marginTop: 14 },
  intro: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 23, marginTop: 8 },
  rules: { marginTop: 18, gap: 10 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface },
  ruleIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  ruleText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600', lineHeight: 21 },
  howTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 22 },
  howBody: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 23, marginTop: 6, marginBottom: 8 },
  btn: { marginTop: 12 },
});
