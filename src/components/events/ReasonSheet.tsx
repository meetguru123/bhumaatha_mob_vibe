import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { Colors, FontSize, Radius } from '../../constants/theme';
import { BottomSheet } from '../common/BottomSheet';
import { PrimaryButton } from '../shop/ShopKit';

/** Bottom sheet asking for a reason before a destructive action (Android has no Alert.prompt). */
export const ReasonSheet: React.FC<{
  visible: boolean;
  title: string;
  body?: string;
  placeholder?: string;
  confirmLabel: string;
  busy?: boolean;
  minLength?: number;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}> = ({ visible, title, body, placeholder, confirmLabel, busy, minLength = 3, onConfirm, onClose }) => {
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(''); }, [visible]);
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {!!body && <Text style={styles.body}>{body}</Text>}
      <TextInput style={styles.input} value={text} onChangeText={setText} placeholder={placeholder} placeholderTextColor={Colors.textMuted}
        multiline textAlignVertical="top" autoFocus maxLength={300} />
      <PrimaryButton label={confirmLabel} icon="close-circle-outline" style={styles.danger} busy={busy} disabled={text.trim().length < minLength} onPress={() => onConfirm(text.trim())} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  danger: { backgroundColor: Colors.error },
  body: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  input: { minHeight: 96, marginVertical: 14, padding: 14, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontSize: FontSize.md, color: Colors.textMain },
});
