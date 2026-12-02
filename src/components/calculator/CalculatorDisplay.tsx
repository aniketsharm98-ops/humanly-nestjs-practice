import { Text, View } from 'react-native';

import { styles } from './styles';

type Props = {
  value: string;
  expression: string;
  errorMessage: string;
  dark: boolean;
  landscape: boolean;
};

export function CalculatorDisplay({
  value,
  expression,
  errorMessage,
  dark,
  landscape,
}: Props) {
  return (
    <View
      style={[styles.displayContent, landscape && styles.landscapeDisplayContent]}
      accessibilityLiveRegion="polite">
      <Text
        numberOfLines={1}
        style={[
          styles.expression,
          landscape && styles.landscapeExpression,
          { color: errorMessage ? '#E05A4F' : dark ? '#B0B4BA' : '#60646C' },
        ]}>
        {expression || ' '}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.45}
        style={[
          styles.display,
          landscape && styles.landscapeDisplay,
          { color: errorMessage ? '#E05A4F' : dark ? '#FFFFFF' : '#000000' },
          value.length > 9 && styles.displayLong,
        ]}>
        {value}
      </Text>
    </View>
  );
}
