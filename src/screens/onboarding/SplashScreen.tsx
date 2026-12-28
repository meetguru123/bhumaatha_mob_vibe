import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Shadow } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';
import { NatureScene } from '../../components/nature/NatureScene';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const introSeen = useAppStore(s => s.introSeen);
  const { height } = useWindowDimensions();
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 900, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    const timer = setTimeout(() => navigation.replace(introSeen ? 'Login' : 'Intro'), 2600);
    return () => clearTimeout(timer);
  }, [navigation, introSeen, rise]);

  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <NatureScene height={height} variant="dawn" fadeTo={Colors.primaryDark}>
        <Animated.View style={[styles.center, { opacity: rise, transform: [{ translateY }] }]}>
          <View style={styles.logo}>
            <Glyph name="leaf" size={67} />
          </View>
          <Text style={styles.appName}>BHUMAATHA</Text>
          <Text style={styles.tagline}>Where technology meets nature</Text>
        </Animated.View>
        <Text style={styles.version}>v1.0</Text>
      </NatureScene>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.primaryDark },
  center: { alignItems: 'center', marginTop: '32%' },
  logo: { width: 104, height: 104, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', ...Shadow.lg },
  logoEmoji: { fontSize: 56 },
  appName: { fontSize: FontSize.hero, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 6, marginTop: 22 },
  tagline: { fontSize: FontSize.md, color: Colors.primaryDark, opacity: 0.75, letterSpacing: 0.5, marginTop: 4, fontWeight: '600' },
  version: { position: 'absolute', bottom: 28, alignSelf: 'center', fontSize: FontSize.xs, color: 'rgba(255,255,255,0.7)' },
});
