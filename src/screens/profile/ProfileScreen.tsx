import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, Alert, StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { ProfileTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { LANGUAGES } from '../../constants/languages';
import { Language } from '../../types';
import { Badge } from '../../components/common/Badge';
import { getCategoryByKey } from '../../constants/categories';

type Props = NativeStackScreenProps<ProfileTabParams, 'ProfileScreen'>;

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useAppStore();
  const { selectedCategories, language, setLanguage } = usePreferencesStore();
  const [showLangPicker, setShowLangPicker] = useState(false);

  const handleLogout = () => {
    Alert.alert(t('profile.logoutConfirm'), '', [
      { text: t('profile.no'), style: 'cancel' },
      {
        text: t('profile.yes'),
        style: 'destructive',
        onPress: () => { logout(); usePreferencesStore.getState().reset(); },
      },
    ]);
  };

  const RoleEmoji: Record<string, string> = {
    farmer: '🌾',
    consumer: '🛒',
    volunteer: '🤝',
    explorer: '📸',
  };

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0] || '?'}</Text>
          </View>
          <Text style={styles.name}>{user?.name || 'Guest'}</Text>
          {user?.role && (
            <View style={styles.roleRow}>
              <Text style={styles.roleEmoji}>{RoleEmoji[user.role]}</Text>
              <Text style={styles.role}>{t(`auth.roles.${user.role}`)}</Text>
            </View>
          )}
          {user?.phone && <Text style={styles.phone}>+91 {user.phone}</Text>}
        </View>

        {/* Interests */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{t('preferences.title')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('EditPreferences', { fromProfile: true })}>
              <Text style={styles.editLink}>{t('common.edit')}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.chipsRow}>
            {selectedCategories.slice(0, 6).map(k => {
              const cat = getCategoryByKey(k);
              return cat ? (
                <Badge key={k} label={t(cat.labelKey)} color={`${cat.color}22`} textColor={cat.color} size="sm" />
              ) : null;
            })}
            {selectedCategories.length > 6 && (
              <Badge label={`+${selectedCategories.length - 6}`} color={Colors.border} textColor={Colors.textMuted} size="sm" />
            )}
          </View>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <MenuRow icon="storefront-outline" label={t('profile.myListings')} onPress={() => { /* coming soon */ }} />
          <MenuRow icon="bookmark-outline" label={t('profile.savedItems')} onPress={() => { /* coming soon */ }} />
          <MenuRow icon="seed-outline" label={t('seeds.title')} onPress={() => navigation.navigate('SeedDatabase')} />
          <MenuRow icon="hand-heart-outline" label={t('volunteer.title')} onPress={() => navigation.navigate('VolunteerListings')} />
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('profile.title')} Settings</Text>

          {/* Language */}
          <TouchableOpacity style={styles.menuRow} onPress={() => setShowLangPicker(v => !v)}>
            <Icon name="translate" size={22} color={Colors.primary} />
            <Text style={styles.menuLabel}>{t('profile.language')}</Text>
            <Text style={styles.menuValue}>{LANGUAGES.find(l => l.code === language)?.nativeLabel}</Text>
            <Icon name={showLangPicker ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textMuted} />
          </TouchableOpacity>

          {showLangPicker && (
            <View style={styles.langPicker}>
              {LANGUAGES.map(lang => (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.langOption, language === lang.code && styles.langOptionActive]}
                  onPress={() => { setLanguage(lang.code as Language); setShowLangPicker(false); }}>
                  <Text style={[styles.langOptionText, language === lang.code && styles.langOptionTextActive]}>
                    {lang.nativeLabel} — {lang.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Dark Mode */}
          <View style={styles.menuRow}>
            <Icon name="weather-night" size={22} color={Colors.primary} />
            <Text style={styles.menuLabel}>{t('profile.darkMode')}</Text>
            <Switch
              value={isDarkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <MenuRow icon="bell-outline" label={t('profile.notifications')} onPress={() => navigation.navigate('Settings', undefined)} />
          <MenuRow icon="information-outline" label={t('profile.about')} onPress={() => navigation.navigate('Settings', undefined)} />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Icon name="logout" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>{t('common.logout')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>{t('profile.version', { version: '1.0.0' })}</Text>
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const MenuRow = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
  <TouchableOpacity style={styles.menuRow} onPress={onPress}>
    <Icon name={icon} size={22} color={Colors.primary} />
    <Text style={styles.menuLabel}>{label}</Text>
    <Icon name="chevron-right" size={20} color={Colors.textMuted} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  profileHeader: { alignItems: 'center', paddingTop: 60, paddingBottom: Spacing.lg, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  avatarText: { fontSize: 32, color: '#fff', fontWeight: '700' },
  name: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textMain },
  roleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
  roleEmoji: { fontSize: 16 },
  role: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  phone: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 4 },
  section: { backgroundColor: Colors.surface, marginTop: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.border },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain },
  editLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuLabel: { flex: 1, fontSize: FontSize.md, color: Colors.textMain },
  menuValue: { fontSize: FontSize.sm, color: Colors.textMuted, marginRight: 4 },
  langPicker: { backgroundColor: Colors.background, borderRadius: Radius.md, overflow: 'hidden', marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  langOption: { padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  langOptionActive: { backgroundColor: `${Colors.primary}15` },
  langOptionText: { fontSize: FontSize.md, color: Colors.textMain },
  langOptionTextActive: { color: Colors.primary, fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, margin: Spacing.lg, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.error },
  logoutText: { fontSize: FontSize.md, color: Colors.error, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted },
});
