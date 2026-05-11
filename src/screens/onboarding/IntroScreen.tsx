import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<OnboardingStackParams, 'Intro'>;

const slides = [
  { key: 's1', emoji: '🌱', titleKey: 'onboarding.slide1Title', descKey: 'onboarding.slide1Desc', bg: Colors.primary },
  { key: 's2', emoji: '🤝', titleKey: 'onboarding.slide2Title', descKey: 'onboarding.slide2Desc', bg: Colors.secondary },
  { key: 's3', emoji: '🏡', titleKey: 'onboarding.slide3Title', descKey: 'onboarding.slide3Desc', bg: '#2E7D32' },
];

export const IntroScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const setIntroSeen = useAppStore(s => s.setIntroSeen);

  const goToLogin = () => {
    setIntroSeen();
    navigation.replace('Login');
  };

  const goToNext = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1 });
      setIndex(index + 1);
    } else {
      goToLogin();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={slides[index].bg} />
      <TouchableOpacity style={styles.skip} onPress={goToLogin}>
        <Text style={styles.skipText}>{t('common.skip')}</Text>
      </TouchableOpacity>

      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={item => item.key}
        renderItem={({ item }) => (
          <View style={[styles.slide, { backgroundColor: item.bg, width }]}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={styles.title}>{t(item.titleKey)}</Text>
            <Text style={styles.desc}>{t(item.descKey)}</Text>
          </View>
        )}
        onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <TouchableOpacity style={styles.btn} onPress={goToNext}>
          <Text style={styles.btnText}>
            {index === slides.length - 1 ? t('onboarding.getStarted') : t('common.next')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  skip: { position: 'absolute', top: 48, right: Spacing.lg, zIndex: 10 },
  skipText: { color: 'rgba(255,255,255,0.8)', fontSize: FontSize.md, fontWeight: '600' },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, paddingBottom: 120 },
  emoji: { fontSize: 80, marginBottom: Spacing.xl },
  title: { fontSize: FontSize.xxxl, fontWeight: '900', color: '#fff', textAlign: 'center', marginBottom: Spacing.md, lineHeight: 38 },
  desc: { fontSize: FontSize.lg, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 26 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: Spacing.xl, paddingBottom: 40 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: Spacing.lg, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { backgroundColor: '#fff', width: 24 },
  btn: { backgroundColor: '#fff', paddingVertical: 16, borderRadius: Radius.full, alignItems: 'center' },
  btnText: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.primary },
});
