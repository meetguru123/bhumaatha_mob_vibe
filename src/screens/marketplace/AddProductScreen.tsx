import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity, StatusBar, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MarketplaceTabParams } from '../../navigation/types';
import { Colors, FontSize, Spacing, Radius, Shadow } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { CATEGORIES } from '../../constants/categories';

type Props = NativeStackScreenProps<MarketplaceTabParams, 'AddProduct'>;

export const AddProductScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const units = ['kg', 'litre', 'unit', '500g', '250g', 'bunch'];

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise<void>(r => { setTimeout(r, 800); });
    setLoading(false);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancel}>{t('common.cancel')}</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>{t('marketplace.addProduct')}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={styles.label}>{t('marketplace.productName')}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Organic Turmeric" placeholderTextColor={Colors.textMuted} />
        </View>

        <View style={styles.row}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>{t('marketplace.price')} (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" placeholderTextColor={Colors.textMuted} />
          </View>
          <View style={[styles.field, { flex: 1, marginLeft: 12 }]}>
            <Text style={styles.label}>{t('marketplace.unit')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.unitRow}>
                {units.map(u => (
                  <TouchableOpacity key={u} style={[styles.unitBtn, unit === u && styles.unitBtnActive]} onPress={() => setUnit(u)}>
                    <Text style={[styles.unitText, unit === u && styles.unitTextActive]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t('marketplace.category')}</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.slice(0, 8).map(cat => (
              <TouchableOpacity
                key={cat.key}
                style={[styles.catBtn, selectedCategory === cat.key && styles.catBtnActive]}
                onPress={() => setSelectedCategory(cat.key)}>
                <Text style={styles.catText}>{t(cat.labelKey)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t('marketplace.description')}</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            placeholder="Describe your product..."
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        <TouchableOpacity style={styles.photosBtn}>
          <Icon name="camera-plus" size={24} color={Colors.primary} />
          <Text style={styles.photosBtnText}>{t('marketplace.addPhotos')}</Text>
        </TouchableOpacity>

        <Button
          title={t('common.submit')}
          onPress={handleSubmit}
          loading={loading}
          fullWidth
          disabled={!name || !price}
          style={{ marginTop: Spacing.lg }}
          size="lg"
        />
        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, paddingTop: 52, borderBottomWidth: 1, borderBottomColor: Colors.border },
  cancel: { fontSize: FontSize.md, color: Colors.primary },
  heading: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textMain },
  container: { padding: Spacing.lg },
  field: { marginBottom: Spacing.md },
  row: { flexDirection: 'row', marginBottom: Spacing.md },
  label: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMain, marginBottom: 6 },
  input: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12, fontSize: FontSize.md, color: Colors.textMain },
  textArea: { height: 100, textAlignVertical: 'top' },
  unitRow: { flexDirection: 'row', gap: 6 },
  unitBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border },
  unitBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  unitText: { fontSize: FontSize.xs, color: Colors.textMuted },
  unitTextActive: { color: '#fff' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border },
  catBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: FontSize.xs, color: Colors.textMuted },
  photosBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: Colors.primary, borderRadius: Radius.md, borderStyle: 'dashed', padding: Spacing.lg },
  photosBtnText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: '600' },
});
