import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';

import { Colors, Spacing } from '@/constants/theme';
import { useHydrated } from '@/hooks/use-hydrated';

import { CalculationHistory } from './CalculationHistory';
import { CalculatorButton } from './CalculatorButton';
import { CalculatorDisplay } from './CalculatorDisplay';
import { calculate, formatCalculatorValue, getCalculationError } from './calculator-logic';
import { styles } from './styles';
import type {
  CalculatorHistoryEntry,
  CalculatorKey,
  CalculatorOperator,
} from './types';

export default function CalculatorScreen() {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const colors = Colors[dark ? 'dark' : 'light'];
  const { width, height, fontScale } = useWindowDimensions();
  const hydrated = useHydrated();
  const landscape = hydrated && width > height && height < 700;
  const compact = hydrated && (height < 680 || fontScale > 1.25);
  const horizontalPadding = hydrated
    ? Math.max(12, Math.min(20, Math.round(width * 0.05)))
    : 20;

  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [storedValue, setStoredValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<CalculatorOperator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [lastOperation, setLastOperation] = useState<{
    operator: CalculatorOperator;
    operand: number;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [history, setHistory] = useState<CalculatorHistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const clearAll = () => {
    setDisplay('0');
    setExpression('');
    setStoredValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setLastOperation(null);
    setErrorMessage('');
  };

  const showError = (message: string) => {
    setDisplay('Error');
    setExpression(message);
    setStoredValue(null);
    setOperator(null);
    setWaitingForOperand(true);
    setLastOperation(null);
    setErrorMessage(message);
  };

  const enterDigit = (digit: string) => {
    if (errorMessage) {
      clearAll();
      setDisplay(digit);
      return;
    }

    if (waitingForOperand) {
      if (operator === null) {
        setStoredValue(null);
        setLastOperation(null);
        setExpression('');
      }
      setDisplay(display === '-0' ? `-${digit}` : digit);
      setWaitingForOperand(false);
      return;
    }

    if (display.replace('-', '').replace('.', '').length >= 15) {
      return;
    }
    setDisplay(display === '0' ? digit : display + digit);
  };

  const enterDecimal = () => {
    if (errorMessage) {
      clearAll();
      setDisplay('0.');
      return;
    }

    if (waitingForOperand) {
      if (operator === null) {
        setStoredValue(null);
        setLastOperation(null);
        setExpression('');
      }
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }

    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const deleteDigit = () => {
    if (errorMessage) {
      clearAll();
      return;
    }

    if (waitingForOperand) {
      if (operator === null) {
        setExpression('');
        setLastOperation(null);
      }
      setDisplay('0');
      setWaitingForOperand(false);
      return;
    }

    const nextDisplay = display.slice(0, -1);
    setDisplay(nextDisplay === '' || nextDisplay === '-' ? '0' : nextDisplay);
  };

  const toggleSign = () => {
    if (errorMessage) return;
    if (waitingForOperand && operator !== null) {
      setDisplay('-0');
      setWaitingForOperand(false);
      return;
    }

    setDisplay(formatCalculatorValue(-Number(display)));
    setWaitingForOperand(false);
  };

  const applyPercent = () => {
    if (errorMessage || waitingForOperand) return;

    const value = Number(display);
    const percentage =
      operator === '+' || operator === '−'
        ? ((storedValue ?? 0) * value) / 100
        : value / 100;
    setDisplay(formatCalculatorValue(percentage));
  };

  const chooseOperator = (nextOperator: CalculatorOperator) => {
    if (errorMessage) return;
    const currentValue = Number(display);

    if (operator !== null && storedValue !== null && !waitingForOperand) {
      const result = calculate(storedValue, currentValue, operator);
      if (result === null) {
        showError(getCalculationError(operator, currentValue));
        return;
      }

      const formattedResult = formatCalculatorValue(result);
      setDisplay(formattedResult);
      setStoredValue(result);
      setExpression(`${formattedResult} ${nextOperator}`);
    } else {
      setStoredValue(currentValue);
      setExpression(`${display} ${nextOperator}`);
    }

    setOperator(nextOperator);
    setWaitingForOperand(true);
    setLastOperation(null);
  };

  const addHistoryEntry = (entry: CalculatorHistoryEntry) => {
    setHistory((previous) => [entry, ...previous]);
  };

  const performEquals = () => {
    if (errorMessage) return;

    if (operator !== null && storedValue !== null && !waitingForOperand) {
      const currentValue = Number(display);
      const result = calculate(storedValue, currentValue, operator);
      if (result === null) {
        showError(getCalculationError(operator, currentValue));
        return;
      }

      const resultText = formatCalculatorValue(result);
      const completedExpression = `${formatCalculatorValue(storedValue)} ${operator} ${formatCalculatorValue(currentValue)} =`;
      setDisplay(resultText);
      setExpression(completedExpression);
      addHistoryEntry({ expression: completedExpression, result: resultText });
      setLastOperation({ operator, operand: currentValue });
      setStoredValue(null);
      setOperator(null);
      setWaitingForOperand(true);
      return;
    }

    if (operator === null && lastOperation !== null && waitingForOperand) {
      const currentValue = Number(display);
      const result = calculate(currentValue, lastOperation.operand, lastOperation.operator);
      if (result === null) {
        showError(getCalculationError(lastOperation.operator, lastOperation.operand));
        return;
      }

      const resultText = formatCalculatorValue(result);
      const completedExpression = `${formatCalculatorValue(currentValue)} ${lastOperation.operator} ${formatCalculatorValue(lastOperation.operand)} =`;
      setDisplay(resultText);
      setExpression(completedExpression);
      addHistoryEntry({ expression: completedExpression, result: resultText });
    }
  };

  const selectHistoryEntry = (entry: CalculatorHistoryEntry) => {
    setDisplay(entry.result);
    setExpression(entry.expression);
    setStoredValue(null);
    setOperator(null);
    setWaitingForOperand(true);
    setLastOperation(null);
    setErrorMessage('');
    setShowHistory(false);
  };

  const keys: CalculatorKey[][] = [
    [
      { label: 'AC', tone: 'utility', onPress: clearAll, accessibilityLabel: 'Clear all' },
      { label: '±', tone: 'utility', onPress: toggleSign, accessibilityLabel: 'Toggle sign' },
      { label: '%', tone: 'utility', onPress: applyPercent, accessibilityLabel: 'Percent' },
      { label: '⌫', tone: 'utility', onPress: deleteDigit, accessibilityLabel: 'Delete last digit' },
    ],
    [
      { label: '7', tone: 'number', onPress: () => enterDigit('7') },
      { label: '8', tone: 'number', onPress: () => enterDigit('8') },
      { label: '9', tone: 'number', onPress: () => enterDigit('9') },
      { label: '÷', tone: 'operator', onPress: () => chooseOperator('÷'), accessibilityLabel: 'Divide' },
    ],
    [
      { label: '4', tone: 'number', onPress: () => enterDigit('4') },
      { label: '5', tone: 'number', onPress: () => enterDigit('5') },
      { label: '6', tone: 'number', onPress: () => enterDigit('6') },
      { label: '×', tone: 'operator', onPress: () => chooseOperator('×'), accessibilityLabel: 'Multiply' },
    ],
    [
      { label: '1', tone: 'number', onPress: () => enterDigit('1') },
      { label: '2', tone: 'number', onPress: () => enterDigit('2') },
      { label: '3', tone: 'number', onPress: () => enterDigit('3') },
      { label: '−', tone: 'operator', onPress: () => chooseOperator('−'), accessibilityLabel: 'Subtract' },
    ],
    [
      { label: '0', tone: 'number', onPress: () => enterDigit('0'), span: 2 },
      { label: '.', tone: 'number', onPress: enterDecimal, accessibilityLabel: 'Decimal point' },
      { label: '+', tone: 'operator', onPress: () => chooseOperator('+'), accessibilityLabel: 'Add' },
      { label: '=', tone: 'equals', onPress: performEquals, accessibilityLabel: 'Equals' },
    ],
  ];

  return (
    <SafeAreaView
      edges={['top', 'right', 'bottom', 'left']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.container,
          {
            maxWidth: landscape && !showHistory ? 900 : 560,
            paddingHorizontal: horizontalPadding,
            paddingTop: compact ? 6 : 12,
            paddingBottom:
              Platform.OS === 'web' ? Spacing.six + Spacing.three : 6,
            gap: showHistory ? 8 : landscape ? 6 : compact ? 8 : 16,
          },
          landscape && styles.landscapeContainer,
          showHistory && styles.historyContainer,
        ]}>
        <View
          style={[
            styles.displayColumn,
            landscape && styles.landscapeDisplayColumn,
            showHistory && styles.historyDisplayColumn,
          ]}>
          <View
            style={[
              styles.header,
              compact && styles.compactHeader,
              landscape && styles.landscapeHeader,
            ]}>
            <View>
              <Text
                style={[
                  styles.eyebrow,
                  compact && styles.compactEyebrow,
                  { color: colors.textSecondary },
                ]}>
                EVERYDAY MATH
              </Text>
              <Text style={[styles.title, compact && styles.compactTitle, { color: colors.text }]}>
                Calculator
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                showHistory ? 'Close calculation history' : 'Show calculation history'
              }
              onPress={() => setShowHistory((visible) => !visible)}
              style={({ pressed }) => [
                styles.historyButton,
                compact && styles.compactHistoryButton,
                { backgroundColor: colors.backgroundElement, opacity: pressed ? 0.7 : 1 },
              ]}>
              <Text style={[styles.historyButtonText, { color: colors.text }]}>
                {showHistory ? 'Calculator' : `History${history.length ? ` · ${history.length}` : ''}`}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.displayPanel,
              compact && !landscape && !showHistory && styles.compactDisplayPanel,
              landscape && styles.landscapeDisplayPanel,
              showHistory && styles.historyDisplayPanel,
              { backgroundColor: dark ? '#17191C' : '#F6F7F8' },
            ]}>
            {showHistory ? (
              <CalculationHistory
                history={history}
                colors={colors}
                onClear={() => setHistory([])}
                onSelect={selectHistoryEntry}
              />
            ) : (
              <CalculatorDisplay
                value={display}
                expression={expression}
                errorMessage={errorMessage}
                dark={dark}
                landscape={landscape}
              />
            )}
          </View>
        </View>

        <View
          style={[
            styles.keypad,
            compact && styles.compactKeypad,
            landscape && styles.landscapeKeypad,
            showHistory && styles.hiddenKeypad,
          ]}>
          {keys.map((row, rowIndex) => (
            <View
              key={`row-${rowIndex}`}
              style={[
                styles.keyRow,
                compact && styles.compactKeyRow,
                landscape && styles.landscapeKeyRow,
              ]}>
              {row.map((key) => (
                <CalculatorButton
                  key={key.label}
                  label={key.label}
                  tone={key.tone}
                  span={key.span}
                  accessibilityLabel={key.accessibilityLabel}
                  onPress={key.onPress}
                  colors={colors}
                  dark={dark}
                  landscape={landscape}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
