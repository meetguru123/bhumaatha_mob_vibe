import React, { useRef, useState } from 'react';
import { ActivityIndicator, Animated, ImageStyle, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '../../constants/theme';
import { useAppStore } from '../../store/useAppStore';
import { Glyph } from '../art/Glyph';

interface Props {
  uri?: string;
  style?: StyleProp<ViewStyle>;
  /** called once the photo has finished loading (or failed) */
  onReady?: () => void;
}

/** In Lite mode, ask image CDNs that support resizing for a smaller file. */
export const liteUri = (uri: string, lite: boolean) => {
  if (!lite) return uri;
  if (/images\.unsplash\.com/.test(uri)) return uri.replace(/([?&])w=\d+/, '$1w=400').replace(/^([^?]+)$/, '$1?w=400');
  return uri;
};

/**
 * A still photo with a loading spinner, a gentle one-time fade-in and a leaf placeholder
 * when there is no image or it fails to load. No looping animation — easy on the battery.
 */
export const SmartImage: React.FC<Props> = ({ uri, style, onReady }) => {
  const lite = useAppStore(s => s.liteMode);
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>(uri ? 'loading' : 'error');
  const opacity = useRef(new Animated.Value(lite ? 1 : 0)).current;

  const done = (ok: boolean) => {
    setState(ok ? 'loaded' : 'error');
    if (ok && !lite) Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    onReady?.();
  };

  return (
    <View style={[styles.wrap, style]}>
      {state !== 'loaded' && (
        <View style={styles.center}>
          {state === 'loading' ? <ActivityIndicator color={Colors.primary} /> : <Glyph name="leaf" size={34} style={styles.leaf} />}
        </View>
      )}
      {uri ? (
        <Animated.Image
          source={{ uri: liteUri(uri, lite) }}
          resizeMode="cover"
          onLoad={() => done(true)}
          onError={() => done(false)}
          style={[StyleSheet.absoluteFill as StyleProp<ImageStyle>, { opacity }]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: Colors.primaryLight },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  leaf: { opacity: 0.35 },
});
