import React from 'react';
import { Image, StyleProp, Text, TextStyle } from 'react-native';
import { NatureStar, starEmoji } from '../../services/api/natureStars';

/** A Nature Star's picture: the uploaded image if the team added one, else its emoji. */
export const StarIcon: React.FC<{ star: Pick<NatureStar, 'badge' | 'emoji' | 'imageUrl'>; size: number; style?: StyleProp<TextStyle> }> = ({ star, size, style }) =>
  star.imageUrl ? (
    <Image source={{ uri: star.imageUrl }} style={{ width: size * 1.15, height: size * 1.15, borderRadius: size * 0.3 }} resizeMode="cover" />
  ) : (
    <Text style={[{ fontSize: size }, style]}>{starEmoji(star)}</Text>
  );
