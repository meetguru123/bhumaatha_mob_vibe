import React, { useRef, useState } from 'react';
import { FlatList, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';
import { NatureScene } from '../../components/nature/NatureScene';
import { PressableScale } from '../../components/common/PressableScale';
import { Glyph, GlyphName } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Intro'>;

const slides = [
  { key: 's1', glyph: 'sprout' as GlyphName, titleKey: 'onboarding.slide1Title', descKey: 'onboarding.slide1Desc' },
  { key: 's2', glyph: 'care' as GlyphName, titleKey: 'onboarding.slide2Title', descKey: 'onboarding.slide2Desc' },
  { key: 's3', glyph: 'home' as GlyphName, titleKey: 'onboarding.slide3Title', descKey: 'onboarding.slide3Desc' },
];

export const IntroScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const setIntroSeen = useAppStore(s => s.setIntroSeen);
  const sheetW = width;

  const goToLogin = () => { setIntroSeen(); navigation.replace('Login'); };
  const goToNext = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1 });
      setIndex(index + 1);
    } else goToLogin();
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <NatureScene height={height * 0.45} fadeTo={Colors.background}>
        <PressableScale style={[styles.skip, { top: insets.top + 12 }]} onPress={goToLogin}>
          <Text style={styles.skipText}>{t('common.skip')}</Text>
        </PressableScale>
        <View style={styles.emojiBubble}>
          <Glyph name={slides[index].glyph} size={56} />
        </View>
      </NatureScene>

      <View style={styles.sheet}>
        <FlatList
          ref={listRef}
          data={slides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={item => item.key}
          onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / sheetW))}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width: sheetW }]}>
              <Text style={styles.title}>{t(item.titleKey)}</Text>
              <Text style={styles.desc}>{t(item.descKey)}</Text>
            </View>
          )}
        />
        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.dots}>
            {slides.map((s, i) => <View key={s.key} style={[styles.dot, i === index && styles.dotActive]} />)}
          </View>
          <PressableScale style={styles.btn} onPress={goToNext}>
            <Text style={styles.btnText}>{index === slides.length - 1 ? t('onboarding.getStarted') : t('common.next')}</Text>
            <Icon name="arrow-right" size={20} color={Colors.primaryDark} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  skip: { position: 'absolute', right: Spacing.lg, backgroundColor: Colors.glass, paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.full },
  skipText: { color: Colors.primaryDark, fontSize: FontSize.sm, fontWeight: '800' },
  emojiBubble: {
    position: 'absolute', alignSelf: 'center', top: '22%', width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center',
  },
  emoji: { fontSize: 42 },
  sheet: { flex: 1 },
  slide: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md },
  title: { fontSize: FontSize.xxxl, fontWeight: '900', color: Colors.textMain, letterSpacing: -1, lineHeight: 40 },
  desc: { fontSize: FontSize.lg, color: Colors.textSecondary, lineHeight: 26, marginTop: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.separator },
  dotActive: { width: 28, backgroundColor: Colors.primary },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.lime, paddingHorizontal: 26, height: 58, borderRadius: Radius.full },
  btnText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.primaryDark },
});
