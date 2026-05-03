import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize } from '../../constants/theme';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Intro'), 2000);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <View style={styles.logoContainer}>
        <Text style={styles.logo}>🌿</Text>
        <Text style={styles.appName}>BHUMATA</Text>
        <Text style={styles.tagline}>Where Technology Meets Nature</Text>
      </View>
      <Text style={styles.version}>v1.0</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: { alignItems: 'center' },
  logo: { fontSize: 72, marginBottom: 16 },
  appName: {
    fontSize: 42,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 4,
    marginBottom: 8,
  },
  tagline: {
    fontSize: FontSize.md,
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 1,
  },
  version: {
    position: 'absolute',
    bottom: 32,
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.5)',
  },
});
