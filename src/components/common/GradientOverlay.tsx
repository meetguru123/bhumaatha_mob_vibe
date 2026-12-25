import React, { useId } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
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
  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={horizontal ? '1' : '0'} y2={horizontal ? '0' : '1'}>
          <Stop offset={start} stopColor={color} stopOpacity={fromOpacity} />
          <Stop offset="1" stopColor={color} stopOpacity={toOpacity} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
};
