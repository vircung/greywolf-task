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
  let doc;
  try {
    doc = await getDocument({ data: await file.arrayBuffer() }).promise;
  } catch {
    throw new AppError(MESSAGES.unreadable);
  }
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    pages.push(joinTextItems((await page.getTextContent()).items));
  }
  const text = pages.join('\n').trim();
  if (!text) throw new AppError(MESSAGES.noText);
  return { text, pages: doc.numPages };
}
