import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { Button } from './Button';
import { Glyph } from '../art/Glyph';

interface Props {
  icon?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<Props> = ({ title, subtitle, actionLabel, onAction }) => (
  <View style={styles.container}>
    <Glyph name="sprout" size={58} style={styles.emoji} />
    <Text style={styles.title}>{title}</Text>
    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    {actionLabel && onAction && (
      <Button title={actionLabel} onPress={onAction} variant="outline" style={styles.btn} />
    )}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emoji: { marginBottom: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain, textAlign: 'center', marginBottom: Spacing.sm },
  subtitle: { fontSize: FontSize.md, color: Colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.lg },
  btn: { marginTop: Spacing.sm },
});
