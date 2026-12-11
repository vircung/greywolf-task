import { AppError, MESSAGES } from './errors';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function validateFile(file: File): AppError | null {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) return new AppError(MESSAGES.notPdf);
  if (file.size > MAX_FILE_BYTES) return new AppError(MESSAGES.tooBig);
  return null;
}
