import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { NatureScene } from '../../components/nature/NatureScene';
import { PressableScale } from '../../components/common/PressableScale';
import { LANGUAGES } from '../../constants/languages';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { Language } from '../../types';
import { supabase } from '../../lib/supabase';
import { DEV_LOGIN } from '../../config/devLogin';
import { Glyph, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Login'>;
type Mode = 'phone' | 'email';

/** Test account for development builds only (see src/config/devLogin.ts). */
const devCredentials = () => (__DEV__ ? DEV_LOGIN : null);

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, isCompleted } = usePreferencesStore();
  const [mode, setMode] = useState<Mode>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const digits = phone.replace(/\D/g, '');
  const phoneOk = digits.length === 10;

  const sendCode = async () => {
    if (!phoneOk) { setErrorMsg(t('auth.invalidPhone')); return; }
    setErrorMsg('');
    if (!__DEV__) {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOtp({ phone: `+91${digits}` });
      setLoading(false);
      if (error) { setErrorMsg(error.message); return; }
    }
    navigation.navigate('OTP', { phone: digits });
  };

  const emailLogin = async () => {
    setLoading(true);
    setErrorMsg('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setLoading(false);
    if (error) { setErrorMsg(error.message); return; }
    // The auth listener sets the user (and their saved role).
    if (!isCompleted) navigation.replace('Preferences', {});
  };

  const fillDev = () => {
    const c = devCredentials();
    if (c) { setMode('email'); setEmail(c.email); setPassword(c.password); }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.grow} keyboardShouldPersistTaps="handled" bounces={false}>
        <NatureScene height={height * 0.3} variant="dawn" fadeTo={Colors.background}>
          <View style={[styles.brand, { paddingTop: insets.top + 18 }]}>
            <View style={styles.logo}><Glyph name="leaf" size={36} /></View>
            <View>
              <Text style={styles.appName}>BHUMAATHA</Text>
              <Text style={styles.tagline}>{t('common.tagline')}</Text>
            </View>
          </View>
        </NatureScene>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.welcome}>{t('auth.welcome')}</Text>
          <Text style={styles.sub}>{t('auth.welcomeSub')}</Text>

          <View style={styles.langRow}>
            {LANGUAGES.map(lang => {
              const active = language === lang.code;
              return (
                <PressableScale key={lang.code} style={[styles.langBtn, active && styles.langBtnActive]} onPress={() => setLanguage(lang.code as Language)}>
                  <Text style={[styles.langText, active && styles.langTextActive]}>{lang.nativeLabel}</Text>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.modes}>
            {(['phone', 'email'] as Mode[]).map(m => (
              <PressableScale key={m} onPress={() => { setMode(m); setErrorMsg(''); }} style={[styles.modeBtn, mode === m && styles.modeOn]} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}>
                <Icon name={m === 'phone' ? 'cellphone' : 'email-outline'} size={18} color={mode === m ? '#fff' : Colors.textSecondary} />
                <Text style={[styles.modeText, mode === m && styles.modeTextOn]}>{m === 'phone' ? t('auth.phoneTab') : t('auth.emailTab')}</Text>
              </PressableScale>
            ))}
          </View>

          {mode === 'phone' ? (
            <>
              <View style={styles.field}>
                <GlyphText name="india" style={styles.code}>+91</GlyphText>
                <TextInput
                  style={styles.input}
                  placeholder={t('auth.phonePlaceholder')}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={setPhone}
                  autoComplete="tel"
                />
              </View>
              <Text style={styles.hint}>{t('auth.phoneHint')}</Text>
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Icon name="email-outline" size={20} color={Colors.primary} />
                <TextInput style={styles.input} placeholder={t('auth.emailPh')} placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} autoComplete="email" />
              </View>
              <View style={styles.field}>
                <Icon name="lock-outline" size={20} color={Colors.primary} />
                <TextInput style={styles.input} placeholder={t('auth.passwordPh')} placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword} value={password} onChangeText={setPassword} autoComplete="password" />
                <PressableScale onPress={() => setShowPassword(v => !v)} accessibilityLabel="toggle password">
                  <Icon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textMuted} />
                </PressableScale>
              </View>
            </>
          )}

          {!!errorMsg && (
            <View style={styles.errorBox}>
              <Icon name="alert-circle-outline" size={18} color={Colors.error} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <Button
            title={mode === 'phone' ? t('auth.sendCode') : t('auth.login')}
            onPress={mode === 'phone' ? sendCode : emailLogin}
            loading={loading}
            fullWidth
            size="lg"
            disabled={mode === 'phone' ? !phoneOk : !email.trim() || !password}
            style={styles.loginBtn}
          />

          <PressableScale style={styles.signupRow} onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.signupText}>{t('auth.newUser')} </Text>
            <Text style={styles.signupLink}>{t('auth.signup')}</Text>
          </PressableScale>

          {__DEV__ && (
            <PressableScale onPress={fillDev} style={styles.devBtn}>
              <GlyphText name="tools" style={styles.devText}>Dev: use test account · OTP 000000</GlyphText>
            </PressableScale>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  grow: { flexGrow: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: Spacing.lg },
  logo: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', ...Shadow.md },
  logoEmoji: { fontSize: 30 },
  appName: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.primaryDark, letterSpacing: 4 },
  tagline: { fontSize: FontSize.sm, color: Colors.primaryDark, opacity: 0.75, fontWeight: '600' },
  sheet: { flex: 1, marginTop: -28, backgroundColor: Colors.background, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: Spacing.lg, paddingTop: 26 },
  welcome: { fontSize: FontSize.xxxl, fontWeight: '900', color: Colors.textMain, letterSpacing: -1 },
  sub: { fontSize: FontSize.md, color: Colors.textMuted, marginTop: 6, lineHeight: 22 },
  langRow: { flexDirection: 'row', gap: 8, marginTop: 18, flexWrap: 'wrap' },
  langBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  langBtnActive: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  langText: { fontSize: FontSize.sm, color: Colors.textSecondary, fontWeight: '600' },
  langTextActive: { color: '#fff', fontWeight: '800' },
  modes: { flexDirection: 'row', gap: 8, marginTop: 20, padding: 5, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: Radius.full },
  modeOn: { backgroundColor: Colors.primaryDark },
  modeText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary },
  modeTextOn: { color: '#fff' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, height: 58, paddingHorizontal: 18, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, ...Shadow.sm },
  code: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  input: { flex: 1, fontSize: FontSize.lg, color: Colors.textMain, padding: 0 },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 8 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, padding: 12, borderRadius: Radius.sm, backgroundColor: '#FDECEC' },
  errorText: { flex: 1, fontSize: FontSize.sm, color: Colors.error },
  loginBtn: { marginTop: 22 },
  signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  signupText: { fontSize: FontSize.md, color: Colors.textMuted },
  signupLink: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '800' },
  devBtn: { alignSelf: 'center', marginTop: 18, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: '#F1F1F1' },
  devText: { fontSize: FontSize.xs, color: Colors.textMuted },
});
