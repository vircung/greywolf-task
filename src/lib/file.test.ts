import { describe, expect, it } from 'vitest';
import { AppError, MESSAGES } from './errors';
import { MAX_FILE_BYTES, validateFile } from './file';

describe('validateFile', () => {
  it('accepts a PDF under 10 MB', () => {
    const file = new File(['%PDF'], 'a.pdf', { type: 'application/pdf' });
    expect(validateFile(file)).toBeNull();
  });

  it('accepts a .pdf name with an empty MIME type', () => {
    expect(validateFile(new File(['%PDF'], 'A.PDF', { type: '' }))).toBeNull();
  });

  it('rejects a non-PDF', () => {
    const error = validateFile(
      new File(['x'], 'a.txt', { type: 'text/plain' }),
    );
    expect(error).toBeInstanceOf(AppError);
    expect(error?.message).toBe(MESSAGES.notPdf);
  });

  it('rejects a file over 10 MB', () => {
    const file = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'a.pdf', {
      type: 'application/pdf',
    });
    expect(validateFile(file)?.message).toBe(MESSAGES.tooBig);
  });

  it('accepts exactly 10 MB', () => {
    const file = new File([new Uint8Array(MAX_FILE_BYTES)], 'a.pdf', {
      type: 'application/pdf',
    });
    expect(validateFile(file)).toBeNull();
  });
});
