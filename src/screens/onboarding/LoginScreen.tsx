import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { LANGUAGES } from '../../constants/languages';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { Language } from '../../types';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Login'>;

const ADMIN_EMAIL = 'admin@bhumaatha.com';
const ADMIN_PASSWORD = '<dev-password>';

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState(ADMIN_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { language, setLanguage, isCompleted } = usePreferencesStore();
  const login = useAuthStore(s => s.login);

  const doLogin = async (emailVal: string, passwordVal: string) => {
    setLoading(true);
    setErrorMsg('');
    console.log('[Login] attempting signInWithPassword for', emailVal);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailVal.trim().toLowerCase(),
      password: passwordVal,
    });
    console.log('[Login] result — error:', error?.message, 'session:', !!data.session);
    setLoading(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    if (!data.session) {
      setErrorMsg('No session returned — check Supabase email confirmation settings.');
      return;
    }
    const { data: profile } = await supabase
      .from('users')
      .select('first_name, last_name, phone, avatar_url, is_verified')
      .eq('id', data.session.user.id)
      .single();
    const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');
    login(
      {
        id: data.session.user.id,
        name: fullName || data.session.user.email || 'Admin',
        phone: profile?.phone ?? '',
        email: data.session.user.email,
        role: 'consumer',
        avatar: profile?.avatar_url ?? undefined,
        verificationBadge: profile?.is_verified ?? false,
      },
      data.session.access_token,
    );
    if (!isCompleted) {
      navigation.replace('Preferences', {});
    }
  };

  const handleLogin = () => doLogin(email, password);

  // Skips Supabase entirely — emulator auth endpoint hangs; data queries still work
  const handleDevBypass = () => {
    login(
      { id: 'dev-admin', name: 'Admin', phone: '', email: ADMIN_EMAIL, role: 'consumer', verificationBadge: true },
      'dev-token',
    );
    if (!isCompleted) navigation.replace('Preferences', {});
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        <View style={styles.header}>
          <Text style={styles.logo}>🌿</Text>
          <Text style={styles.appName}>BHUMATA</Text>
          <Text style={styles.tagline}>{t('common.tagline')}</Text>
        </View>

        <View style={styles.langRow}>
          {LANGUAGES.map(lang => (
            <TouchableOpacity
              key={lang.code}
              style={[styles.langBtn, language === lang.code && styles.langBtnActive]}
              onPress={() => setLanguage(lang.code as Language)}>
              <Text style={[styles.langText, language === lang.code && styles.langTextActive]}>
                {lang.nativeLabel}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('auth.login')}</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email"
            placeholderTextColor={Colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <Text style={[styles.label, { marginTop: Spacing.md }]}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter password"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
              <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
            </TouchableOpacity>
          </View>

          {!!errorMsg && (
            <Text style={styles.errorText}>{errorMsg}</Text>
          )}

          <Button
            title="Login"
            onPress={handleLogin}
            loading={loading}
            fullWidth
            disabled={!email.trim() || !password}
            style={{ marginTop: Spacing.lg }}
          />

          {__DEV__ && (
            <TouchableOpacity style={styles.devBypass} onPress={handleDevBypass}>
              <Text style={styles.devBypassText}>🛠 Dev: quick login as admin</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.signupRow} onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.signupText}>{t('auth.newUser')} </Text>
            <Text style={styles.signupLink}>{t('auth.signup')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, padding: Spacing.lg, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: Spacing.xl },
  logo: { fontSize: 48 },
  appName: { fontSize: 32, fontWeight: '900', color: Colors.primary, letterSpacing: 3, marginTop: 8 },
  tagline: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4, letterSpacing: 0.5 },
  langRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: Spacing.lg, flexWrap: 'wrap' },
  langBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border },
  langBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  langText: { fontSize: FontSize.sm, color: Colors.textMuted },
  langTextActive: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, ...Shadow.md },
  cardTitle: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textMain, marginBottom: Spacing.lg },
  label: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMain, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 52,
    fontSize: FontSize.md,
    color: Colors.textMain,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 52,
  },
  passwordInput: { flex: 1, fontSize: FontSize.md, color: Colors.textMain },
  eyeBtn: { padding: 4 },
  eyeText: { fontSize: 18 },
  errorText: { fontSize: FontSize.sm, color: Colors.error, marginTop: Spacing.md, textAlign: 'center' },
  devBypass: { alignItems: 'center', marginTop: Spacing.md, padding: 8 },
  devBypassText: { fontSize: FontSize.xs, color: Colors.textMuted },
  signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
  signupText: { fontSize: FontSize.sm, color: Colors.textMuted },
  signupLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '700' },
});
