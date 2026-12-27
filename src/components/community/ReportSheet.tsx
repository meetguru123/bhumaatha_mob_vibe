import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { PressableScale } from '../common/PressableScale';
import { REPORT_REASONS, ReportReason, reportContent } from '../../services/api/community';
import { useAuthStore } from '../../store/useAuthStore';

/** Lets a member flag a post or comment for the team. Three reports hide it automatically. */
export const ReportSheet: React.FC<{ target: { postId?: string; commentId?: string } | null; onClose: () => void }> = ({ target, onClose }) => {
  const { t } = useTranslation();
  const userId = useAuthStore(s => s.user?.id);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => {
    setReason(null);
    setNote('');
    onClose();
  };
  const send = async () => {
    if (!userId || !target || !reason) return;
    setBusy(true);
    try {
      await reportContent(userId, target, reason, note);
      close();
      Alert.alert(t('eg.cm.reported'));
    } catch (e) {
      Alert.alert(t('common.error'), (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={!!target} onClose={close} title={target?.commentId ? t('eg.cm.reportComment') : t('eg.cm.reportPost')}>
      <Text style={styles.why}>{t('eg.cm.reportWhy')}</Text>
      {REPORT_REASONS.map(r => (
        <PressableScale key={r} style={[styles.row, reason === r && styles.rowOn]} onPress={() => setReason(r)} accessibilityRole="radio" accessibilityState={{ checked: reason === r }}>
          <Icon name={reason === r ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={reason === r ? Colors.primary : Colors.textMuted} />
          <Text style={styles.rowText}>{t(`eg.cm.reasons.${r}`)}</Text>
        </PressableScale>
      ))}
      <TextInput
        style={styles.note}
        placeholder={t('eg.cm.notePh')}
        placeholderTextColor={Colors.textMuted}
        value={note}
        onChangeText={setNote}
        maxLength={300}
        multiline
      />
      <View style={styles.btn}>
        <Button title={t('eg.cm.send')} onPress={send} loading={busy} disabled={!reason} fullWidth size="lg" />
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  why: { fontSize: FontSize.md, color: Colors.textSecondary, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderRadius: Radius.md, marginBottom: 6, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  rowOn: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}10` },
  rowText: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  note: { minHeight: 70, marginTop: 8, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, fontSize: FontSize.md, color: Colors.textMain, textAlignVertical: 'top' },
  btn: { marginTop: 16 },
});
