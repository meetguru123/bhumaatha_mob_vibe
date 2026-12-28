import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { create } from 'zustand';
import { Colors, FontSize, Radius, Shadow } from '../../constants/theme';
import { PressableScale } from '../common/PressableScale';
import { haptic } from '../../utils/haptics';

type ToastMsg = { id: number; text: string; tone: 'success' | 'error' | 'info'; action?: { label: string; onPress: () => void } };

const useToastStore = create<{ msg: ToastMsg | null; show: (m: Omit<ToastMsg, 'id'>) => void; hide: () => void }>(set => ({
  msg: null,
  show: m => set({ msg: { ...m, id: Date.now() } }),
  hide: () => set({ msg: null }),
}));

export const toast = {
  success: (text: string, action?: ToastMsg['action']) => { haptic.success(); useToastStore.getState().show({ text, tone: 'success', action }); },
  error: (text: string) => { haptic.error(); useToastStore.getState().show({ text, tone: 'error' }); },
  info: (text: string) => useToastStore.getState().show({ text, tone: 'info' }),
};

/** One toast at a time, above the tab bar. Rendered once at the app root. */
export const ToastHost: React.FC = () => {
  const msg = useToastStore(s => s.msg);
  const hide = useToastStore(s => s.hide);
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!msg) return;
    y.setValue(0);
    Animated.timing(y, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(hide, msg.action ? 4000 : 2600);
    return () => clearTimeout(timer);
  }, [msg, hide, y]);

  if (!msg) return null;
  const icon = msg.tone === 'success' ? 'check-circle' : msg.tone === 'error' ? 'alert-circle' : 'information';
  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 96, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
      <View style={[styles.toast, msg.tone === 'error' && { backgroundColor: '#7A1F23' }]}>
        <Icon name={icon} size={20} color={msg.tone === 'error' ? '#FFB4B4' : Colors.lime} />
        <Text style={styles.text} numberOfLines={3}>{msg.text}</Text>
        {msg.action && (
          <PressableScale onPress={() => { hide(); msg.action!.onPress(); }} hitSlop={8}>
            <Text style={styles.action}>{msg.action.label}</Text>
          </PressableScale>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.primaryDark, borderRadius: Radius.md, paddingHorizontal: 16, paddingVertical: 14, width: '100%', ...Shadow.lg },
  text: { flex: 1, color: '#fff', fontSize: FontSize.sm, fontWeight: '700', lineHeight: 19 },
  action: { color: Colors.accent, fontWeight: '900', fontSize: FontSize.sm },
});
