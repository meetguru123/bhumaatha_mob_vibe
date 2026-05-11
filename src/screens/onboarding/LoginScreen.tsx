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
  Alert,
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

type Props = NativeStackScreenProps<OnboardingStackParams, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const { language, setLanguage } = usePreferencesStore();

  const handleSendOTP = async () => {
    if (phone.length < 10) return;
    if (__DEV__) {
      navigation.navigate('OTP', { phone });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: `+91${phone}` });
    setLoading(false);
    if (error) { Alert.alert('Error', error.message); return; }
    navigation.navigate('OTP', { phone });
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

          <Text style={styles.label}>{t('auth.phone')}</Text>
          <View style={styles.inputRow}>
            <Text style={styles.countryCode}>🇮🇳 +91</Text>
            <TextInput
              style={styles.input}
              placeholder={t('auth.phonePlaceholder')}
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Button
            title={t('auth.sendOTP')}
            onPress={handleSendOTP}
            loading={loading}
            fullWidth
            disabled={phone.length < 10}
            style={{ marginTop: Spacing.lg }}
          />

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
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 52 },
  countryCode: { fontSize: FontSize.md, marginRight: 8, color: Colors.textMain },
  input: { flex: 1, fontSize: FontSize.lg, color: Colors.textMain },
  signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
  signupText: { fontSize: FontSize.sm, color: Colors.textMuted },
  signupLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '700' },
});
