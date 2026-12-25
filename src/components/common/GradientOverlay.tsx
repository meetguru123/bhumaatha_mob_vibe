import React, { useId, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

interface Props {
  color?: string;
  /** opacity at the start / end of the gradient */
  fromOpacity?: number;
  toOpacity?: number;
  /** where the gradient starts (0 = top, 1 = bottom) */
  start?: number;
  horizontal?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Fades an image into a dark tint so text on top stays readable. */
export const GradientOverlay: React.FC<Props> = ({
  color = '#061810',
  fromOpacity = 0,
  toOpacity = 0.85,
  start = 0.35,
  horizontal = false,
  style,
}) => {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // Size the SVG to its container explicitly — percentage sizes can resolve against the
  // window instead, leaving an un-tinted strip at the bottom of full-screen views.
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.w !== width || size.h !== height) setSize({ w: width, h: height });
  };

  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none" onLayout={onLayout}>
      {size && (
        <Svg width={size.w} height={size.h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2={horizontal ? '1' : '0'} y2={horizontal ? '0' : '1'}>
              <Stop offset={start} stopColor={color} stopOpacity={fromOpacity} />
              <Stop offset="1" stopColor={color} stopOpacity={toOpacity} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={size.w} height={size.h} fill={`url(#${id})`} />
        </Svg>
      )}
    </View>
  );
};
