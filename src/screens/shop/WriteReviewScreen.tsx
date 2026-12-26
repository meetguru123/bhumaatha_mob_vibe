import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppStackParams } from '../../navigation/types';
import { Colors, FontSize, Radius, Spacing } from '../../constants/theme';
import { Field, TopBar } from '../../components/common/ui';
import { PressableScale } from '../../components/common/PressableScale';
import { SmartImage } from '../../components/common/SmartImage';
import { BottomBar, Notice, PrimaryButton } from '../../components/shop/ShopKit';
import { toast } from '../../components/shop/Toast';
import { fetchMyReviews, submitReview } from '../../services/shop/api';

type Props = NativeStackScreenProps<AppStackParams, 'WriteReview'>;

export const WriteReviewScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { productId, title, thumbnail } = route.params;
  const mineQ = useQuery({ queryKey: ['shop', 'myReviews'], queryFn: fetchMyReviews });
  const existing = mineQ.data?.find(r => r.product_id === productId);
  const [rating, setRating] = useState(0);
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setRating(existing.rating);
      setHeadline(existing.title ?? '');
      setBody(existing.comment ?? '');
    }
  }, [existing]);

  const submit = async () => {
    if (!rating) return setError(t('shop.pickRating'));
    setBusy(true);
    setError(null);
    try {
      await submitReview({ product_id: productId, rating, title: headline.trim() || undefined, comment: body.trim() || undefined });
      qc.invalidateQueries({ queryKey: ['shop', 'reviews', productId] });
      qc.invalidateQueries({ queryKey: ['shop', 'myReviews'] });
      qc.invalidateQueries({ queryKey: ['shop', 'product'] });
      toast.success(t('shop.reviewThanks'));
      navigation.goBack();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={existing ? t('shop.editReview') : t('shop.writeReview')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.pad, { paddingBottom: 120 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <View style={styles.product}>
          <SmartImage uri={thumbnail ?? undefined} style={styles.thumb} />
          <Text style={styles.title} numberOfLines={2}>{title}</Text>
        </View>
        <Text style={styles.label}>{t('shop.yourRating')}</Text>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map(i => (
            <PressableScale key={i} onPress={() => setRating(i)} hitSlop={6} accessibilityLabel={`${i}`} accessibilityRole="radio" accessibilityState={{ checked: rating === i }}>
              <Icon name={rating >= i ? 'star' : 'star-outline'} size={44} color={Colors.accent} />
            </PressableScale>
          ))}
        </View>
        <Field label={t('shop.reviewTitle')} placeholder={t('shop.reviewTitlePh')} value={headline} onChangeText={setHeadline} maxLength={120} />
        <Field label={t('shop.reviewBody')} placeholder={t('shop.reviewBodyPh')} value={body} onChangeText={setBody} multiline maxLength={2000} />
        {!!error && <Notice tone="error" text={error} style={styles.mt} />}
      </ScrollView>
      <BottomBar bottomInset={insets.bottom}>
        <PrimaryButton label={t('shop.submitReview')} icon="send" onPress={submit} busy={busy} style={styles.flex} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  pad: { paddingHorizontal: Spacing.lg },
  mt: { marginTop: 14 },
  product: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, padding: 12, borderRadius: Radius.md },
  thumb: { width: 56, height: 56, borderRadius: 12, overflow: 'hidden' },
  title: { flex: 1, fontSize: FontSize.md, fontWeight: '800', color: Colors.textMain },
  label: { fontSize: FontSize.sm, fontWeight: '800', color: Colors.textMain, marginTop: 22 },
  stars: { flexDirection: 'row', gap: 6, marginTop: 8 },
});
