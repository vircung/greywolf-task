import { AppError, MESSAGES } from '../lib/errors';
import { analysisSchema, MAX_BODY_CHARS, type Analysis } from '../lib/schema';

// Only a too-long document is final; every other failure may pass on retry.
const STATUS_ERRORS: Record<number, AppError> = {
  413: new AppError(MESSAGES.tooLong),
  429: new AppError(MESSAGES.rateLimited, true),
  502: new AppError(MESSAGES.invalidAi, true),
  504: new AppError(MESSAGES.timeout, true),
};

export async function analyze(input: {
  text: string;
  fileName: string;
  pages: number;
}): Promise<Analysis> {
  const body = JSON.stringify(input);
  // Same check as the worker's, so a too-long document is not uploaded first.
  if (body.length > MAX_BODY_CHARS) throw new AppError(MESSAGES.tooLong);
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
  } catch {
    throw new AppError(MESSAGES.network, true);
  }
  if (!response.ok) {
    throw (
      STATUS_ERRORS[response.status] ??
      new AppError(
        response.status >= 500 ? MESSAGES.serverError : MESSAGES.network,
        true,
      )
    );
  }
  const parsed = analysisSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!parsed.success) throw new AppError(MESSAGES.invalidAi, true);
  return parsed.data;
}
