import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  StatusBar,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { OnboardingStackParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { GlyphText, Glyph, GlyphName } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<OnboardingStackParams, 'Signup'>;

const ROLES: { key: UserRole; glyph: GlyphName }[] = [
  { key: 'farmer', glyph: 'wheat' },
  { key: 'consumer', glyph: 'basket' },
  { key: 'volunteer', glyph: 'care' },
  { key: 'explorer', glyph: 'compass' },
];

export const SignupScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [roles, setRoles] = useState<UserRole[]>(['consumer']);
  const [loading, setLoading] = useState(false);
  const setPendingRoles = useAuthStore(st => st.setPendingRoles);
  const role = roles[0];
  // Pick as many as fit; keep at least one.
  const toggleRole = (r: UserRole) =>
    setRoles(prev => (prev.includes(r) ? (prev.length > 1 ? prev.filter(x => x !== r) : prev) : [...prev, r]));

  const handleSignup = async () => {
    if (!name || phone.length < 10) return;
    // Saved to the account once the OTP is verified.
    setPendingRoles(roles);
    if (__DEV__) {
      navigation.navigate('OTP', { phone, name, role });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: `+91${phone}`,
      options: { data: { full_name: name, role, roles } },
    });
    setLoading(false);
    if (error) { Alert.alert('Error', error.message); return; }
    navigation.navigate('OTP', { phone, name, role });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← {t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{t('auth.signup')}</Text>
        <Text style={styles.subtitle}>{t('auth.joinSub')}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{t('auth.name')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('auth.namePlaceholder')}
            placeholderTextColor={Colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>{t('auth.phone')}</Text>
          <View style={styles.inputRow}>
            <GlyphText name="india" style={styles.countryCode}>+91</GlyphText>
            <TextInput
              style={styles.inputFlex}
              placeholder={t('auth.phonePlaceholder')}
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Text style={[styles.label, { marginTop: Spacing.sm }]}>{t('auth.selectRole')}</Text>
          <Text style={styles.hint}>{t('roles.multiHint')}</Text>
          <View style={styles.roleRow}>
            {ROLES.map(r => (
              <TouchableOpacity
                key={r.key}
                style={[styles.roleBtn, roles.includes(r.key) && styles.roleBtnActive]}
                onPress={() => toggleRole(r.key)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: roles.includes(r.key) }}>
                <Glyph name={r.glyph} size={34} style={styles.roleIcon} />
                <Text style={[styles.roleText, roles.includes(r.key) && styles.roleTextActive]}>
                  {t(`auth.roles.${r.key}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={t('auth.sendOTP')}
            onPress={handleSignup}
            loading={loading}
            fullWidth
            disabled={!name || phone.length < 10}
            style={{ marginTop: Spacing.lg }}
          />

          <TouchableOpacity style={styles.loginRow} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginText}>{t('auth.existingUser')} </Text>
            <Text style={styles.loginLink}>{t('auth.login')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, padding: Spacing.lg, paddingTop: 48 },
  back: { marginBottom: Spacing.md },
  backText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600' },
  title: { fontSize: FontSize.xxxl, fontWeight: '900', color: Colors.textMain, marginBottom: 4 },
  subtitle: { fontSize: FontSize.md, color: Colors.textMuted, marginBottom: Spacing.lg },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, ...Shadow.md },
  label: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMain, marginBottom: 6, marginTop: Spacing.md },
  input: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 52, fontSize: FontSize.md, color: Colors.textMain },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 52 },
  countryCode: { fontSize: FontSize.md, marginRight: 8, color: Colors.textMain },
  inputFlex: { flex: 1, fontSize: FontSize.lg, color: Colors.textMain },
  hint: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: -2 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  roleBtn: { flex: 1, minWidth: '45%', alignItems: 'center', padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border },
  roleBtnActive: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}15` },
  roleIcon: { marginBottom: 4 },
  roleText: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '500' },
  roleTextActive: { color: Colors.primary, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
  loginText: { fontSize: FontSize.sm, color: Colors.textMuted },
  loginLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '700' },
});
