import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { supabase } from '../../lib/supabase';
import { DEV_LOGIN } from '../../config/devLogin';
import { GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<OnboardingStackParams, 'OTP'>;

export const OTPScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { phone } = route.params;
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const { isCompleted } = usePreferencesStore();

  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => setTimer(prev => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleVerify = async () => {
    if (otp.length !== 6) return;
    setLoading(true);

    // Dev bypass: 000000 signs into the admin account → real session → real data
    if (__DEV__ && otp === '000000' && DEV_LOGIN) {
      // Dev-only test account from the git-ignored src/config/devLogin.local.ts.
      const { error: devError } = await supabase.auth.signInWithPassword(DEV_LOGIN);
      setLoading(false);
      if (devError) { Alert.alert('Dev login failed', devError.message); return; }
      // onAuthStateChange handles setting the store
      if (!isCompleted) navigation.replace('Preferences', {});
      return;
    }

    const { error } = await supabase.auth.verifyOtp({
      phone: `+91${phone}`,
      token: otp,
      type: 'sms',
    });
    setLoading(false);
    if (error) {
      Alert.alert('Invalid OTP', error.message);
      return;
    }
    // onAuthStateChange in useAuthStore picks up the session and sets isLoggedIn.
    if (!isCompleted) {
      navigation.replace('Preferences', {});
    }
  };

  const handleResend = async () => {
    setTimer(30);
    if (!__DEV__) await supabase.auth.signInWithOtp({ phone: `+91${phone}` });
  };

  const otpDigits = otp.padEnd(6, ' ').split('');

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.container}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← {t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{t('auth.verifyOTP')}</Text>
        <Text style={styles.subtitle}>{t('auth.otpPlaceholder')} · +91 {phone}</Text>

        <View style={styles.card}>
          <View style={styles.otpRow}>
            {otpDigits.map((digit, i) => (
              <View key={i} style={[styles.otpBox, otp.length === i && styles.otpBoxActive]}>
                <Text style={styles.otpDigit}>{digit.trim()}</Text>
              </View>
            ))}
          </View>

          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
            caretHidden
          />

          <Button
            title={t('auth.verifyOTP')}
            onPress={handleVerify}
            loading={loading}
            fullWidth
            disabled={otp.length !== 6}
            style={{ marginTop: Spacing.lg }}
          />

          <TouchableOpacity
            style={styles.resendRow}
            onPress={handleResend}
            disabled={timer > 0}>
            <Text style={[styles.resendText, timer > 0 && styles.resendDisabled]}>
              {timer > 0 ? t('auth.resendIn', { seconds: timer }) : t('auth.resendOTP')}
            </Text>
          </TouchableOpacity>

          {__DEV__ && (
            <GlyphText name="tools" style={styles.devHint}>Dev: use 000000 to bypass OTP</GlyphText>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, padding: Spacing.lg, paddingTop: 48 },
  back: { marginBottom: Spacing.lg },
  backText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600' },
  title: { fontSize: FontSize.xxxl, fontWeight: '900', color: Colors.textMain, marginBottom: 4 },
  subtitle: { fontSize: FontSize.md, color: Colors.textMuted, marginBottom: Spacing.xl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, ...Shadow.md },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  otpBox: { width: 48, height: 56, borderRadius: Radius.sm, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  otpBoxActive: { borderColor: Colors.primary },
  otpDigit: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.textMain },
  hiddenInput: { position: 'absolute', opacity: 0, height: 0 },
  resendRow: { alignItems: 'center', marginTop: Spacing.md },
  resendText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },
  resendDisabled: { color: Colors.textMuted },
  devHint: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.md },
});
