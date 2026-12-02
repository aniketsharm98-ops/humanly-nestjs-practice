import type { CalculatorOperator } from './types';

export function formatCalculatorValue(value: number) {
  if (!Number.isFinite(value)) {
    return 'Error';
  }

  const rounded = Number(value.toPrecision(15));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

export function calculate(
  left: number,
  right: number,
  operator: CalculatorOperator,
): number | null {
  if (operator === '÷' && right === 0) {
    return null;
  }

  const result =
    operator === '+'
      ? left + right
      : operator === '−'
        ? left - right
        : operator === '×'
          ? left * right
          : left / right;

  return Number.isFinite(result) ? result : null;
}

export function getCalculationError(operator: CalculatorOperator, right: number) {
  return operator === '÷' && right === 0 ? 'Cannot divide by zero' : 'Result is too large';
}
