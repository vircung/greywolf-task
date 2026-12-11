import { AppError, MESSAGES } from '../lib/errors';
import { analysisSchema, type Analysis } from '../lib/schema';

const STATUS_MESSAGES: Record<number, string> = {
  413: MESSAGES.tooLong,
  429: MESSAGES.rateLimited,
  502: MESSAGES.invalidAi,
  504: MESSAGES.timeout,
};

export async function analyze(input: {
  text: string;
  fileName: string;
  pages: number;
}): Promise<Analysis> {
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new AppError(MESSAGES.network);
  }
  if (!response.ok) {
    throw new AppError(STATUS_MESSAGES[response.status] ?? MESSAGES.network);
  }
  const parsed = analysisSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!parsed.success) throw new AppError(MESSAGES.invalidAi);
  return parsed.data;
}
