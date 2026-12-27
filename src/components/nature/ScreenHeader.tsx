import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { NatureScene } from './NatureScene';

interface Props {
  title: string;
  subtitle?: string;
  height?: number;
  right?: React.ReactNode;
}

/** Compact living-meadow header used at the top of each main tab. */
export const ScreenHeader: React.FC<Props> = ({ title, subtitle, height = 170, right }) => {
  const insets = useSafeAreaInsets();
  return (
    <NatureScene height={height} density="light">
      <View style={[styles.row, { paddingTop: insets.top + 6 }]}>
        <View style={styles.flex}>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text>}
        </View>
        {right}
      </View>
    </NatureScene>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: Spacing.lg, gap: 12 },
  flex: { flex: 1 },
  title: { fontSize: FontSize.xxl + 2, fontWeight: '900', color: Colors.primaryDark, letterSpacing: -1 },
  subtitle: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.72, marginTop: 2, fontWeight: '500' },
});
