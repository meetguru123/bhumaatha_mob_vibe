import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Card, SectionTitle, TopBar } from '../../components/common/ui';
import { VerifiedRules } from '../../components/common/VerifiedSheet';
import { NatureScene } from '../../components/nature/NatureScene';
import appJson from '../../../package.json';
import { GlyphText } from '../../components/art/Glyph';

export const AboutScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useAppNavigation();
  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('about.title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.scene}>
          <NatureScene height={150} density="light" fadeTo={Colors.background} />
        </View>
        <Card>
          <GlyphText name="leaf" style={styles.cardTitle}>{t('about.missionTitle')}</GlyphText>
          <Text style={styles.body}>{t('about.missionBody')}</Text>
        </Card>

        <SectionTitle>{t('verified.title')}</SectionTitle>
        <Text style={styles.body}>{t('verified.intro')}</Text>
        <VerifiedRules />
        <Text style={styles.subTitle}>{t('verified.howTitle')}</Text>
        <Text style={styles.body}>{t('verified.howBody')}</Text>

        <SectionTitle>{t('about.promiseTitle')}</SectionTitle>
        <Text style={styles.body}>{t('about.promiseBody')}</Text>

        <Text style={styles.version}>BHUMAATHA · {t('about.version', { v: appJson.version })}</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 48 },
  scene: { marginHorizontal: -Spacing.lg, marginBottom: -20 },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginBottom: 6 },
  subTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 20, marginBottom: 6 },
  body: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 24 },
  version: { textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 32 },
});
