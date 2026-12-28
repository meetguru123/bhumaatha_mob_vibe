import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Shadow, Spacing } from '../../constants/theme';
import { ChoiceChips, Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { createSellerProduct, fetchCategories, fetchSellerProducts, updateSellerProduct } from '../../services/shop/api';
import { pickAndUploadPhotos } from '../../lib/upload';
import { Glyph } from '../../components/art/Glyph';

type Props = NativeStackScreenProps<AppStackParams, 'SellerProductForm'>;
type SizeRow = { id?: string; title: string; price: string; mrp: string; stock: string };

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/,/g, '')));

export const SellerProductFormScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const productId = route.params?.productId;
  const editing = !!productId;
  const categoriesQ = useQuery({ queryKey: ['shop', 'categories'], queryFn: fetchCategories });
  const productsQ = useQuery({ queryKey: ['seller', 'products'], queryFn: fetchSellerProducts, enabled: editing });
  const existing = productsQ.data?.find(p => p.id === productId);

  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('');
  const [shelfLife, setShelfLife] = useState('');
  const [storage, setStorage] = useState('');
  const [visible, setVisible] = useState(true);
  const [sizes, setSizes] = useState<SizeRow[]>([{ title: '', price: '', mrp: '', stock: '' }]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setImages(existing.images.length ? existing.images : existing.thumbnail ? [existing.thumbnail] : []);
    setTitle(existing.title);
    setSubtitle(existing.subtitle ?? '');
    setDescription(existing.description ?? '');
    setCategory(existing.categories[0]?.id ?? '');
    setShelfLife(existing.details?.['Shelf life'] ?? '');
    setStorage(existing.details?.Storage ?? '');
    setVisible(existing.status === 'published');
    setSizes(existing.variants.map(v => ({ id: v.id, title: v.title, price: String(v.price ?? ''), mrp: v.mrp ? String(v.mrp) : '', stock: String(v.available_quantity ?? 0) })));
  }, [existing]);

  const addPhotos = async () => {
    setUploading(true);
    try {
      const urls = await pickAndUploadPhotos('products', 8 - images.length);
      setImages(s => [...s, ...urls].slice(0, 8));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const setSize = (i: number, k: keyof SizeRow, v: string) => setSizes(s => s.map((row, j) => (j === i ? { ...row, [k]: v } : row)));

  const save = async () => {
    if (title.trim().length < 2) return setError(t('shop.seller.product.errors.name'));
    if (!images.length) return setError(t('shop.seller.product.errors.photo'));
    const bad = sizes.some(s => !s.title.trim() || !(num(s.price) > 0) || !(num(s.stock) >= 0));
    if (bad) return setError(t('shop.seller.product.errors.size'));
    if (new Set(sizes.map(s => s.title.trim().toLowerCase())).size !== sizes.length) return setError(t('shop.seller.product.errors.dupSize'));
    setError(null);
    setBusy(true);
    const details: Record<string, string> = {};
    if (shelfLife.trim()) details['Shelf life'] = shelfLife.trim();
    if (storage.trim()) details.Storage = storage.trim();
    const common = {
      title: title.trim(), subtitle: subtitle.trim() || null, description: description.trim() || null,
      category_ids: category ? [category] : [], images, status: visible ? ('published' as const) : ('draft' as const),
      details: Object.keys(details).length ? details : null,
    };
    try {
      if (editing) {
        await updateSellerProduct(productId!, {
          ...common,
          variants: sizes.filter(s => s.id).map(s => ({ id: s.id!, price: num(s.price), mrp: num(s.mrp) > 0 ? num(s.mrp) : null, stock: Math.floor(num(s.stock)) })),
        });
        toast.success(t('shop.seller.saved'));
      } else {
        await createSellerProduct({
          ...common,
          variants: sizes.map(s => ({ title: s.title.trim(), price: num(s.price), mrp: num(s.mrp) > 0 ? num(s.mrp) : null, stock: Math.floor(num(s.stock)) })),
        });
        toast.success(t('shop.seller.product.published'));
      }
      qc.invalidateQueries({ queryKey: ['seller'] });
      qc.invalidateQueries({ queryKey: ['shop'] });
      navigation.goBack();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (editing && productsQ.isLoading) {
    return <View style={styles.root}><TopBar title={t('shop.seller.product.editTitle')} onBack={() => navigation.goBack()} /><ActivityIndicator color={Colors.primary} /></View>;
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <TopBar title={editing ? t('shop.seller.product.editTitle') : t('shop.seller.product.newTitle')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>{t('shop.seller.product.photos')} <Text style={styles.req}>*</Text></Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
          {images.map((u, i) => (
            <View key={u} style={styles.photo}>
              <SmartImage uri={u} style={StyleSheet.absoluteFill} />
              {i === 0 && <Glyph name="star" size={18} style={styles.cover} />}
              <PressableScale style={styles.removePhoto} onPress={() => setImages(s => s.filter(x => x !== u))} hitSlop={6} accessibilityLabel="remove photo">
                <Icon name="close" size={14} color="#fff" />
              </PressableScale>
            </View>
          ))}
          {images.length < 8 && (
            <PressableScale style={[styles.photo, styles.addPhoto]} onPress={addPhotos} disabled={uploading}>
              {uploading ? <ActivityIndicator color={Colors.primary} /> : <Icon name="camera-plus-outline" size={28} color={Colors.primary} />}
              <Text style={styles.addPhotoText}>{uploading ? t('shop.seller.product.uploading') : t('shop.seller.product.addPhoto')}</Text>
            </PressableScale>
          )}
        </ScrollView>
        <Text style={styles.hint}>{t('shop.seller.product.photosHint')}</Text>

        <Field label={t('shop.seller.product.name')} placeholder={t('shop.seller.product.namePh')} value={title} onChangeText={setTitle} required maxLength={120} />
        <Field label={t('shop.seller.product.subtitle')} placeholder={t('shop.seller.product.subtitlePh')} value={subtitle} onChangeText={setSubtitle} maxLength={160} />
        <Field label={t('shop.seller.product.description')} placeholder={t('shop.seller.product.descriptionPh')} value={description} onChangeText={setDescription} multiline />

        <Text style={styles.label}>{t('shop.seller.product.category')}</Text>
        <ChoiceChips options={(categoriesQ.data ?? []).map(c => ({ key: c.id, label: c.name }))} value={category} onChange={c => setCategory(prev => (prev === c ? '' : c))} />

        <Text style={styles.section}>{t('shop.seller.product.sizes')}</Text>
        <Text style={styles.hint}>{t('shop.seller.product.sizesHint')}</Text>
        {sizes.map((s, i) => (
          <View key={s.id ?? i} style={styles.sizeCard}>
            <View style={styles.sizeTop}>
              <TextInput value={s.title} onChangeText={v => setSize(i, 'title', v)} editable={!s.id} placeholder={t('shop.seller.product.sizePh')}
                placeholderTextColor={Colors.textMuted} style={[styles.sizeTitle, !!s.id && { color: Colors.textMuted }]} />
              {!s.id && sizes.length > 1 && (
                <PressableScale onPress={() => setSizes(x => x.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={t('shop.seller.product.removeSize')}>
                  <Icon name="trash-can-outline" size={20} color={Colors.error} />
                </PressableScale>
              )}
            </View>
            <View style={styles.sizeRow}>
              {([['price', t('shop.seller.product.price')], ['mrp', t('shop.seller.product.mrp')], ['stock', t('shop.seller.product.stock')]] as const).map(([k, label]) => (
                <View key={k} style={styles.flex}>
                  <Text style={styles.small}>{label}</Text>
                  <TextInput value={s[k]} onChangeText={v => setSize(i, k, v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" style={styles.numInput} placeholder="0" placeholderTextColor={Colors.textMuted} />
                </View>
              ))}
            </View>
          </View>
        ))}
        {!editing && (
          <PressableScale style={styles.addSize} onPress={() => setSizes(s => [...s, { title: '', price: '', mrp: '', stock: '' }])}>
            <Icon name="plus" size={18} color={Colors.primary} />
            <Text style={styles.addSizeText}>{t('shop.seller.product.addSize')}</Text>
          </PressableScale>
        )}

        <Field label={t('shop.seller.product.shelfLife')} placeholder={t('shop.seller.product.shelfLifePh')} value={shelfLife} onChangeText={setShelfLife} />
        <Field label={t('shop.seller.product.storage')} placeholder={t('shop.seller.product.storagePh')} value={storage} onChangeText={setStorage} />

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{t('shop.seller.product.visible')}</Text>
          <Switch value={visible} onValueChange={setVisible} trackColor={{ true: Colors.primaryBright, false: Colors.separator }} thumbColor="#fff" />
        </View>
        {!!error && <Notice tone="error" text={error} style={styles.mt} />}
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={editing ? t('shop.seller.product.saveChanges') : t('shop.seller.product.publish')} icon="check" onPress={save} busy={busy} disabled={uploading} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 14 },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 18, marginBottom: 8 },
  req: { color: Colors.error },
  hint: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  section: { fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, marginTop: 26 },
  photos: { gap: 10 },
  photo: { width: 96, height: 96, borderRadius: Radius.sm, overflow: 'hidden', backgroundColor: Colors.primaryLight },
  cover: { position: 'absolute', left: 6, top: 4, color: Colors.accent, fontSize: 16, fontWeight: '900' },
  removePhoto: { position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary },
  addPhotoText: { fontSize: 11, fontWeight: '800', color: Colors.primary, textAlign: 'center' },
  sizeCard: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, marginTop: 12, ...Shadow.sm },
  sizeTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sizeTitle: { flex: 1, fontSize: FontSize.lg, fontWeight: '900', color: Colors.textMain, padding: 0 },
  sizeRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  small: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, marginBottom: 4 },
  numInput: { height: 44, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain, backgroundColor: Colors.surfaceSecondary },
  addSize: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, padding: 14, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary },
  addSizeText: { fontSize: FontSize.md, fontWeight: '800', color: Colors.primary },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, padding: 14, backgroundColor: Colors.surface, borderRadius: Radius.md },
  switchLabel: { fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
});
