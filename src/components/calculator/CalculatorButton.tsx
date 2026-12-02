import { Pressable, Text } from 'react-native';

import type { CalculatorColors, CalculatorTone } from './types';
import { styles } from './styles';

type Props = {
  label: string;
  tone: CalculatorTone;
  span?: number;
  accessibilityLabel?: string;
  onPress: () => void;
  colors: CalculatorColors;
  dark: boolean;
  landscape: boolean;
};

export function CalculatorButton({
  label,
  tone,
  span = 1,
  accessibilityLabel,
  onPress,
  colors,
  dark,
  landscape,
}: Props) {
  const backgroundColor =
    tone === 'equals'
      ? '#188B62'
      : tone === 'operator'
        ? dark
          ? '#173C30'
          : '#E0F2E9'
        : tone === 'utility'
          ? colors.backgroundSelected
          : dark
            ? '#24272B'
            : '#F0F0F3';
  const color =
    tone === 'equals'
      ? '#FFFFFF'
      : tone === 'operator'
        ? dark
          ? '#75D9AE'
          : '#14764F'
        : tone === 'utility'
          ? colors.textSecondary
          : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        landscape && styles.landscapeKey,
        { backgroundColor, flex: span, opacity: pressed ? 0.68 : 1 },
        tone === 'equals' && styles.equalsKey,
      ]}>
      <Text style={[styles.keyText, { color }, tone === 'utility' && styles.utilityKeyText]}>
        {label}
      </Text>
    </Pressable>
  );
}
