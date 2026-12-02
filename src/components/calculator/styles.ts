import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 16,
    minHeight: 0,
  },
  landscapeContainer: {
    maxWidth: 900,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  historyContainer: {
    flexDirection: 'column',
    gap: 8,
  },
  displayColumn: {
    flex: 1,
    minHeight: 0,
    gap: 12,
  },
  landscapeDisplayColumn: {
    flex: 1,
    minWidth: 0,
    gap: 0,
  },
  historyDisplayColumn: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
  },
  compactHeader: {
    minHeight: 44,
  },
  landscapeHeader: {
    minHeight: 40,
  },
  compactEyebrow: {
    height: 0,
    opacity: 0,
    fontSize: 0,
    letterSpacing: 0,
  },
  compactTitle: {
    fontSize: 21,
    marginTop: 0,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  historyButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  compactHistoryButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  historyButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  displayPanel: {
    flex: 1,
    minHeight: 130,
    maxHeight: 300,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 18,
    minWidth: 0,
  },
  compactDisplayPanel: {
    minHeight: 92,
    maxHeight: 190,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  landscapeDisplayPanel: {
    minHeight: 0,
    maxHeight: undefined,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  historyDisplayPanel: {
    flex: 1,
    minHeight: 0,
    maxHeight: '100%',
  },
  displayContent: {
    flex: 1,
    minHeight: 0,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  landscapeDisplayContent: {
    paddingTop: 12,
  },
  expression: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 10,
    textAlign: 'right',
    maxWidth: '100%',
  },
  landscapeExpression: {
    fontSize: 13,
    marginBottom: 4,
  },
  display: {
    fontSize: 64,
    fontWeight: '300',
    letterSpacing: -2,
    textAlign: 'right',
    maxWidth: '100%',
  },
  displayLong: {
    fontSize: 48,
  },
  landscapeDisplay: {
    fontSize: 40,
  },
  historyPanel: {
    flex: 1,
    minHeight: 0,
  },
  historyScroll: {
    flex: 1,
    minHeight: 0,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  clearHistoryText: {
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  emptyHistory: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHistoryText: {
    fontSize: 14,
    textAlign: 'center',
  },
  historyList: {
    flexGrow: 1,
    gap: 12,
    paddingBottom: 4,
  },
  historyItem: {
    alignItems: 'flex-end',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#77777730',
  },
  historyExpression: {
    fontSize: 13,
    marginBottom: 3,
  },
  historyResult: {
    fontSize: 20,
    fontWeight: '600',
  },
  keypad: {
    flex: 2.25,
    minHeight: 0,
    gap: 10,
  },
  compactKeypad: {
    gap: 6,
  },
  landscapeKeypad: {
    flex: 1.55,
    gap: 4,
  },
  hiddenKeypad: {
    display: 'none',
  },
  keyRow: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
    gap: 10,
  },
  compactKeyRow: {
    gap: 6,
  },
  landscapeKeyRow: {
    gap: 4,
  },
  key: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeKey: {
    minHeight: 40,
    borderRadius: 18,
  },
  equalsKey: {
    borderRadius: 22,
  },
  keyText: {
    fontSize: 26,
    fontWeight: '500',
  },
  utilityKeyText: {
    fontSize: 18,
    fontWeight: '600',
  },
});
