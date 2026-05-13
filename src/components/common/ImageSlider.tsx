import React, { useState } from 'react';
import { View, Image, FlatList, Text, StyleSheet, Dimensions } from 'react-native';
import { Colors, FontSize, Radius } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Props {
  images: string[];
  fallback?: string;
  height?: number;
}

export const ImageSlider: React.FC<Props> = ({ images, fallback, height = 280 }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const display = images.length > 0 ? images : fallback ? [fallback] : [];

  return (
    <View style={{ height, width: SCREEN_WIDTH }}>
      <FlatList
        data={display}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => `${i}`}
        onMomentumScrollEnd={e => {
          const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setCurrentIndex(index);
        }}
        renderItem={({ item }) => (
          <Image source={{ uri: item }} style={{ width: SCREEN_WIDTH, height }} resizeMode="cover" />
        )}
      />
      {display.length > 1 && (
        <View style={styles.counter}>
          <Text style={styles.counterText}>{currentIndex + 1}/{display.length}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  counter: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  counterText: {
    color: '#fff',
    fontSize: FontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
