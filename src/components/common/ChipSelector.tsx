import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Radius, FontSize, Spacing } from '../../constants/theme';

interface Props {
  label: string;
  icon?: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}

export const ChipSelector: React.FC<Props> = ({ label, icon, selected, onPress, color = Colors.primary }) => (
  <TouchableOpacity
    style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}
    onPress={onPress}
    activeOpacity={0.75}>
    {icon && (
      <Icon
        name={icon}
        size={18}
        color={selected ? '#fff' : color}
        style={styles.icon}
      />
    )}
    <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    {selected && <Icon name="check" size={14} color="#fff" style={styles.checkIcon} />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    margin: 4,
  },
  icon: { marginRight: 6 },
  checkIcon: { marginLeft: 4 },
  label: { fontSize: FontSize.sm, fontWeight: '500', color: Colors.textMain },
  labelSelected: { color: '#fff', fontWeight: '600' },
});
