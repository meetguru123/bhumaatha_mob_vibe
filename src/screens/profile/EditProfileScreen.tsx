import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { Card, Field, SectionTitle, TopBar } from '../../components/common/ui';
import { Button } from '../../components/common/Button';
import { PressableScale } from '../../components/common/PressableScale';
import { BottomSheet } from '../../components/common/BottomSheet';
import { SkeletonBox } from '../../components/common/SkeletonCard';
import { pickAndUploadPhotos } from '../../lib/upload';
import { cancelAccountDeletion, fetchMyProfile, requestAccountDeletion, saveMyProfile } from '../../services/api/profile';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EditProfileScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useAppNavigation();
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuthStore();
  const userId = user!.id;
  const profileQ = useQuery({ queryKey: ['myProfile', userId], queryFn: () => fetchMyProfile(userId) });

  const [firstName, setFirst] = useState('');
  const [lastName, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatar] = useState<string | null>(null);
  const [notifyPush, setPush] = useState(true);
  const [notifyEmail, setMail] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [reason, setReason] = useState('');

  // Fill the form once the saved profile arrives.
  const p = profileQ.data;
  useEffect(() => {
    if (!p) return;
    setFirst(p.firstName); setLast(p.lastName); setEmail(p.email); setCity(p.city); setState(p.state);
    setBio(p.bio); setAvatar(p.avatarUrl); setPush(p.notifyPush); setMail(p.notifyEmail);
  }, [p]);

  const save = useMutation({
    mutationFn: async () => {
      if (!firstName.trim()) throw new Error(t('eg.pf.nameNeeded'));
      if (email.trim() && !EMAIL_RE.test(email.trim())) throw new Error(t('eg.pf.emailBad'));
      await saveMyProfile(userId, { firstName, lastName, email, city, state, bio, avatarUrl, notifyPush, notifyEmail });
    },
    onSuccess: () => {
      updateUser({ name: [firstName.trim(), lastName.trim()].filter(Boolean).join(' '), avatar: avatarUrl ?? undefined, email: email.trim() || undefined });
      queryClient.invalidateQueries({ queryKey: ['myProfile', userId] });
      queryClient.invalidateQueries({ queryKey: ['badgeStats'] });
      Alert.alert(t('eg.pf.saved'), undefined, [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const del = useMutation({
    mutationFn: () => requestAccountDeletion(reason),
    onSuccess: () => {
      setAskDelete(false);
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['myProfile', userId] });
      Alert.alert(t('eg.pf.deleteSent'), t('eg.pf.deleteSentBody'));
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const keep = useMutation({
    mutationFn: cancelAccountDeletion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myProfile', userId] });
      Alert.alert(t('eg.pf.kept'));
    },
    onError: (e: Error) => Alert.alert(t('common.error'), e.message),
  });

  const pickPhoto = async () => {
    setUploading(true);
    try {
      const [url] = await pickAndUploadPhotos('avatars', 1);
      if (url) setAvatar(url);
    } catch {
      Alert.alert(t('common.error'), t('eg.cm.uploadFail'));
    } finally {
      setUploading(false);
    }
  };

  const initial = (firstName || user?.name || '?')[0]?.toUpperCase();
  const pendingSince = p?.deletionRequestedAt
    ? new Date(p.deletionRequestedAt).toLocaleDateString(i18n.language === 'en' ? 'en-IN' : `${i18n.language}-IN`, { day: 'numeric', month: 'long' })
    : null;

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <TopBar title={t('eg.pf.title')} onBack={() => navigation.goBack()} />
      {profileQ.isLoading ? (
        <View style={styles.content}>
          <SkeletonBox height={120} borderRadius={Radius.lg} />
          <View style={styles.gap} />
          <SkeletonBox height={260} borderRadius={Radius.lg} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.photoRow}>
            <PressableScale onPress={pickPhoto} disabled={uploading} accessibilityLabel={avatarUrl ? t('eg.pf.changePhoto') : t('eg.pf.addPhoto')}>
              <View style={styles.avatar}>
                {avatarUrl
                  ? <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
                  : <Text style={styles.avatarText}>{initial}</Text>}
                {uploading && <View style={styles.avatarBusy}><ActivityIndicator color="#fff" /></View>}
              </View>
              <View style={styles.camera}><Icon name="camera" size={16} color="#fff" /></View>
            </PressableScale>
            <View style={styles.photoActions}>
              <Text style={styles.photoTitle}>{t('eg.pf.photo')}</Text>
              <PressableScale onPress={pickPhoto} disabled={uploading}>
                <Text style={styles.link}>{avatarUrl ? t('eg.pf.changePhoto') : t('eg.pf.addPhoto')}</Text>
              </PressableScale>
              {!!avatarUrl && (
                <PressableScale onPress={() => setAvatar(null)}>
                  <Text style={[styles.link, styles.linkMuted]}>{t('eg.pf.removePhoto')}</Text>
                </PressableScale>
              )}
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.flex}><Field label={t('eg.pf.first')} required value={firstName} onChangeText={setFirst} autoCapitalize="words" /></View>
            <View style={styles.flex}><Field label={t('eg.pf.last')} value={lastName} onChangeText={setLast} autoCapitalize="words" /></View>
          </View>
          <Field label={t('eg.pf.email')} hint={t('eg.pf.emailHint')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" icon="email-outline" />
          <View style={styles.row}>
            <View style={styles.flex}><Field label={t('eg.pf.city')} value={city} onChangeText={setCity} icon="map-marker-outline" /></View>
            <View style={styles.flex}><Field label={t('eg.pf.state')} value={state} onChangeText={setState} /></View>
          </View>
          <Field label={t('eg.pf.bio')} placeholder={t('eg.pf.bioPh')} value={bio} onChangeText={setBio} multiline maxLength={500} />

          <SectionTitle>{t('eg.pf.alerts')}</SectionTitle>
          <Card>
            <View style={styles.toggle}>
              <Icon name="bell-ring-outline" size={20} color={Colors.primary} />
              <Text style={styles.toggleLabel}>{t('eg.pf.push')}</Text>
              <Switch value={notifyPush} onValueChange={setPush} trackColor={{ false: Colors.border, true: Colors.primaryBright }} thumbColor="#fff" />
            </View>
            <View style={[styles.toggle, styles.toggleLast]}>
              <Icon name="email-outline" size={20} color={Colors.primary} />
              <Text style={styles.toggleLabel}>{t('eg.pf.emailAlerts')}</Text>
              <Switch value={notifyEmail} onValueChange={setMail} trackColor={{ false: Colors.border, true: Colors.primaryBright }} thumbColor="#fff" />
            </View>
          </Card>

          <Button title={t('eg.pf.save')} onPress={() => save.mutate()} loading={save.isPending} disabled={uploading} fullWidth size="lg" style={styles.save} />

          <SectionTitle>{t('eg.pf.danger')}</SectionTitle>
          {pendingSince ? (
            <View style={styles.pending}>
              <Text style={styles.pendingTitle}>{t('eg.pf.pending', { date: pendingSince })}</Text>
              <Text style={styles.pendingSub}>{t('eg.pf.pendingSub')}</Text>
              <Button title={t('eg.pf.cancelDelete')} variant="outline" onPress={() => keep.mutate()} loading={keep.isPending} style={styles.keep} />
            </View>
          ) : (
            <PressableScale style={styles.deleteBtn} onPress={() => setAskDelete(true)}>
              <Icon name="account-remove-outline" size={20} color={Colors.error} />
              <Text style={styles.deleteText}>{t('eg.pf.delete')}</Text>
            </PressableScale>
          )}
        </ScrollView>
      )}

      <BottomSheet visible={askDelete} onClose={() => setAskDelete(false)} title={t('eg.pf.deleteTitle')}>
        <Text style={styles.sheetBody}>{t('eg.pf.deleteBody')}</Text>
        <TextInput
          style={styles.reason}
          placeholder={t('eg.pf.deleteWhy')}
          placeholderTextColor={Colors.textMuted}
          value={reason}
          onChangeText={setReason}
          multiline
          maxLength={300}
        />
        <Button title={t('eg.pf.deleteConfirm')} onPress={() => del.mutate()} loading={del.isPending} fullWidth size="lg" style={styles.sheetBtn} />
        <Button title={t('common.cancel')} variant="ghost" onPress={() => setAskDelete(false)} fullWidth />
      </BottomSheet>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 56 },
  gap: { height: 14 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 6, marginBottom: 4 },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 4, borderColor: Colors.surface, ...Shadow.md },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 36, color: '#fff', fontWeight: '900' },
  avatarBusy: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  camera: { position: 'absolute', right: 0, bottom: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.primaryDark, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.surface },
  photoActions: { flex: 1, gap: 6 },
  photoTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  link: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.primary },
  linkMuted: { color: Colors.textMuted },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  toggleLast: { borderBottomWidth: 0 },
  toggleLabel: { flex: 1, fontSize: FontSize.md, color: Colors.textMain, fontWeight: '600' },
  save: { marginTop: 24 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: Radius.lg, backgroundColor: '#FDECEC' },
  deleteText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.error },
  pending: { padding: 16, borderRadius: Radius.lg, backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#F5C2C2' },
  pendingTitle: { fontSize: FontSize.md, fontWeight: '800', color: Colors.error },
  pendingSub: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4 },
  keep: { marginTop: 12, alignSelf: 'flex-start' },
  sheetBody: { fontSize: FontSize.md, color: Colors.textSecondary, lineHeight: 22 },
  reason: { minHeight: 80, marginTop: 14, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, fontSize: FontSize.md, color: Colors.textMain, textAlignVertical: 'top' },
  sheetBtn: { marginTop: 16, marginBottom: 6, backgroundColor: Colors.error },
});
