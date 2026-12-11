import { describe, expect, it } from 'vitest';
import { formatAmount, formatDate } from './format';

describe('formatAmount', () => {
  it('formats PLN in Polish', () => {
    const result = formatAmount(12500, 'PLN');
    expect(result).toBe(
      new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
      }).format(12500),
    );
    expect(result).toContain('12');
    expect(result).toContain('500,00');
  });
});

describe('formatDate', () => {
  it('returns an impossible date unchanged', () => {
    expect(formatDate('2026-13-01')).toBe('2026-13-01');
    expect(formatDate('2026-02-30')).toBe('2026-02-30');
  });

  it('formats a date without shifting the day', () => {
    expect(formatDate('2026-10-01')).toBe('1 października 2026');
  });
});
