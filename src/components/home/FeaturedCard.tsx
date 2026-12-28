import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Radius, FontSize, Spacing, Shadow } from '../../constants/theme';
import { Badge } from '../common/Badge';
import { Glyph, GlyphText } from '../art/Glyph';

interface Props {
  title: string;
  subtitle?: string;
  image?: string;
  badge?: string;
  badgeColor?: string;
  distance?: string;
  onPress?: () => void;
}

export const FeaturedCard: React.FC<Props> = ({
  title,
  subtitle,
  image,
  badge,
  badgeColor,
  distance,
  onPress,
}) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
    {image ? (
      <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
    ) : (
      <View style={[styles.image, styles.imagePlaceholder]}>
        <Glyph name="leaf" size={43} />
      </View>
    )}
    <View style={styles.content}>
      {badge && <Badge label={badge} color={badgeColor || Colors.accent} size="sm" />}
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
      {distance && <GlyphText name="pin" style={styles.distance}>{distance} km</GlyphText>}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    width: 200,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginRight: Spacing.md,
    ...Shadow.sm,
  },
  image: { width: '100%', height: 120 },
  imagePlaceholder: { backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontSize: 36 },
  content: { padding: Spacing.sm },
  title: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMain, marginTop: 4, lineHeight: 18 },
  subtitle: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  distance: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 4 },
});
