import { z } from 'zod';

// Request body cap shared by the client and the worker (about 300 pages).
export const MAX_BODY_CHARS = 600_000;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const analysisSchema = z.object({
  document: z.object({
    fileName: z.string(),
    pages: z.number().int().positive(),
    language: z.string().regex(/^[a-z]{2}$/), // ISO 639-1
    type: z.enum(['faktura', 'umowa', 'oferta', 'raport', 'inne']),
    title: z.string(),
    date: isoDate.nullable(),
  }),
  summary: z.string().min(1),
  keyPoints: z.array(z.string()).min(3).max(7),
  entities: z.object({
    organizations: z.array(z.string()),
    people: z.array(z.string()),
  }),
  amounts: z.array(
    z.object({
      value: z.number(),
      currency: z.string().regex(/^[A-Z]{3}$/), // ISO 4217
      context: z.string(),
    }),
  ),
  dates: z.array(z.object({ date: isoDate, context: z.string() })),
  keywords: z.array(z.string()),
});

export type Analysis = z.infer<typeof analysisSchema>;
