import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Radius, FontSize } from '../../constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export const Button: React.FC<Props> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  fullWidth = false,
}) => {
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';

  const containerStyle = [
    styles.base,
    size === 'sm' && styles.sm,
    size === 'lg' && styles.lg,
    isPrimary && styles.primary,
    isOutline && styles.outline,
    variant === 'ghost' && styles.ghost,
    (disabled || loading) && styles.disabled,
    fullWidth && styles.fullWidth,
    style,
  ];

  const textStyle = [
    styles.text,
    size === 'sm' && styles.textSm,
    size === 'lg' && styles.textLg,
    isPrimary && styles.textPrimary,
    isOutline && styles.textOutline,
    variant === 'ghost' && styles.textGhost,
  ];

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#fff' : Colors.primary} size="small" />
      ) : (
        <Text style={textStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  sm: { paddingVertical: 8, paddingHorizontal: 16, minHeight: 36 },
  lg: { paddingVertical: 16, paddingHorizontal: 32, minHeight: 56 },
  primary: { backgroundColor: Colors.primaryDark, shadowColor: '#0B3D2E', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 16, elevation: 4 },
  outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Colors.primary },
  ghost: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.5 },
  fullWidth: { width: '100%' },
  text: { fontSize: FontSize.md, fontWeight: '800', letterSpacing: 0.2 },
  textSm: { fontSize: FontSize.sm },
  textLg: { fontSize: FontSize.lg },
  textPrimary: { color: '#fff' },
  textOutline: { color: Colors.primary },
  textGhost: { color: Colors.primary },
});
