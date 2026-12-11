import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addToHistory, clearHistory, readHistory } from './history';
import type { Analysis } from './schema';

const KEY = 'pdf-insight-history';

const analysis = (title: string): Analysis => ({
  document: {
    fileName: `${title}.pdf`,
    pages: 1,
    language: 'pl',
    type: 'inne',
    title,
    date: null,
  },
  summary: 'Opis.',
  keyPoints: ['a', 'b', 'c'],
  entities: { organizations: [], people: [] },
  amounts: [],
  dates: [],
  keywords: [],
});

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('history', () => {
  it('puts the newest analysis first', () => {
    addToHistory(analysis('A'));
    const list = addToHistory(analysis('B'));
    expect(list.map((i) => i.result.document.title)).toEqual(['B', 'A']);
    expect(readHistory()).toEqual(list);
    const savedAt = list[0]?.savedAt ?? '';
    expect(new Date(savedAt).toISOString()).toBe(savedAt);
  });

  it('keeps only the last 5', () => {
    for (let i = 1; i <= 7; i++) addToHistory(analysis(`D${i}`));
    expect(readHistory().map((i) => i.result.document.title)).toEqual([
      'D7',
      'D6',
      'D5',
      'D4',
      'D3',
    ]);
  });

  it('drops a stored item that fails the schema', () => {
    const good = { savedAt: '2026-12-11T10:00:00.000Z', result: analysis('A') };
    const bad = { savedAt: '2026-12-11T09:00:00.000Z', result: { x: 1 } };
    store.set(KEY, JSON.stringify([bad, good]));
    expect(readHistory()).toEqual([good]);
  });

  it('returns an empty list for unparsable JSON', () => {
    store.set(KEY, '{nope');
    expect(readHistory()).toEqual([]);
    store.set(KEY, '{"a":1}');
    expect(readHistory()).toEqual([]);
  });

  it('clears the history', () => {
    addToHistory(analysis('A'));
    clearHistory();
    expect(readHistory()).toEqual([]);
  });

  it('does nothing when localStorage throws', () => {
    const boom = () => {
      throw new Error('denied');
    };
    vi.stubGlobal('localStorage', {
      getItem: boom,
      setItem: boom,
      removeItem: boom,
    });
    expect(readHistory()).toEqual([]);
    expect(() => addToHistory(analysis('A'))).not.toThrow();
    expect(() => clearHistory()).not.toThrow();
  });
});
