---
ticket: none
date: 2026-12-11
status: implemented
architect: LGTM
decisions: registered
branch: feature/should
base: main
---

# SHOULD scope: long documents (F-08) and analysis history (F-09)

## Goal

Two "plus" items from the brief, kept small enough to explain line by line:

- **F-08** — "Dzielenie tekstu na fragmenty i łączenie wyników": long
  documents must work. That goal is delivered by one model call (D10); the
  brief's literal technique, splitting and merging, is declined on the
  evidence in *Measurement*.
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

- `worker/src/index.ts`: the request body limit (D10).
- `src/lib/history.ts` (new, unit-tested): read, add and clear the history in
  `localStorage`.
- `src/components/History.tsx` (new): the list on the empty screen.
- `src/App.tsx`: saves each successful result and opens a result from history.

## Decisions

- **D1** — Text up to 60 000 characters goes through the single-call path. withdrawn F-08's goal is delivered by one call with a higher cap (D10), ruling: 2026-12-11
- **D2** — Longer text is split into at most 4 fragments of 60 000 characters. withdrawn fragments are not needed (D10), ruling: 2026-12-11; replaced by D10
- **D3** — Fragments are analysed in parallel, one attempt each. withdrawn no fragments (D10), ruling: 2026-12-11
- **D4** — Deterministic merge of fragment results. withdrawn no fragments (D10), ruling: 2026-12-11
- **D5** — A merge call for summary and key points. withdrawn no fragments (D10), ruling: 2026-12-11
- **D6** — Fragment calls and the merge call share the 24 s budget. withdrawn no fragments (D10), ruling: 2026-12-11
- **D7** — History keeps the last 5 successful analyses in `localStorage`
  under one key (`pdf-insight-history`), newest first, each as
  `{ savedAt, result }`; a stored item that fails `analysisSchema` is dropped
  on read.
- **D8** — The empty screen lists the history ("Ostatnie analizy": title, file
  name, date saved) below the upload zone, with "Wyczyść historię"; choosing
  an item shows its result exactly as after an analysis, with no network call.
- **D10** — Long documents are analysed in one model call: the worker's
  request body limit rises from 200 000 to 600 000 characters (about 550 000
  characters of text, ~300 pages); above it the existing `too_large` message
  applies. Argued in *Measurement*.
- **D9** — A short note under the list says the history stays only in this
  browser.

## Measurement

One call on the deployed worker (`gemini-4-hydrogen`, thinking `medium`), the
test contract repeated: 62 000 characters in 5.6 s, 145 000 in 6.2 s, 414 000
(~240 pages) in 9.1 s, each a valid result. The model reads 1M tokens, so
splitting would add 2–5× the free-tier quota and a merge step without better
quality or speed. The developer chose the higher cap with a README note over
the brief's literal "split and merge".

## Non-goals

- Splitting and merging (measured unnecessary), streaming, OCR (F-10).
- Server-side storage, sharing, or more than 5 history items.

## Constraints

- Brief: 30 s Definition of Done for a typical document; long documents may
  take longer but must stay within the worker budget or fail with the timeout
  message.
- Quota: every document costs one call, as today; a long one costs more
  tokens of the same call.
- No new dependencies; Polish UI copy; smallest code the candidate can explain.

## Risks accepted

- A very long document takes longer and uses more of the free-tier token
  quota per call; beyond ~550 000 characters it is rejected as too long.
- Unmeasured: the fallback model (`gemini-3.5-flash-lite`, used after a 429 or
  503) on long documents, and texts between ~414 000 and ~550 000 characters;
  past the 24 s budget they end in the existing timeout message.
- `localStorage` can be full or disabled; history then silently does nothing.

## Verification

- Vitest: history (add, cap at 5, drop invalid, clear, storage failure).
- Real worker: a 414 000-character text returns a valid result in one call
  (done, see *Measurement*).
- Browser: history appears after an analysis, reopens it without a request,
  survives a reload, and clears.

## Review rounds

### 2026-12-11 — architect, claude-opus-5-5, concerns (round 1, full-document)

- fixed 2026-12-11 — [Important] the fragment path dropped the brief's retry and the fallback; ruling: 2026-12-11; no fragment path any more (D1–D6 withdrawn, D10)
- fixed 2026-12-11 — [Important] the 24 s budget probably does not cover fragments plus a merge call; ruling: 2026-12-11; measured single calls (5.6–9.1 s up to 414 000 characters), D10
- fixed 2026-12-11 — [Important] chunking and its threshold were never argued against one large-context call; ruling: 2026-12-11; *Measurement* section added, developer chose the higher cap with a README note
- fixed 2026-12-11 — [Minor] two misaligned limits (fragment cap vs body cap); ruling: 2026-12-11; one limit remains (D10)
- fixed 2026-12-11 — [Minor] merge call contract undefined; ruling: 2026-12-11; no merge call
- fixed 2026-12-11 — [Minor] "exact duplicates" ambiguous for objects; ruling: 2026-12-11; no merge
- fixed 2026-12-11 — parts, constraints, risks and verification described the fragment path; ruling: 2026-12-11; rewritten for D10
- signal 2026-12-11 — continue only as a diff-scoped check of F1–F3; F-09 (D7–D9) ship as written

### 2026-12-11 — architect, claude-opus-5-5, LGTM (round 2, diff-scoped), debt discharged 2026-12-11

- fixed 2026-12-11 — [Minor] a Non-goals line still assumed merged lists; license: D4 withdrawn; line deleted
- fixed 2026-12-11 — [Minor] the spec said F-08 is "met" while declining its literal technique; license: *Measurement* and the developer's ruling of 2026-12-11; Goal and D1 tombstone reworded as "goal delivered, technique declined"
- fixed 2026-12-11 — [Minor] the fallback model and the 414k–550k band are unmeasured; license: D10's own scope; Risks accepted names both
- signal 2026-12-11 — stop: only Minor findings, LGTM ends the loop

The chain debt of this diff-scoped LGTM is discharged by the session standing in for the developer (provisional): the design is already shipped and round 2 found only wording.
