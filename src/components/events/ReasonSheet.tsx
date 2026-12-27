import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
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
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(''); }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <PressableScale style={styles.scrim} onPress={onClose} to={1} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.title}>{title}</Text>
          {!!body && <Text style={styles.body}>{body}</Text>}
          <TextInput style={styles.input} value={text} onChangeText={setText} placeholder={placeholder} placeholderTextColor={Colors.textMuted}
            multiline textAlignVertical="top" autoFocus maxLength={300} />
          <PrimaryButton label={confirmLabel} icon="close-circle-outline" style={styles.danger} busy={busy} disabled={text.trim().length < minLength} onPress={() => onConfirm(text.trim())} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  danger: { backgroundColor: Colors.error },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: Spacing.lg },
  title: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain },
  body: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 6, lineHeight: 20 },
  input: { minHeight: 96, marginVertical: 14, padding: 14, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontSize: FontSize.md, color: Colors.textMain },
});
