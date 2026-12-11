import { analysisSchema } from './schema';
import type { Analysis } from './schema';

export type HistoryItem = { savedAt: string; result: Analysis };

const KEY = 'pdf-insight-history';
const MAX = 5;

export function readHistory(): HistoryItem[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.flatMap((item: unknown) => {
      const { savedAt, result } = (item ?? {}) as Partial<HistoryItem>;
      const parsed = analysisSchema.safeParse(result);
      return typeof savedAt === 'string' && parsed.success
        ? [{ savedAt, result: parsed.data }]
        : [];
    });
  } catch {
    return [];
  }
}

export function addToHistory(result: Analysis): HistoryItem[] {
  const item = { savedAt: new Date().toISOString(), result };
  const list = [item, ...readHistory()].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage full or disabled: history just does nothing
  }
  return list;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // see addToHistory
  }
}
