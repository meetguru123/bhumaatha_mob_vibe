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
import { getCategoryByKey } from '../../constants/categories';

type Props = NativeStackScreenProps<ProfileTabParams, 'ProfileScreen'>;

const RoleEmoji: Record<string, string> = {
  farmer: '🌾', consumer: '🛒', volunteer: '🤝', explorer: '📸',
};
const RoleColor: Record<string, string> = {
  farmer: '#D1FAE5', consumer: '#DBEAFE', volunteer: '#FEF3C7', explorer: '#FCE7F3',
};
const RoleTextColor: Record<string, string> = {
  farmer: '#065F46', consumer: '#1E40AF', volunteer: '#92400E', explorer: '#831843',
};

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useAppStore();
  const { selectedCategories, language, setLanguage } = usePreferencesStore();
  const [showLangPicker, setShowLangPicker] = useState(false);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => { logout(); usePreferencesStore.getState().reset(); } },
    ]);
  };

  const interests = selectedCategories.slice(0, 4).map(k => getCategoryByKey(k)).filter(Boolean);

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || '?'}</Text>
          </View>
          <Text style={styles.name}>{user?.name || 'Guest'}</Text>
          {user?.phone && <Text style={styles.phone}>+91 {user.phone}</Text>}
          {user?.role && (
            <View style={[styles.rolePill, { backgroundColor: RoleColor[user.role] || Colors.primaryLight }]}>
              <Text style={styles.roleEmoji}>{RoleEmoji[user.role]}</Text>
              <Text style={[styles.roleText, { color: RoleTextColor[user.role] || Colors.primary }]}>
                {t(`auth.roles.${user.role}`)}
              </Text>
            </View>
          )}
        </View>

        {/* Interests */}
        {interests.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{t('preferences.title')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('EditPreferences', { fromProfile: true })}>
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.chipsRow}>
              {interests.map(cat => cat && (
                <View key={cat.key} style={[styles.chip, { backgroundColor: `${cat.color}18` }]}>
                  <Text style={[styles.chipText, { color: cat.color }]}>{t(cat.labelKey).split(' ')[0]}</Text>
                </View>
              ))}
              {selectedCategories.length > 4 && (
                <View style={[styles.chip, { backgroundColor: Colors.border }]}>
                  <Text style={[styles.chipText, { color: Colors.textMuted }]}>+{selectedCategories.length - 4}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>My Activity</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionTile}>
              <View style={[styles.actionIcon, { backgroundColor: '#FEF3C7' }]}>
                <Icon name="storefront-outline" size={22} color="#D97706" />
              </View>
              <Text style={styles.actionLabel}>Listings</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionTile}>
              <View style={[styles.actionIcon, { backgroundColor: '#DBEAFE' }]}>
                <Icon name="bookmark-outline" size={22} color="#2563EB" />
              </View>
              <Text style={styles.actionLabel}>Saved</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionTile} onPress={() => navigation.navigate('SeedDatabase')}>
              <View style={[styles.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                <Icon name="seed-outline" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Seeds</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionTile} onPress={() => navigation.navigate('VolunteerListings')}>
              <View style={[styles.actionIcon, { backgroundColor: '#FCE7F3' }]}>
                <Icon name="hand-heart-outline" size={22} color="#BE185D" />
              </View>
              <Text style={styles.actionLabel}>Volunteer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Settings</Text>

          <TouchableOpacity style={styles.settingRow} onPress={() => setShowLangPicker(v => !v)}>
            <View style={[styles.settingIcon, { backgroundColor: '#EDE9FE' }]}>
              <Icon name="translate" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.settingLabel}>{t('profile.language')}</Text>
            <Text style={styles.settingValue}>{LANGUAGES.find(l => l.code === language)?.nativeLabel}</Text>
            <Icon name={showLangPicker ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {showLangPicker && (
            <View style={styles.langPicker}>
              {LANGUAGES.map(lang => (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.langOption, language === lang.code && styles.langOptionActive]}
                  onPress={() => { setLanguage(lang.code as Language); setShowLangPicker(false); }}>
                  <Text style={[styles.langOptionText, language === lang.code && { color: Colors.primary, fontWeight: '700' }]}>
                    {lang.nativeLabel} — {lang.label}
                  </Text>
                  {language === lang.code && <Icon name="check" size={16} color={Colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: '#1C1C1E18' }]}>
              <Icon name="weather-night" size={18} color="#1C1C1E" />
            </View>
            <Text style={styles.settingLabel}>{t('profile.darkMode')}</Text>
            <Switch
              value={isDarkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: Colors.border, true: Colors.primaryBright }}
              thumbColor="#fff"
              style={{ transform: [{ scale: 0.85 }] }}
            />
          </View>

          <MenuRow icon="bell-outline" iconBg="#FEF3C7" iconColor="#D97706" label={t('profile.notifications')} onPress={() => navigation.navigate('Settings', undefined)} />
          <MenuRow icon="information-outline" iconBg="#DBEAFE" iconColor="#2563EB" label={t('profile.about')} onPress={() => navigation.navigate('Settings', undefined)} last />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Icon name="logout" size={18} color={Colors.error} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>BHUMATA v1.0.0 — Where Technology Meets Nature 🌿</Text>
      </ScrollView>
    </View>
  );
};

const MenuRow = ({ icon, iconBg, iconColor, label, onPress, last }: {
  icon: string; iconBg: string; iconColor: string; label: string; onPress: () => void; last?: boolean;
}) => (
  <TouchableOpacity style={[styles.settingRow, last && { borderBottomWidth: 0 }]} onPress={onPress}>
    <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
      <Icon name={icon} size={18} color={iconColor} />
    </View>
    <Text style={styles.settingLabel}>{label}</Text>
    <Icon name="chevron-right" size={18} color={Colors.textMuted} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.lg, paddingTop: 56, paddingBottom: 40 },

  profileCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center', marginBottom: Spacing.md, ...Shadow.sm },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  avatarText: { fontSize: 32, color: '#fff', fontWeight: '800' },
  name: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.textMain, letterSpacing: -0.3 },
  phone: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2, marginBottom: Spacing.sm },
  rolePill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5, marginTop: 4 },
  roleEmoji: { fontSize: 14 },
  roleText: { fontSize: FontSize.sm, fontWeight: '700' },

  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  cardTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMain, marginBottom: Spacing.sm },
  editLink: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 5 },
  chipText: { fontSize: FontSize.xs, fontWeight: '700' },

  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  actionTile: { alignItems: 'center', gap: 6, flex: 1 },
  actionIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: '600' },

  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  settingIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '500' },
  settingValue: { fontSize: FontSize.sm, color: Colors.textMuted, marginRight: 4 },

  langPicker: { backgroundColor: Colors.background, borderRadius: Radius.sm, overflow: 'hidden', marginBottom: 4 },
  langOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.sm, paddingHorizontal: Spacing.md },
  langOptionActive: { backgroundColor: Colors.primaryLight },
  langOptionText: { fontSize: FontSize.md, color: Colors.textMain },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.sm },
  logoutText: { fontSize: FontSize.md, color: Colors.error, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted, lineHeight: 18 },
});
