import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  TextItem,
  TextMarkedContent,
} from 'pdfjs-dist/types/src/display/api';
import { AppError, MESSAGES } from './errors';

GlobalWorkerOptions.workerSrc = workerUrl;

export function joinTextItems(
  items: readonly (TextItem | TextMarkedContent)[],
): string {
  return items
    .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
    .join('')
    .trim();
}

export async function extractText(
  file: File,
): Promise<{ text: string; pages: number }> {
  const pages: string[] = [];
  let numPages: number;
  try {
    const task = getDocument({ data: await file.arrayBuffer() });
    try {
      const doc = await task.promise;
      numPages = doc.numPages;
      for (let n = 1; n <= numPages; n++) {
        const page = await doc.getPage(n);
        pages.push(joinTextItems((await page.getTextContent()).items));
      }
    } finally {
      await task.destroy();
    }
  } catch {
    throw new AppError(MESSAGES.unreadable);
  }
  const text = pages.join('\n').trim();
  if (!text) throw new AppError(MESSAGES.noText);
  return { text, pages: numPages };
}
