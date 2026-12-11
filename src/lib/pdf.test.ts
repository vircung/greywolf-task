import type {
  TextItem,
  TextMarkedContent,
} from 'pdfjs-dist/types/src/display/api';
import { describe, expect, it } from 'vitest';
import { joinTextItems } from './pdf';

const t = (str: string, hasEOL = false) => ({ str, hasEOL }) as TextItem;
const marked = { type: 'beginMarkedContent' } as TextMarkedContent;

describe('joinTextItems', () => {
  it('joins items without a separator', () => {
    expect(joinTextItems([t('wy'), t('łą'), t('cznie')])).toBe('wyłącznie');
  });

  it('adds a line break after hasEOL', () => {
    expect(joinTextItems([t('a', true), t('b')])).toBe('a\nb');
  });

  it('skips marked-content items', () => {
    expect(joinTextItems([t('a'), marked, t('b')])).toBe('ab');
  });

  it('returns empty for whitespace only', () => {
    expect(joinTextItems([t(' ', true)])).toBe('');
  });
});
