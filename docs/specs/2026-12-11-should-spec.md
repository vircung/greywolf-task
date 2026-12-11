---
ticket: none
date: 2026-12-11
status: draft
decisions: registered
branch: feature/should
base: main
---

# SHOULD scope: long documents (F-08) and analysis history (F-09)

## Goal

Two "plus" items from the brief, kept small enough to explain line by line:

- **F-08** — "Dzielenie tekstu na fragmenty i łączenie wyników": documents too
  long for one model call are split, analysed per fragment, and merged into one
  result that matches the schema.
- **F-09** — "Ostatnie wyniki zapisane lokalnie w przeglądarce": the last
  analyses are kept in the browser and can be reopened.

## Context

- MUST scope is shipped (`docs/specs/2026-12-11-frontend-must-spec.md`). The
  worker (`worker/src/index.ts`) accepts `{ text, fileName, pages }` up to
  200 000 characters of request body, calls Gemini once with one retry inside a
  shared 24 s budget, falls back to `gemini-3.5-flash-lite` on 429/503, and
  validates with `analysisSchema`.
- The free Gemini tier is the scarce resource: every extra call costs quota.
- A 12-page contract (~20 000 characters) takes 5–16 s per call.

## Parts and responsibilities

- `worker/src/chunks.ts` (new, pure functions, unit-tested with Vitest):
  `splitText(text, size)` and `mergeAnalyses(parts)`.
- `worker/src/index.ts`: chooses one call (short text) or the fragment path
  (long text), and runs the merge call for summary and key points.
- `src/lib/history.ts` (new, unit-tested): read, add and clear the history in
  `localStorage`.
- `src/components/History.tsx` (new): the list on the empty screen.
- `src/App.tsx`: saves each successful result and opens a result from history.

## Decisions

- **D1** — Text up to 60 000 characters goes through the existing single-call
  path unchanged.
- **D2** — Longer text is split into fragments of at most 60 000 characters,
  cut at the last line break before the limit (or hard-cut when a fragment has
  no line break), at most 4 fragments; more than that is `too_large` (413).
  The request body limit becomes 260 000 characters.
- **D3** — Fragments are analysed in parallel, one attempt each, with the same
  prompt plus the line "This is fragment i of n of one document."; any fragment
  failing fails the request with the existing error mapping.
- **D4** — The merge is deterministic except summary and key points:
  `document.language`, `type`, `title` and `date` come from the first fragment;
  `entities`, `amounts`, `dates` and `keywords` are concatenated in fragment
  order with exact duplicates removed.
- **D5** — One extra model call receives only the fragments' summaries and key
  points and returns `{ summary, keyPoints }` (3–5 sentences, 3–7 points, in
  the document's language); the merged result is validated with
  `analysisSchema` like any other.
- **D6** — All fragment calls and the merge call share the existing 24 s
  budget; the merge call uses the main model with fallback rules as today.
- **D7** — History keeps the last 5 successful analyses in `localStorage`
  under one key (`pdf-insight-history`), newest first, each as
  `{ savedAt, result }`; a stored item that fails `analysisSchema` is dropped
  on read.
- **D8** — The empty screen lists the history ("Ostatnie analizy": title, file
  name, date saved) below the upload zone, with "Wyczyść historię"; choosing
  an item shows its result exactly as after an analysis, with no network call.
- **D9** — A short note under the list says the history stays only in this
  browser.

## Non-goals

- Streaming partial results, progress per fragment, OCR (F-10).
- Server-side storage, sharing, or more than 5 history items.
- Semantic deduplication of merged lists (only exact duplicates).

## Constraints

- Brief: 30 s Definition of Done for a typical document; long documents may
  take longer but must stay within the worker budget or fail with the timeout
  message.
- Quota: a long document costs n + 1 calls (n ≤ 4); short documents cost the
  same as today.
- No new dependencies; Polish UI copy; smallest code the candidate can explain.

## Risks accepted

- Fragment boundaries can cut a sentence or a table; the model sees each
  fragment without its neighbours.
- `document.title` and `date` come from the first fragment even if a later
  fragment states them more precisely.
- `localStorage` can be full or disabled; history then silently does nothing.

## Verification

- Vitest: `splitText` (short text, line-break cut, hard cut, 4-fragment cap),
  `mergeAnalyses` (field sources, order, exact dedupe), history (add, cap at 5,
  drop invalid, clear).
- Real worker: the 12-page test PDF still takes one call; a synthetic long text
  (the test contract repeated to ~150 000 characters) returns a valid merged
  result within the budget.
- Browser: history appears after an analysis, reopens it without a request,
  survives a reload, and clears.
