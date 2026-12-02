import { Colors } from '@/constants/theme';

export type CalculatorOperator = '+' | '−' | '×' | '÷';
export type CalculatorTone = 'number' | 'utility' | 'operator' | 'equals';

export type CalculatorColors = (typeof Colors)['light'] | (typeof Colors)['dark'];

export type CalculatorHistoryEntry = {
  expression: string;
  result: string;
};

export type CalculatorKey = {
  label: string;
  tone: CalculatorTone;
  onPress: () => void;
  accessibilityLabel?: string;
  span?: number;
};
