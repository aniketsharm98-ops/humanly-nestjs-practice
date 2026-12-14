import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '../theme';

export function BrandMark({ size = 48 }: { size?: number }) {
  return (
    <Image
      source={require('../assets/fanmire-official-google-play.png')}
      accessibilityLabel="Fanmire"
      accessibilityRole="image"
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  );
}

export function BrandLockup({
  palette,
  size = 34,
}: {
  palette: Palette;
  size?: number;
}) {
  return (
    <View style={styles.lockup}>
      <BrandMark size={size} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.wordmark, { color: palette.text, fontSize: size * 0.62 }]}
      >
        Fanmire
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
    flexShrink: 1,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: 0.1,
    flexShrink: 1,
  },
});
