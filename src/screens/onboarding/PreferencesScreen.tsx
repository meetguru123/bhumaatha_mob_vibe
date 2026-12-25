import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { CATEGORIES } from '../../constants/categories';
import { ChipSelector } from '../../components/common/ChipSelector';
import { Button } from '../../components/common/Button';
import { usePreferencesStore } from '../../store/usePreferencesStore';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Preferences'>;

export const PreferencesScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { selectedCategories, toggleCategory, completeSetup } = usePreferencesStore();
  const fromProfile = route.params?.fromProfile;

  const handleContinue = () => {
    if (selectedCategories.length === 0) return;
    completeSetup();
    if (fromProfile) {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        {fromProfile && (
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.back}>← {t('common.back')}</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.title}>{t('preferences.title')}</Text>
        <Text style={styles.subtitle}>{t('preferences.subtitle')}</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {CATEGORIES.map(cat => (
          <ChipSelector
            key={cat.key}
            label={t(cat.labelKey)}
            icon={cat.icon}
            selected={selectedCategories.includes(cat.key)}
            onPress={() => toggleCategory(cat.key)}
            color={cat.color}
          />
        ))}
        <View style={styles.spacer} />
      </ScrollView>

      <View style={styles.footer}>
        {selectedCategories.length === 0 && (
          <Text style={styles.minError}>{t('preferences.minError')}</Text>
        )}
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{selectedCategories.length} selected</Text>
        </View>
        <Button
          title={t('common.continue')}
          onPress={handleContinue}
          fullWidth
          disabled={selectedCategories.length === 0}
          size="lg"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: { padding: Spacing.lg, paddingTop: 48, paddingBottom: Spacing.md },
  back: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600', marginBottom: Spacing.md },
  title: { fontSize: FontSize.xxxl, fontWeight: '900', color: Colors.textMain, marginBottom: Spacing.sm },
  subtitle: { fontSize: FontSize.md, color: Colors.textMuted, lineHeight: 22 },
  scroll: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', padding: Spacing.md },
  spacer: { width: '100%', height: 40 },
  footer: { padding: Spacing.lg, paddingBottom: 32, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border },
  minError: { fontSize: FontSize.xs, color: Colors.error, marginBottom: 6, textAlign: 'center' },
  countBadge: { alignItems: 'center', marginBottom: Spacing.sm },
  countText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600', backgroundColor: `${Colors.primary}15`, paddingHorizontal: 16, paddingVertical: 4, borderRadius: Radius.full },
});
