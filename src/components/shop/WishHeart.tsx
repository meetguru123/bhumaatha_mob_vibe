import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Colors, Shadow } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { useWishlist } from '../../hooks/shop/useWishlist';
import { toast } from './Toast';

/** ♡ / ♥ toggle for saving a product to the wishlist. */
export const WishHeart: React.FC<{ productId: string; size?: number; style?: ViewStyle; quiet?: boolean }> = ({ productId, size = 18, style, quiet }) => {
  const { t } = useTranslation();
  const { has, toggle, signedIn } = useWishlist();
  const saved = has(productId);
  const onPress = () => {
    if (!signedIn) return toast.error(t('shop.wishlist.signIn'));
    toggle.mutate(productId, {
      onSuccess: nowSaved => { if (!quiet) toast.success(t(nowSaved ? 'shop.wishlist.saved' : 'shop.wishlist.removed')); },
      onError: e => toast.error((e as Error).message),
    });
  };
  return (
    <PressableScale onPress={onPress} hitSlop={8} style={[styles.btn, { width: size + 16, height: size + 16, borderRadius: (size + 16) / 2 }, style]}
      accessibilityRole="button" accessibilityState={{ selected: saved }} accessibilityLabel={t(saved ? 'shop.wishlist.removed' : 'shop.wishlist.saved')}>
      <Icon name={saved ? 'heart' : 'heart-outline'} size={size} color={saved ? '#E0245E' : Colors.textMuted} />
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  btn: { backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
});
