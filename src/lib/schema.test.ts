import { describe, expect, it } from 'vitest';
import { analysisSchema } from './schema';

const valid = {
  document: {
    fileName: 'umowa.pdf',
    pages: 4,
    language: 'pl',
    type: 'umowa',
    title: 'Umowa serwisowa',
    date: '2026-09-01',
  },
  summary: 'Umowa określa zasady serwisu.',
  keyPoints: ['Okres umowy 12 mies.', 'Płatność miesięczna', 'SLA 99,9%'],
  entities: { organizations: ['Przykład sp. z o.o.'], people: [] },
  amounts: [{ value: 12500, currency: 'PLN', context: 'wynagrodzenie' }],
  dates: [{ date: '2026-10-01', context: 'termin płatności' }],
  keywords: ['serwis', 'SLA'],
};

describe('analysisSchema', () => {
  it('accepts the example from the brief', () => {
    expect(analysisSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts a null document date', () => {
    const data = { ...valid, document: { ...valid.document, date: null } };
    expect(analysisSchema.safeParse(data).success).toBe(true);
  });

  it('rejects a non-ISO date', () => {
    const data = { ...valid, dates: [{ date: '01.10.2026', context: 'x' }] };
    expect(analysisSchema.safeParse(data).success).toBe(false);
  });

  it('rejects fewer than 3 key points', () => {
    const data = { ...valid, keyPoints: ['one'] };
    expect(analysisSchema.safeParse(data).success).toBe(false);
  });

  it('rejects a missing required field', () => {
    const data: Partial<typeof valid> = { ...valid };
    delete data.summary;
    expect(analysisSchema.safeParse(data).success).toBe(false);
  });
});
