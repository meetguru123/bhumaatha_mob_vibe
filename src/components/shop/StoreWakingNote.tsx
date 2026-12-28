import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { isStoreWaking, onStoreWaking } from '../../lib/medusa';

/** Calm note shown while a sleeping store starts up, so a slow first load doesn't look broken. */
export const StoreWakingNote: React.FC = () => {
  const { t } = useTranslation();
  const [waking, setWaking] = useState(isStoreWaking());
  useEffect(() => onStoreWaking(setWaking), []);
  if (!waking) return null;
  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <ActivityIndicator color={Colors.primary} />
      <Text style={styles.text}>{t('shop.waking')}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: Spacing.lg, marginBottom: 12,
    padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.primaryLight,
  },
  text: { flex: 1, fontSize: FontSize.sm, color: Colors.primaryDark, fontWeight: '600', lineHeight: 20 },
});
