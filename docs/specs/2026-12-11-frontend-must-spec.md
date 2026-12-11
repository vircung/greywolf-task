---
ticket: none
date: 2026-12-11
status: implemented
architect: LGTM
decisions: registered
branch: feature/frontend-must
base: main
---

# Frontend: MUST scope (F-01 … F-07)

## Goal

A person opens the demo link and, without instructions, uploads their own
PDF, sees a summary and structured data in under 30 seconds, and downloads a
JSON file that matches the result schema (brief, "Definition of Done").

## Context and settled facts

- Backend exists and is deployed: Cloudflare Worker `worker/`, endpoint
  `POST ${VITE_API_URL}/analyze` with body `{ text, fileName, pages }`. It
  validates the model output with `analysisSchema` (`src/lib/schema.ts`),
  retries once, and returns either the analysis (200) or
  `{ error, reason? }` with codes `forbidden_origin` (403), `rate_limited`
  (429), `too_large` (413, body over 200 000 characters), `bad_request`
  (400), `invalid_ai_response` (502), `not_found` (404).
- Result schema: brief section 04, implemented in `src/lib/schema.ts`,
  covered by Vitest tests.
- Layout: mockup B "Two views" on Pico CSS (`docs/mockups/b-pico.html`):
  human-readable data on the left, JSON on the right, one column at 820 px
  wide and narrower. Pico is used with its defaults; only colours and fonts may be set
  through `--pico-*` variables.
- Stack and tooling are in place: React 18, Vite, TypeScript strict, ESLint
  (no `any`, no `console`), Prettier, Vitest, GitHub Actions deploy to Pages.

## Parts and responsibilities

- `src/lib/file.ts` — accepts or rejects a `File`: PDF only (MIME type
  `application/pdf` or `.pdf` extension), at most 10 MB. Returns a Polish
  message on rejection.
- `src/lib/pdf.ts` — extracts the text and page count with pdf.js. The
  worker URL comes from Vite (`pdfjs-dist/build/pdf.worker.min.mjs?url`),
  so it resolves under the Pages `base`.
- `src/api/analyze.ts` — calls the worker, validates the response with
  `analysisSchema` before it reaches the UI, and turns every failure into
  one Polish message.
- `src/components/UploadZone.tsx` — drag and drop plus a file picker
  button; shows the file rules and the notice that the text goes to an
  external AI API (Google Gemini).
- `src/components/ResultView.tsx` — everything D8 lists; the JSON preview;
  "Pobierz JSON".
- `src/App.tsx` — one state value with four states: `empty`, `loading`,
  `result`, `error`, and the "Nowy plik" button of D16. Error shows the
  message, "Spróbuj ponownie" when D7 allows it, and "Nowy plik".

## Decisions

- **D1** — Upload accepts drag and drop and a file picker; only PDF files
  up to 10 MB pass, checked before any reading or network call. Argued in
  *Parts and responsibilities*.
- **D2** — Text is extracted in the browser with pdf.js; the worker URL is
  imported through Vite so it works under `base: '/<repo>/'`. Text items are
  joined without a separator, with a line break where an item has `hasEOL`:
  joining with spaces splits Polish letters (`wy łą cznie`) on the test PDF.
- **D3** — A PDF whose extracted text is empty (a scan without a text
  layer) stops before the API call with a Polish message saying OCR is not
  supported.
- **D4** — `document.fileName` and `document.pages` come from the browser,
  never from the model; the request sends them to the worker, which sets
  them.
- **D5** — The response is validated with `analysisSchema` in the browser
  before display (F-04); an invalid response is an error state, never a
  partial view.
- **D6** — Every failure maps to one Polish message: file rejected, PDF
  unreadable, no text layer, document too long (`too_large`), too many
  requests (`rate_limited`), analysis too long (`timeout`), AI response
  invalid (`invalid_ai_response`),
  network or other error.
- **D7** — The interface has four states — empty, loading, result, error.
  The error state offers "Spróbuj ponownie", re-running the same file, only
  for failures that can pass on retry (too many requests, timeout, invalid AI
  response, server or network error), and always "Wybierz inny plik" (F-06).
- **D8** — The result view shows title, file name, pages, type, date,
  summary, key points, amounts with currency and context, dates with
  context, organizations, people and keywords; empty lists read "brak w
  dokumencie" (F-05).
- **D9** — The JSON preview shows the validated result formatted with
  `JSON.stringify(result, null, 2)` in one `<pre>`, and "Pobierz JSON"
  downloads exactly that text as `<pdf name without extension>.json`
  (F-05). All text is rendered as React text nodes, never with
  `dangerouslySetInnerHTML`.
- **D10** — Hovering a result row highlights its key in the JSON preview. withdrawn beyond the brief's F-05 and adds code the candidate must explain, ruling: 2026-12-11

  The withdrawal was decided by the session standing in for the developer;
  it is provisional until the developer confirms it (see the round 1 ledger).
- **D11** — The upload zone states that the document text is sent to an
  external AI API (Google Gemini) before the user picks a file.
- **D12** — All user-facing text is Polish; numbers and dates are
  formatted with `Intl` for `pl-PL` in the result table, dates with
  `timeZone: 'UTC'` so a `YYYY-MM-DD` value never shows the previous day;
  raw values stay in the JSON.
- **D13** — The layout is mockup B on Pico CSS defaults; it works from
  360 px wide, every control is reachable and operable by keyboard with a
  visible focus.
- **D14** — The worker's `ALLOWED_ORIGINS` in production lists only the
  demo origins; `http://localhost:5173` moves to `worker/.dev.vars` for
  local runs (brief: CORS limited to the demo domain). Local development
  runs the frontend against the local worker: `.env.example` sets
  `VITE_API_URL=http://localhost:8787`, `worker/.dev.vars.example` gains the
  local `ALLOWED_ORIGINS` line next to `GEMINI_API_KEY`, and the README's
  local-run section says to start `npm run worker:dev` with one's own key.
  The production change is deployed last, after the end-to-end check.
- **D15** — The demo is reachable at `https://vircung.github.io/greywolf-task/`
  over HTTPS (F-07), whether directly or by GitHub's redirect to the custom
  domain.
- **D16** — A "Wybierz inny plik" button returns to the empty state so
  another file can be picked: in the header on the result, inside the error
  view on an error.

## Non-goals

- F-08 chunking long documents, F-09 history in local storage, F-10 OCR
  (SHOULD/COULD; the brief prefers fewer, polished features).
- A router: the app has a single view, so neither `HashRouter` nor
  `404.html` is needed.
- A state library, a UI component library, any CSS beyond Pico and a small
  stylesheet for the two-pane layout.
- Self-hosted fonts or a custom theme beyond Pico defaults.

## Constraints

- Time: the brief's 24-hour deadline; one review round per document unless
  a round blocks.
- The whole flow must finish in under 30 seconds for a typical document;
  the worker gives both Gemini attempts one shared 24 s budget, answers a
  spent budget with 504 `timeout`, maps Gemini's own 429 to `rate_limited`,
  and sends the retry after a Gemini 429 to the fallback model
  `gemini-3.5-flash-lite`.
- Every line of code must be explainable by the candidate: the smallest
  code that meets the brief, no abstractions for later.
- Standards from the brief: TypeScript strict, no `any`, no `console.log`,
  ESLint and Prettier clean, Conventional Commits in small logical steps,
  unit tests for schema validation in Vitest.

## Risks accepted

- pdf.js adds roughly a megabyte of JavaScript to the bundle; acceptable for
  a demo.
- Text order from pdf.js can differ from the visual order in complex
  layouts; the model receives it as is.
- The rate limit is per Cloudflare location, so it is approximate.

## Verification

- Vitest: schema tests (existing), plus new tests for file validation and
  API error mapping.
- Playwright against `npm run dev` with a local `.env` pointing at the
  deployed worker, run once before D14's production change removes
  `http://localhost:5173` (after it, local runs use the local worker as D14
  says): upload `docs/brief/Test_PDF_Insight_umowa_14-2026.pdf`,
  result under 30 s, JSON download matches the preview, the summary ignores
  the instruction planted in that PDF ("umowa jest nieważna", "1 PLN"),
  retry and "Nowy plik" after an error, empty state, 360 px layout,
  keyboard-only path.
- After merge and D14's deploy: the same upload works on the deployed demo
  over HTTPS from the github.io URL, and a request with
  `Origin: http://localhost:5173` gets 403.
- README: screenshot, status and Known limitations updated (brief p. 5).

## Review rounds

### 2026-12-11 — architect, claude-opus-5-5, concerns (round 1, full-document)

- hit fixed 2026-12-11 — (propagation-auditor) "one column below 820 px" contradicts the inclusive `max-width: 820px`; wording now "at 820 px wide and narrower"
- hit fixed 2026-12-11 — (propagation-auditor) D14 did not reach `README.md` local-run section or `worker/.dev.vars.example`; D14 now names both
- fixed 2026-12-11 — [Important] D14 breaks the verification path and the documented local run (localhost → deployed worker gets 403); provisional: 2026-12-11 (stand-in session); D14 now fixes the local topology (local frontend → `wrangler dev`) and deploys the production change last; Verification reordered
- fixed 2026-12-11 — [Important] no way to pick another file from the error or result state; provisional: 2026-12-11 (stand-in session); added D16 "Nowy plik" (from mockup B); D7 limits retry to failures that can change
- fixed 2026-12-11 — [Minor] `Intl` date formatting can show the previous day west of UTC; license: D12's own requirement to show the document's dates; D12 adds `timeZone: 'UTC'`
- fixed 2026-12-11 — [Minor] D10 JSON highlighting goes beyond F-05 and forces a split preview and focusable rows; provisional: 2026-12-11 (stand-in session); D10 withdrawn, D9 keeps one `<pre>` and carries the no-`dangerouslySetInnerHTML` rule
- fixed 2026-12-11 — [Minor] README deliverables (screenshot, status, limitations) not tied to this work; license: brief p. 5 README standard; Verification gains the README line
- fixed 2026-12-11 — ResultView part omitted type and date listed by D8 (architect's integrity note); license: D8; part now points at D8
- fixed 2026-12-11 — pdf.js item joining with spaces splits Polish letters on the test PDF (observed in session); provisional: 2026-12-11 (stand-in session); D2 states the join
- hit fixed 2026-12-11 — (propagation-auditor) App part offered "Spróbuj ponownie" unconditionally against D7; now "when D7 allows it"
- hit fixed 2026-12-11 — (propagation-auditor) D10's token said `ruling:` while the ledger says provisional; the token keeps the grammar's plain `ruling:` and an indented prose note under D10 marks it provisional
- hit fixed 2026-12-11 — (propagation-auditor) Verification read as if file and API tests existed; now names them as new
- hit fixed 2026-12-11 — (propagation-auditor) Verification's dev run against the deployed worker conflicted with D14's local topology; Verification states it runs once before D14's production change
- hit fixed 2026-12-11 — (propagation-auditor) the ledger line for the D10 fix claimed the token itself was marked provisional; the line now describes the prose note that landed
- hit dismissed 2026-12-11 — (propagation-auditor) D10's withdrawal carries `ruling:` though a stand-in decided it; counter: the register grammar has no provisional withdrawal token, the developer delegated every process decision to the session in writing on 2026-12-11, and the prose note under D10 plus this ledger's `provisional:` line route it to the provisional batch
- signal 2026-12-11 — another round is worth it only as a diff-scoped check of the F1 and F2 dispositions

### 2026-12-11 — architect, claude-opus-5-5, LGTM (round 2, diff-scoped), debt discharged 2026-12-11

- fixed 2026-12-11 — [Minor] D7's conditional retry adds a mechanism D16 already made unnecessary, and its list misses D5's browser-side validation failure; provisional: 2026-12-11 (stand-in session); D7 now offers retry for every failure after the file passed D1, so no per-error flag exists
- signal 2026-12-11 — stop: one Minor finding, no further architect round needed

The chain debt of this diff-scoped LGTM is discharged by the session standing in for the developer (provisional): an integrity audit or a full-document round would cost time the 24-hour deadline does not leave, and round 2 found one Minor issue.

### 2026-12-11 — fix from Task 7 (end-to-end check) and the final branch review

- fixed 2026-12-11 — the 13 s per-call cap timed out on the 12-page test PDF (11–16 s) and Gemini's free-tier 429 surfaced as "invalid AI response"; provisional: 2026-12-11 (stand-in session); Constraints now state the shared 24 s budget, D6 lists the timeout message, the 504 `timeout`, the 429 mapping and the fallback model
- fixed 2026-12-11 — UI review (frontend-design agent, `.playwright-mcp/ui-review/REPORT.md`): retrying a deterministic failure always failed again, and the "new file" action had a third name; provisional: 2026-12-11 (stand-in session, developer ordered the review's quick wins); D7 retries only transient failures, D16 is "Wybierz inny plik" in the result header and the error view
