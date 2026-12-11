import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index';

const ORIGIN = 'https://app.test';

const env = {
  GEMINI_API_KEY: 'key',
  GEMINI_MODEL: 'main-model',
  GEMINI_THINKING_LEVEL: 'medium',
  GEMINI_FALLBACK_MODEL: 'fallback-model',
  ALLOWED_ORIGINS: ORIGIN,
  LIMITER: { limit: async () => ({ success: true }) },
};

const analysis = {
  document: { language: 'pl', type: 'umowa', title: 'Umowa', date: null },
  summary: 'Krótka umowa.',
  keyPoints: ['a', 'b', 'c'],
  entities: { organizations: [], people: [] },
  amounts: [],
  dates: [],
  keywords: [],
};

const gemini = (body: unknown) =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }],
  });

// Each call to Gemini gets the next response; returns the mock to inspect the URLs.
const stubGemini = (...responses: Response[]) => {
  const fetchMock = vi.fn(async () => responses.shift()!);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const post = (body: string, headers: Record<string, string> = {}) =>
  worker.fetch!(
    new Request('https://api.test/analyze', {
      method: 'POST',
      headers: { Origin: ORIGIN, ...headers },
      body,
    }) as Parameters<NonNullable<typeof worker.fetch>>[0],
    env as never,
  );

const analyze = () =>
  post(JSON.stringify({ text: 'treść', fileName: 'u.pdf', pages: 2 }));

const modelOf = (fetchMock: ReturnType<typeof stubGemini>, call: number) =>
  String((fetchMock.mock.calls[call] as unknown[])[0]).match(
    /models\/([^:]+):/,
  )?.[1];

afterEach(() => vi.unstubAllGlobals());

describe('worker /analyze', () => {
  it('returns the analysis with fileName and pages from the request', async () => {
    stubGemini(gemini(analysis));
    const res = await analyze();
    expect(res.status).toBe(200);
    const body = (await res.json()) as typeof analysis;
    expect(body.document).toMatchObject({ fileName: 'u.pdf', pages: 2 });
  });

  it.each([429, 503])(
    'retries on the fallback model after %i',
    async (status) => {
      const fetchMock = stubGemini(
        new Response('', { status }),
        gemini(analysis),
      );
      const res = await analyze();
      expect(res.status).toBe(200);
      expect(modelOf(fetchMock, 0)).toBe('main-model');
      expect(modelOf(fetchMock, 1)).toBe('fallback-model');
    },
  );

  it('retries an invalid answer on the main model, then returns 502', async () => {
    const fetchMock = stubGemini(gemini({ x: 1 }), gemini({ x: 1 }));
    const res = await analyze();
    expect(res.status).toBe(502);
    expect(modelOf(fetchMock, 1)).toBe('main-model');
  });

  it.each([
    [429, 429, 'rate_limited'],
    [503, 503, 'upstream_unavailable'],
  ])(
    'maps Gemini %i on both models to %i',
    async (gemStatus, status, error) => {
      stubGemini(
        new Response('', { status: gemStatus }),
        new Response('', { status: gemStatus }),
      );
      const res = await analyze();
      expect(res.status).toBe(status);
      expect(await res.json()).toMatchObject({ error });
    },
  );

  it('rejects a body declared too large before reading it', async () => {
    const fetchMock = stubGemini();
    const res = await post('{}', { 'Content-Length': '2000000' });
    expect(res.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
