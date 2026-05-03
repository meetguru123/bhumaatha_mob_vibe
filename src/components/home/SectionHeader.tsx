import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { useTranslation } from 'react-i18next';

interface Props {
  title: string;
  onSeeAll?: () => void;
}

export const SectionHeader: React.FC<Props> = ({ title, onSeeAll }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.link}>{t('common.seeAll')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm, paddingHorizontal: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain },
  link: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },
});
