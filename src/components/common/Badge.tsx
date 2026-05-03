import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, FontSize } from '../../constants/theme';

interface Props {
  label: string;
  color?: string;
  textColor?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<Props> = ({
  label,
  color = Colors.accent,
  textColor = Colors.primary,
  size = 'md',
}) => (
  <View style={[styles.container, { backgroundColor: color }, size === 'sm' && styles.sm]}>
    <Text style={[styles.text, { color: textColor }, size === 'sm' && styles.textSm]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  sm: { paddingHorizontal: 8, paddingVertical: 2 },
  text: { fontSize: FontSize.sm, fontWeight: '600' },
  textSm: { fontSize: FontSize.xs },
});
