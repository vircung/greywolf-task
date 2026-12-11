import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError, MESSAGES } from '../lib/errors';
import { MAX_BODY_CHARS } from '../lib/schema';
import { analyze } from './analyze';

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

const input = { text: 'treść', fileName: 'umowa.pdf', pages: 4 };

const stubFetch = (response: Response | Error) => {
  const fetchMock = vi.fn(() =>
    response instanceof Error
      ? Promise.reject(response)
      : Promise.resolve(response),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('analyze', () => {
  it('posts text, fileName and pages to VITE_API_URL/analyze', async () => {
    vi.stubEnv('VITE_API_URL', 'http://x');
    const fetchMock = stubFetch(Response.json(valid));
    await analyze(input);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('http://x/analyze');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(input);
  });

  it('returns the validated analysis', async () => {
    stubFetch(Response.json(valid));
    await expect(analyze(input)).resolves.toEqual(valid);
  });

  it('rejects an invalid 200 body', async () => {
    stubFetch(Response.json({ summary: 'x' }));
    const error = await analyze(input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).message).toBe(MESSAGES.invalidAi);
    expect((error as AppError).retryable).toBe(true);
  });

  it.each([
    [413, MESSAGES.tooLong, false],
    [429, MESSAGES.rateLimited, true],
    [502, MESSAGES.invalidAi, true],
    [504, MESSAGES.timeout, true],
    [500, MESSAGES.serverError, true],
    [403, MESSAGES.network, true],
  ])('maps status %i to its message', async (status, message, retryable) => {
    stubFetch(new Response('', { status }));
    const error = await analyze(input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).message).toBe(message);
    expect((error as AppError).retryable).toBe(retryable);
  });

  it('rejects a too-long text without sending it', async () => {
    const fetchMock = stubFetch(Response.json(valid));
    const error = await analyze({
      ...input,
      text: 'a'.repeat(MAX_BODY_CHARS),
    }).catch((e: unknown) => e);
    expect((error as AppError).message).toBe(MESSAGES.tooLong);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a network failure', async () => {
    stubFetch(new TypeError('Failed to fetch'));
    const error = await analyze(input).catch((e: unknown) => e);
    expect((error as AppError).message).toBe(MESSAGES.network);
    expect((error as AppError).retryable).toBe(true);
  });
});
