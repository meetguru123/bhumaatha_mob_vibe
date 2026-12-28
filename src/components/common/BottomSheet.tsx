import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { haptic } from '../../utils/haptics';

/**
 * Slide-up sheet that stays above the keyboard. The backdrop fades, the sheet springs up,
 * and it can be dragged down by its handle or title to close.
 */
export const BottomSheet: React.FC<{ visible: boolean; onClose: () => void; title?: string; children: React.ReactNode }> = ({ visible, onClose, title, children }) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [mounted, setMounted] = useState(visible);
  const y = useRef(new Animated.Value(height)).current; // sheet offset
  const drag = useRef(new Animated.Value(0)).current; // finger offset while dragging
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      if (reduce) { y.setValue(0); return; }
      y.setValue(height);
      Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220, mass: 0.9 }).start();
    } else if (mounted) {
      if (reduce) { setMounted(false); return; }
      Animated.timing(y, { toValue: height, duration: 200, useNativeDriver: true }).start(() => setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          haptic.tap();
          closeRef.current();
        } else {
          Animated.spring(drag, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 260 }).start();
        }
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  if (!mounted) return null;

  const translateY = Animated.add(y, drag);
  const backdrop = translateY.interpolate({ inputRange: [0, height * 0.6], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdrop }]}>
          <Pressable style={styles.flex} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>
        <View style={styles.flex} pointerEvents="box-none" />
        <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 18, transform: [{ translateY }] }]}>
          <View {...pan.panHandlers} style={styles.grab}>
            <View style={styles.handle} />
            {title ? <Text style={styles.title}>{title}</Text> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(6,24,16,0.45)' },
  sheet: { maxHeight: '88%', backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing.lg, paddingTop: 10 },
  grab: { paddingBottom: 2 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.separator, marginBottom: 14 },
  title: { fontSize: FontSize.xl, fontWeight: '900', color: Colors.textMain, marginBottom: 12 },
});
