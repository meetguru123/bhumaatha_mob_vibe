import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Image, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { ProfileTabParams } from '../../navigation/types';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Colors, FontSize, Spacing, Radius, Shadow, TAB_BAR_SPACE } from '../../constants/theme';
import { NatureScene } from '../../components/nature/NatureScene';
import { StatusScrim } from '../../components/common/StatusScrim';
import { PressableScale } from '../../components/common/PressableScale';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useSavedStore } from '../../store/useSavedStore';
import { LANGUAGES } from '../../constants/languages';
import { getCategoryByKey } from '../../constants/categories';
import { Language, UserRole } from '../../types';
import { LevelCard } from '../../components/badges/LevelCard';
import { Glyph, GlyphName, GlyphText } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<ProfileTabParams, 'ProfileScreen'>;

const ROLES: { key: UserRole; glyph: GlyphName }[] = [
  { key: 'farmer', glyph: 'wheat' },
  { key: 'consumer', glyph: 'basket' },
  { key: 'volunteer', glyph: 'care' },
  { key: 'explorer', glyph: 'compass' },
];

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const appNav = useAppNavigation();
  const { user, logout, setRoles } = useAuthStore();
  const { liteMode, toggleLiteMode } = useAppStore();
  const { selectedCategories, language, setLanguage } = usePreferencesStore();
  const savedCount = useSavedStore(s => s.items.length);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  const handleLogout = () => {
    Alert.alert(t('profile.logoutTitle'), t('profile.logoutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => { logout(); usePreferencesStore.getState().reset(); } },
    ]);
  };

  const myRoles: UserRole[] = user?.roles?.length ? user.roles : [user?.role ?? 'consumer'];
  // Multi-select: people are often several of these at once. Keep at least one.
  const [savingRole, setSavingRole] = useState<UserRole | null>(null);
  const toggleRole = (role: UserRole) => {
    if (savingRole) return;
    const next = myRoles.includes(role) ? myRoles.filter(r => r !== role) : [...myRoles, role];
    if (!next.length) { Alert.alert(t('roles.atLeastOne')); return; }
    setSavingRole(role);
    setRoles(next)
      .catch(() => Alert.alert(t('common.error'), t('common.tryAgain')))
      .finally(() => setSavingRole(null));
  };

  const interests = selectedCategories.map(k => getCategoryByKey(k)).filter(Boolean);
  const tiles = [
    { key: 'orders', icon: 'package-variant-closed', bg: '#FFF1DB', color: '#A66300', label: t('shop.orders.title'), onPress: () => appNav.navigate('Orders') },
    { key: 'tickets', icon: 'ticket-confirmation-outline', bg: '#FCE4EE', color: '#AD1457', label: t('ev.myTickets'), onPress: () => appNav.navigate('MyEvents') },
    { key: 'hosting', icon: 'calendar-star', bg: '#EDE7F6', color: '#5E35B1', label: t('ev.host.myEvents'), onPress: () => appNav.navigate('HostedEvents') },
    { key: 'stayTrips', icon: 'bag-suitcase-outline', bg: '#E3F3E1', color: '#2E7D32', label: t('st.myBookings'), onPress: () => appNav.navigate('MyStayBookings') },
    { key: 'stayHost', icon: 'home-heart', bg: '#FFF4DC', color: '#A66300', label: t('st.host.myStays'), onPress: () => appNav.navigate('MyStays') },
    { key: 'shop', icon: 'storefront-outline', bg: '#E8F4FD', color: '#1C6FB8', label: t('shop.myShop'), onPress: () => appNav.navigate('SellerHome') },
    { key: 'listings', icon: 'barn', bg: '#DDF5E6', color: Colors.primary, label: t('profile.myListings'), onPress: () => appNav.navigate('MyListings') },
    { key: 'saved', icon: 'heart-outline', bg: '#FDE4E4', color: Colors.error, label: `${t('profile.saved')}${savedCount ? ` (${savedCount})` : ''}`, onPress: () => appNav.navigate('Saved') },
    { key: 'seeds', icon: 'seed-outline', bg: '#F6EAD4', color: '#8B5E1A', label: t('profile.shareSeeds'), onPress: () => appNav.navigate('ShareSeed') },
    { key: 'volunteer', icon: 'hand-heart-outline', bg: '#FCE4EE', color: '#BE185D', label: t('profile.volunteer'), onPress: () => appNav.navigate('Volunteer') },
    { key: 'blog', icon: 'book-open-page-variant-outline', bg: '#E3ECE5', color: '#0B3D2E', label: t('eg.bl.title'), onPress: () => appNav.navigate('Blog') },
  ];

  return (
    <View style={styles.flex}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        <NatureScene height={180} density="light" />
        <View style={styles.content}>
          <View style={styles.profileCard}>
            <PressableScale onPress={() => appNav.navigate('EditProfile')} accessibilityLabel={t('eg.pf.edit')}>
              <View style={styles.avatar}>
                {user?.avatar
                  ? <Image source={{ uri: user.avatar }} style={styles.avatarImg} />
                  : <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || '?'}</Text>}
              </View>
            </PressableScale>
            <Text style={styles.name}>{user?.name || t('home.friend')}</Text>
            {!!user?.phone && <Text style={styles.phone}>+91 {user.phone}</Text>}
            <PressableScale style={styles.editProfile} onPress={() => appNav.navigate('EditProfile')}>
              <Icon name="pencil-outline" size={15} color={Colors.primaryDark} />
              <Text style={styles.editProfileText}>{t('eg.pf.edit')}</Text>
            </PressableScale>

            <Text style={styles.roleTitle}>{t('roles.title')}</Text>
            <Text style={styles.roleHint}>{t('roles.multiHint')}</Text>
            <View style={styles.roles}>
              {ROLES.map(r => {
                const on = myRoles.includes(r.key);
                return (
                  <PressableScale key={r.key} style={[styles.role, on && styles.roleOn]} onPress={() => toggleRole(r.key)}
                    accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                    <View style={styles.roleTop}>
                      <Glyph name={r.glyph} size={28} />
                      <View style={[styles.roleCheck, on && styles.roleCheckOn]}>
                        {savingRole === r.key
                          ? <ActivityIndicator size="small" color={on ? Colors.primaryDark : Colors.primary} />
                          : on && <Icon name="check" size={14} color={Colors.primaryDark} />}
                      </View>
                    </View>
                    <Text style={[styles.roleText, on && styles.roleTextOn]}>{t(`auth.roles.${r.key}`)}</Text>
                    <Text style={[styles.roleDesc, on && styles.roleDescOn]} numberOfLines={2}>{t(`roles.${r.key}Desc`)}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          {/* Badges & eco level — tap to see every badge and how to earn it */}
          <View style={styles.badgesWrap}>
            <LevelCard compact onPress={() => appNav.navigate('Badges')} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.activity')}</Text>
            <View style={styles.tiles}>
              {tiles.map(tile => (
                <PressableScale key={tile.key} style={styles.tile} onPress={tile.onPress}>
                  <View style={[styles.tileIcon, { backgroundColor: tile.bg }]}><Icon name={tile.icon} size={24} color={tile.color} /></View>
                  <Text style={styles.tileLabel} numberOfLines={2}>{tile.label}</Text>
                </PressableScale>
              ))}
            </View>
          </View>

          {interests.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{t('profile.interests')}</Text>
                <PressableScale onPress={() => navigation.navigate('EditPreferences', { fromProfile: true })} style={styles.edit}>
                  <Text style={styles.editText}>{t('profile.edit')}</Text>
                </PressableScale>
              </View>
              <View style={styles.chips}>
                {interests.map(cat => cat && (
                  <View key={cat.key} style={[styles.chip, { backgroundColor: `${cat.color}18` }]}>
                    <Text style={[styles.chipText, { color: cat.color }]}>{t(cat.labelKey)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.settings')}</Text>
            <PressableScale style={styles.settingRow} onPress={() => setShowLangPicker(v => !v)} to={0.99}>
              <View style={[styles.settingIcon, { backgroundColor: '#EDE9FE' }]}><Icon name="translate" size={18} color="#7C3AED" /></View>
              <Text style={styles.settingLabel}>{t('profile.language')}</Text>
              <Text style={styles.settingValue}>{LANGUAGES.find(l => l.code === language)?.nativeLabel}</Text>
              <Icon name={showLangPicker ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
            </PressableScale>
            {showLangPicker && (
              <View style={styles.langPicker}>
                {LANGUAGES.map(lang => (
                  <PressableScale key={lang.code} style={[styles.langOption, language === lang.code && styles.langOptionActive]}
                    onPress={() => { setLanguage(lang.code as Language); setShowLangPicker(false); }}>
                    <Text style={[styles.langOptionText, language === lang.code && styles.langOptionTextActive]}>{lang.nativeLabel} — {lang.label}</Text>
                    {language === lang.code && <Icon name="check" size={16} color={Colors.primary} />}
                  </PressableScale>
                ))}
              </View>
            )}
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: '#E3F3E1' }]}><Icon name="leaf" size={18} color={Colors.primary} /></View>
              <View style={styles.flex1}>
                <Text style={styles.settingLabel}>{t('profile.liteMode')}</Text>
                <Text style={styles.settingSub}>{t('profile.liteModeSub')}</Text>
              </View>
              <Switch value={liteMode} onValueChange={toggleLiteMode} trackColor={{ false: Colors.border, true: Colors.primaryBright }} thumbColor="#fff" />
            </View>
            <PressableScale style={[styles.settingRow, styles.lastRow]} onPress={() => appNav.navigate('About')} to={0.99}>
              <View style={[styles.settingIcon, { backgroundColor: '#DBEAFE' }]}><Icon name="shield-check-outline" size={18} color="#2563EB" /></View>
              <Text style={styles.settingLabel}>{t('profile.aboutPromise')}</Text>
              <Icon name="chevron-right" size={18} color={Colors.textMuted} />
            </PressableScale>
          </View>

          <PressableScale style={styles.logoutBtn} onPress={handleLogout}>
            <Icon name="logout" size={18} color={Colors.error} />
            <Text style={styles.logoutText}>{t('profile.logout')}</Text>
          </PressableScale>
          <GlyphText name="leaf" style={styles.version} containerStyle={styles.versionRow}>BHUMAATHA · {t('common.tagline')}</GlyphText>
        </View>
      </Animated.ScrollView>
      <StatusScrim scrollY={scrollY} until={160} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  flex1: { flex: 1 },
  scroll: { paddingBottom: TAB_BAR_SPACE },
  content: { paddingHorizontal: Spacing.lg },
  profileCard: { marginTop: -56, backgroundColor: Colors.surface, borderRadius: Radius.xl, paddingBottom: Spacing.lg, paddingHorizontal: 16, alignItems: 'center', marginBottom: 14, ...Shadow.md },
  avatar: { width: 96, height: 96, borderRadius: 48, marginTop: -48, overflow: 'hidden', backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: Colors.surface, ...Shadow.md },
  avatarText: { fontSize: 38, color: '#fff', fontWeight: '900' },
  avatarImg: { width: '100%', height: '100%', borderRadius: 48 },
  editProfile: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.primaryLight },
  editProfileText: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primaryDark },
  name: { fontSize: FontSize.xxl, fontWeight: '900', color: Colors.textMain, letterSpacing: -0.6, marginTop: 10, textAlign: 'center' },
  phone: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  roleTitle: { alignSelf: 'flex-start', fontSize: FontSize.sm, fontWeight: '800', color: Colors.textSecondary, marginTop: 18 },
  roleHint: { alignSelf: 'flex-start', fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2, marginBottom: 10 },
  roleTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roleCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.separator, alignItems: 'center', justifyContent: 'center' },
  roleCheckOn: { backgroundColor: Colors.lime, borderColor: Colors.lime },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  role: { width: '47%', flexGrow: 1, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary, borderWidth: 1.5, borderColor: Colors.border },
  roleOn: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  roleEmoji: { fontSize: 22 },
  roleText: { fontSize: FontSize.md, fontWeight: '900', color: Colors.textMain, marginTop: 4 },
  roleTextOn: { color: '#fff' },
  roleDesc: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  roleDescOn: { color: 'rgba(255,255,255,0.8)' },
  badgesWrap: { marginBottom: 14 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 20, marginBottom: 14, ...Shadow.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginBottom: 12, letterSpacing: -0.3 },
  muted: { fontSize: FontSize.sm, color: Colors.textMuted, lineHeight: 20 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { width: 84, alignItems: 'center', padding: 10, borderRadius: Radius.md, backgroundColor: '#FFF6DE' },
  badgeEmoji: { fontSize: 30 },
  badgeName: { fontSize: 11, fontWeight: '800', color: '#6B4A0F', textAlign: 'center', textTransform: 'capitalize', marginTop: 4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 12 },
  // Four per row; the activity list has grown past what fits on one line.
  tile: { width: '22.5%', alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary },
  tileIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: '700', textAlign: 'center', paddingHorizontal: 2 },
  edit: { backgroundColor: Colors.primaryLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: Radius.full, marginBottom: 12 },
  editText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: Radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: FontSize.sm, fontWeight: '800' },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  lastRow: { borderBottomWidth: 0 },
  settingIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  settingSub: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  settingValue: { fontSize: FontSize.sm, color: Colors.textMuted, marginRight: 4 },
  langPicker: { backgroundColor: Colors.background, borderRadius: Radius.sm, overflow: 'hidden', marginBottom: 4 },
  langOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: Spacing.md },
  langOptionActive: { backgroundColor: Colors.primaryLight },
  langOptionText: { fontSize: FontSize.md, color: Colors.textMain },
  langOptionTextActive: { color: Colors.primary, fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FDECEC', borderRadius: Radius.full, height: 56, marginTop: 6, marginBottom: Spacing.md },
  logoutText: { fontSize: FontSize.md, color: Colors.error, fontWeight: '800' },
  versionRow: { justifyContent: 'center' },
  version: { textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted, lineHeight: 18 },
});
