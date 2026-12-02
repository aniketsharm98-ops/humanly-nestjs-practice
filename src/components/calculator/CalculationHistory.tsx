import { FlatList, Pressable, Text, View } from 'react-native';

import type { CalculatorColors, CalculatorHistoryEntry } from './types';
import { styles } from './styles';

type Props = {
  history: CalculatorHistoryEntry[];
  colors: CalculatorColors;
  onClear: () => void;
  onSelect: (entry: CalculatorHistoryEntry) => void;
};

export function CalculationHistory({ history, colors, onClear, onSelect }: Props) {
  return (
    <View style={styles.historyPanel}>
      <View style={styles.historyHeader}>
        <Text style={[styles.historyTitle, { color: colors.text }]}>Recent calculations</Text>
        {history.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear calculation history"
            onPress={onClear}
            hitSlop={8}>
            <Text style={[styles.clearHistoryText, { color: colors.textSecondary }]}>Clear</Text>
          </Pressable>
        )}
      </View>
      {history.length === 0 ? (
        <View style={styles.emptyHistory}>
          <Text style={[styles.emptyHistoryText, { color: colors.textSecondary }]}>
            Your calculations will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item, index) => `${item.expression}-${index}`}
          contentContainerStyle={styles.historyList}
          style={styles.historyScroll}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.expression} ${item.result}. Use result`}
              onPress={() => onSelect(item)}
              style={({ pressed }) => [styles.historyItem, { opacity: pressed ? 0.65 : 1 }]}>
              <Text style={[styles.historyExpression, { color: colors.textSecondary }]}>
                {item.expression}
              </Text>
              <Text style={[styles.historyResult, { color: colors.text }]}>{item.result}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
