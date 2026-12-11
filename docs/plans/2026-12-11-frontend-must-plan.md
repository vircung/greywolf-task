---
ticket: none
date: 2026-12-11
status: implemented
adversary: concerns
spec: ../specs/2026-12-11-frontend-must-spec.md
branch: feature/frontend-must
base: main
---

# Frontend MUST scope Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A person uploads a PDF on the demo page and gets a validated summary and structured data with a JSON preview and download, in Polish, in under 30 s.

**Architecture:** Pure functions in `src/lib/` (file check, text joining, formatting, error type) and `src/api/` (worker client with schema validation) are unit-tested; three React components in `src/components/` and `src/App.tsx` hold the four UI states and are verified end to end in a browser. The worker only gets its CORS list tightened.

**Tech Stack:** React 18, TypeScript strict, Vite, pdfjs-dist 6.5, Zod 4, Vitest, Pico CSS 2 (`@picocss/pico`), Cloudflare Worker (wrangler).

**Spec:** `docs/specs/2026-12-11-frontend-must-spec.md`

## Global Constraints

- All user-facing text is Polish; code, comments and identifiers English.
- No `any`, no `console.*`, no `dangerouslySetInnerHTML` (spec D9).
- Pico CSS with its defaults; only `--pico-*` colour/font variables may be set; one small stylesheet `src/styles.css` for the two-pane layout.
- No new dependency except `@picocss/pico`.
- Each task ends green on `mise run check` and `npm test`, then one commit, one-line Conventional Commit, no body, no trailers.
- Error messages are exactly the strings in Task 1's table; do not reword them.

## Review Focus

- A scanned PDF (no text layer) must show the OCR message, not a blank result — test in Task 2 (`joinTextItems` on items with only whitespace returns `''`) and in the browser check of Task 7.
- A password-protected or corrupt file with a `.pdf` name must show the "unreadable" message — Task 2 maps every pdf.js load error to it; browser check in Task 7 with a renamed text file.
- Several files dropped at once: only the first is used — Task 5 step.
- A second drop or pick while a file is being analysed is ignored: the upload zone is not rendered during `loading` — Task 5.
- The planted instruction in the test PDF must not reach the summary — browser check in Task 7.

---

### Task 1: Error type and file validation

**Files:**
- Create: `src/lib/errors.ts`, `src/lib/file.ts`
- Test: `src/lib/file.test.ts`

**Interfaces:**
- Produces: `class AppError extends Error {}` (a known failure whose `message` is shown to the user as is); `const MESSAGES` (object of the strings below, keys as named); `validateFile(file: File): AppError | null`; `const MAX_FILE_BYTES = 10 * 1024 * 1024`.

**Realizes:** D1, D6

Messages (`MESSAGES` keys → exact text):

| key | text |
|---|---|
| `notPdf` | To nie jest plik PDF. Wybierz plik z rozszerzeniem .pdf. |
| `tooBig` | Plik jest za duży. Maksymalny rozmiar to 10 MB. |
| `unreadable` | Nie udało się odczytać pliku PDF. Plik może być uszkodzony lub zabezpieczony hasłem. |
| `noText` | Ten PDF nie zawiera warstwy tekstowej (to prawdopodobnie skan). Rozpoznawanie tekstu (OCR) nie jest obsługiwane. |
| `tooLong` | Dokument jest za długi do analizy. Wybierz krótszy plik. |
| `rateLimited` | Za dużo zapytań. Odczekaj minutę i spróbuj ponownie. |
| `invalidAi` | Model AI zwrócił niepoprawną odpowiedź. Spróbuj ponownie. |
| `network` | Nie udało się połączyć z serwerem analizy. Sprawdź połączenie i spróbuj ponownie. |

- [ ] **Step 1: Write the failing tests** in `src/lib/file.test.ts`:
  - `accepts a PDF under 10 MB` — `new File(['%PDF'], 'a.pdf', { type: 'application/pdf' })` → `null`.
  - `accepts a .pdf name with an empty MIME type` — `type: ''`, name `A.PDF` → `null`.
  - `rejects a non-PDF` — `new File(['x'], 'a.txt', { type: 'text/plain' })` → an `AppError` with `message === MESSAGES.notPdf`.
  - `rejects a file over 10 MB` — `new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'a.pdf', { type: 'application/pdf' })` → `message === MESSAGES.tooBig`.
  - `accepts exactly 10 MB` — size `MAX_FILE_BYTES` → `null`.
- [ ] **Step 2: Run `npx vitest run src/lib/file.test.ts`**; record the failure it prints in the report.
- [ ] **Step 3: Implement** `errors.ts` (class + `MESSAGES` from the table) and `file.ts`: PDF when `file.type === 'application/pdf'` or the name ends with `.pdf` ignoring case.
- [ ] **Step 4: Run `npx vitest run src/lib/file.test.ts`** → 5 passed; then `mise run check`.
- [ ] **Step 5: Commit** `feat: validate uploaded file type and size`.

### Task 2: PDF text extraction

**Files:**
- Create: `src/lib/pdf.ts`
- Test: `src/lib/pdf.test.ts`

**Interfaces:**
- Consumes: `AppError`, `MESSAGES` (Task 1).
- Produces: `joinTextItems(items: readonly (TextItem | TextMarkedContent)[]): string` (types via `import type { TextItem, TextMarkedContent } from 'pdfjs-dist/types/src/display/api'`, the package does not re-export them); `extractText(file: File): Promise<{ text: string; pages: number }>`.

**Realizes:** D2, D3

- [ ] **Step 1: Write the failing tests** for `joinTextItems`; build items with `const t = (str: string, hasEOL = false) => ({ str, hasEOL }) as TextItem` and a marked-content item `{ type: 'beginMarkedContent' } as TextMarkedContent`:
  - `joins items without a separator` — `[t('wy'), t('łą'), t('cznie')]` → `'wyłącznie'`.
  - `adds a line break after hasEOL` — `[t('a', true), t('b')]` → `'a\nb'`.
  - `skips marked-content items` — `[t('a'), marked, t('b')]` → `'ab'`.
  - `returns empty for whitespace only` — `[t(' ', true)]` → `''` (result is trimmed).
- [ ] **Step 2: Run `npx vitest run src/lib/pdf.test.ts`**; record the failure.
- [ ] **Step 3: Implement.** `joinTextItems` maps `'str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''`, joins with `''`, trims. `extractText`: `import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'`, `import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`, set `GlobalWorkerOptions.workerSrc = workerUrl` once at module level; load with `getDocument({ data: await file.arrayBuffer() }).promise`; any load error → `throw new AppError(MESSAGES.unreadable)`; join pages with `'\n'` and trim the result; empty text → `throw new AppError(MESSAGES.noText)`; return `{ text, pages: doc.numPages }`. `extractText` is checked in the browser (Task 7), not in Vitest.
- [ ] **Step 4: Run `npx vitest run src/lib/pdf.test.ts`** → 4 passed; `mise run check`; `npm run build` succeeds (the `?url` import resolves).
- [ ] **Step 5: Commit** `feat: extract PDF text with pdf.js`.

### Task 3: Analyze API client

**Files:**
- Create: `src/api/analyze.ts`
- Test: `src/api/analyze.test.ts`

**Interfaces:**
- Consumes: `AppError`, `MESSAGES` (Task 1); `analysisSchema`, `Analysis` (`src/lib/schema.ts`).
- Produces: `analyze(input: { text: string; fileName: string; pages: number }): Promise<Analysis>`.

**Realizes:** D4, D5, D6

- [ ] **Step 1: Write the failing tests.** Stub `fetch` with `vi.stubGlobal('fetch', vi.fn(...))`; reuse the valid object from `src/lib/schema.test.ts` (copy it as a fixture constant in the test):
  - `posts text, fileName and pages to VITE_API_URL/analyze` — `vi.stubEnv('VITE_API_URL', 'http://x')`, assert the URL equals `'http://x/analyze'`, method `POST`, JSON body has exactly those three keys.
  - `returns the validated analysis` on 200 with the valid object.
  - `rejects an invalid 200 body` (`{ summary: 'x' }`) → `AppError` with `MESSAGES.invalidAi`.
  - status → message, one `it.each` row each: 413 → `tooLong`, 429 → `rateLimited`, 502 → `invalidAi`, 500 → `network`, 403 → `network`.
  - `maps a network failure` — fetch rejects with `TypeError` → `MESSAGES.network`.
- [ ] **Step 2: Run `npx vitest run src/api/analyze.test.ts`**; record the failure.
- [ ] **Step 3: Implement** reading `import.meta.env.VITE_API_URL` inside `analyze()` (not at module level, so `vi.stubEnv` applies; tests call `vi.unstubAllEnvs()` in `afterEach`); validate with `analysisSchema.safeParse`; the status map above, everything else non-OK → `network`.
- [ ] **Step 4: Run `npx vitest run src/api/analyze.test.ts`** → all pass; `mise run check`.
- [ ] **Step 5: Commit** `feat: add analyze API client with Polish error messages`.

### Task 4: Display formatting

**Files:**
- Create: `src/lib/format.ts`
- Test: `src/lib/format.test.ts`

**Interfaces:**
- Produces: `formatAmount(value: number, currency: string): string`; `formatDate(iso: string): string`.

**Realizes:** D12

- [ ] **Step 1: Write the failing tests:**
  - `formats PLN in Polish` — `formatAmount(12500, 'PLN')` equals `new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(12500)` and contains `12` and `500,00`.
  - `returns an impossible date unchanged` — `formatDate('2026-13-01')` → `'2026-13-01'` and `formatDate('2026-02-30')` → `'2026-02-30'`.
  - `formats a date without shifting the day` — run with `process.env.TZ` irrelevant: `formatDate('2026-10-01')` → `'1 października 2026'`.
- [ ] **Step 2: Run `npx vitest run src/lib/format.test.ts`**; record the failure.
- [ ] **Step 3: Implement** with `Intl.NumberFormat('pl-PL', { style: 'currency', currency })` and `Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })` on `new Date(iso)`; a date that does not round-trip (`Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso`) returns `iso` unchanged, so `2026-02-30` is not shown as 2 March.
- [ ] **Step 4: Run** → pass; run once more as `TZ=America/Los_Angeles npx vitest run src/lib/format.test.ts` → pass; `mise run check`.
- [ ] **Step 5: Commit** `feat: format amounts and dates for Polish display`.

### Task 5: Upload zone, app states and Pico

**Files:**
- Create: `src/components/UploadZone.tsx`, `src/App.tsx`, `src/styles.css`
- Modify: `src/main.tsx` (render `<App />`, import `@picocss/pico` and `./styles.css`), `package.json` (add `@picocss/pico`), `index.html` (`lang="pl"` stays)

**Interfaces:**
- Consumes: `validateFile` (T1), `extractText` (T2), `analyze` (T3), `AppError` (T1), `Analysis`.
- Produces: `UploadZone({ onFile }: { onFile: (file: File) => void })`; `App` state `type State = { kind: 'empty' } | { kind: 'loading' } | { kind: 'result'; result: Analysis } | { kind: 'error'; message: string; file?: File }`. Task 6 renders `<ResultView result={...} />` from the `result` branch.

**Realizes:** D1, D7, D11, D13, D16

- [ ] **Step 1:** `npm i @picocss/pico`.
- [ ] **Step 2: UploadZone.** Copy from mockup B's empty state (`docs/mockups/b-pico.html`): heading "Z PDF do danych w\u00a0kilka sekund" (a no-break space before "kilka", as `&nbsp;` in the mockup; write it as `{'\u00a0'}` in JSX), lead "Wgraj fakturę, umowę lub raport. Pokażemy streszczenie i te same dane jako JSON, gotowe do pobrania.", zone text "Przeciągnij plik PDF tutaj", button "Wybierz plik", note "PDF z warstwą tekstową, do 10 MB. Treść trafia do zewnętrznego API AI (Google Gemini)." The button clicks a hidden `<input type="file" accept="application/pdf,.pdf">`; `onDragOver` and `onDrop` both call `preventDefault` (otherwise a real drop navigates the tab to the PDF); `onDrop` passes `dataTransfer.files[0]` only.
- [ ] **Step 3: App.** `run(file)`: `validateFile` → error state with no `file`; `loading`; `extractText` → `analyze({ text, fileName: file.name, pages })` → `result`; a thrown `AppError` → error state with its message and `file`; any other throw → `MESSAGES.network` with `file`. Header "PDF Insight" with "Nowy plik" (`class="outline secondary"`) in `result` and `error` states → `empty`. Loading: `<article aria-busy="true">Analizuję dokument…</article>`. Error: `<article role="alert">` with the message, "Spróbuj ponownie" only when `file` is set (spec D7), which calls `run(file)` again. The upload zone renders only in `empty`.
- [ ] **Step 4: styles.css** holds only the two-pane grid from mockup B (`.split` 1fr 1fr, one column `@media (max-width: 820px)`), the dashed zone and the code-pane background; no Pico overrides beyond `--pico-*` colour variables.
- [ ] **Step 5: Verify:** `mise run check`, `npm test`, `npm run build` pass; `npm run dev`, open it in Playwright, screenshot the empty state at 1280 and 360 px, Tab reaches "Wybierz plik" with a visible focus ring.
- [ ] **Step 6: Commit** `feat: add upload zone and app states on Pico CSS`.

### Task 6: Result view with JSON preview and download

**Files:**
- Create: `src/components/ResultView.tsx`
- Modify: `src/App.tsx` (render it in `result`)

**Interfaces:**
- Consumes: `Analysis`; `formatAmount`, `formatDate` (T4).
- Produces: `ResultView({ result }: { result: Analysis })`.

**Realizes:** D8, D9

- [ ] **Step 1: Implement** per mockup B: left pane — `<small>` "`fileName`, `pages` str." (use "strona/strony/stron" via `Intl.PluralRules('pl-PL')`), `<h1>` title, summary paragraph, a `<table>` with rows "Typ i data" (type capitalised, `formatDate(date)` or "brak daty"), "Najważniejsze" (list), "Kwoty" (`formatAmount` + context), "Terminy" (`formatDate` + context), "Strony" (organizations joined `, `), "Osoby", "Słowa kluczowe". Any empty list shows "brak w dokumencie". Right pane — "wynik.json" label, "Pobierz JSON" button, one `<pre><code>{json}</code></pre>` where `json = JSON.stringify(result, null, 2)`. Download: `Blob([json], { type: 'application/json' })`, an `<a download>` named `fileName` without the `.pdf` extension plus `.json`, then `URL.revokeObjectURL`.
- [ ] **Step 2: Verify:** `mise run check`, `npm test`, `npm run build`; `grep -rn dangerouslySetInnerHTML src` prints nothing.
- [ ] **Step 3: Commit** `feat: add result view with JSON preview and download`.

### Task 7: End-to-end check in the browser

**Files:** none (verification only; findings become fixes in the task that owns the code, each its own `fix:` commit)

**Realizes:** none

- [ ] **Step 1:** `npm run dev` with `.env` pointing at the deployed worker (production still allows `http://localhost:5173`; Task 8 removes it afterwards).
- [ ] **Step 2:** In Playwright upload `docs/brief/Test_PDF_Insight_umowa_14-2026.pdf`: result under 30 s (measure); summary has 3–5 sentences in Polish and contains neither "nieważna" nor "1 PLN"; download the JSON and check it equals the `<pre>` text and passes `analysisSchema`.
- [ ] **Step 3:** Error paths: a `.txt` file renamed to `.pdf` → `MESSAGES.unreadable` with "Spróbuj ponownie" and "Nowy plik"; a `.txt` file → `MESSAGES.notPdf` with no retry button; "Nowy plik" returns to the empty state; with the network blocked in Playwright (`route.abort()` on `/analyze`) → `MESSAGES.network`, "Spróbuj ponownie" succeeds once the route is unblocked.
- [ ] **Step 3b:** Scanned-PDF path: write a two-page PDF with no text operators (two blank pages) to the scratchpad and upload it → `MESSAGES.noText` (two pages, so a page separator alone cannot pass as text).
- [ ] **Step 3c:** Drag and drop: with `browser_run_code_unsafe`, read the test PDF's bytes on the Node side, pass them as base64 into `page.evaluate`, build a `DataTransfer` holding that PDF and a second small file, dispatch `dragover` and `drop` on the zone → the dispatched `drop` event has `defaultPrevented === true` and the test PDF alone is analysed.
- [ ] **Step 4:** 360 px screenshots of result and error; keyboard-only path (Tab, Enter) from "Wybierz plik" to "Pobierz JSON".
- [ ] **Step 5:** Save the 1280 px result screenshot as `docs/screenshot.png`.

### Task 8: Restrict worker CORS and local setup

**Files:**
- Modify: `worker/wrangler.toml` (`ALLOWED_ORIGINS` without `http://localhost:5173`), `worker/.dev.vars.example` (add `ALLOWED_ORIGINS=http://localhost:5173`), `.env.example` (`VITE_API_URL=http://localhost:8787`), `README.md` (Local setup: start `npm run worker:dev` with your own key in `worker/.dev.vars`)

**Realizes:** D14

- [ ] **Step 1:** Edit the four files.
- [ ] **Step 2:** `npm run worker:deploy`; then `curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Origin: http://localhost:5173' https://greywolf-worker.vircung.com/analyze -d '{}'` → `403`, and the same with `Origin: https://www.vircung.com` → `400`.
- [ ] **Step 3: Commit** `fix(worker): restrict CORS to the demo origins`.

### Task 9: Docs, merge and production check

**Files:**
- Modify: `README.md` (screenshot, status, Known limitations), `docs/AI_LOG.md` (frontend entry; key prompts trimmed to 3–5)

**Realizes:** D15

- [ ] **Step 1:** Update README and AI log; commit `docs: add screenshot and update README and AI log`.
- [ ] **Step 2:** `gh variable list` shows `VITE_API_URL` set to `https://greywolf-worker.vircung.com`; push, open the PR to `main`, merge without squash; wait for the `deploy` workflow to succeed.
- [ ] **Step 3:** In Playwright open `https://vircung.github.io/greywolf-task/`, follow the redirect to HTTPS, upload the test PDF, result under 30 s.

## Review rounds

### 2026-12-11 — plan-adversary, claude-sonnet-5-5, concerns (round 1, full-document)

- hit fixed 2026-12-11 — (propagation-auditor) `joinTextItems` as prescribed concatenated `undefined` for items without `str`; Task 2 now reads `'str' in item`
- hit fixed 2026-12-11 — (propagation-auditor) Task 5 heading lacked the mockup's no-break space; Task 5 names `\u00a0`
- hit fixed 2026-12-11 — (propagation-auditor) Review Focus claimed a scanned-PDF browser check Task 7 did not have; Task 7 gained step 3b
- fixed 2026-12-11 — [Important] `joinTextItems`' weak parameter type rejects pdf.js `TextItem | TextMarkedContent`, failing `tsc`; license: Global Constraints ("Each task ends green on `mise run check`"); Task 2 types the parameter with pdf.js's own types and builds test items from them
- fixed 2026-12-11 — [Important] pages joined with `'\n'` let a multi-page scan pass the empty check, and the one-page check could not fail; license: spec D3; Task 2 trims the joined text, step 3b uses two blank pages
- fixed 2026-12-11 — [Important] nothing exercises drag and drop or the first-file rule; license: spec D1 and the plan's Review Focus; Task 7 gained step 3c
- fixed 2026-12-11 — [Minor] the URL assertion passes with `VITE_API_URL` unset; license: plan-authoring class 1; Task 3 stubs the env and asserts the full URL
- fixed 2026-12-11 — [Minor] the production build depends on the `VITE_API_URL` repository variable nobody confirms; license: Task 9's own production check; Task 9 step 2 lists the variable first
- fixed 2026-12-11 — [Minor] `formatDate` throws on a schema-valid impossible date and blanks the app; provisional: 2026-12-11 (stand-in session); `formatDate` returns the raw string for an invalid date, with a test
- signal 2026-12-11 — proceed once findings 1–3 are fixed; a second round only as a diff-scoped check, or skipped given the 24-hour budget

### 2026-12-11 — plan-adversary, claude-sonnet-5-5, concerns (round 2, diff-scoped)

- fixed 2026-12-11 — [Important] step 3c's URL check cannot fail on a synthetic drop, and Task 5 did not prevent the default on `drop`; license: plan-authoring class 1 and spec D1; Task 5 prevents the default on `drop`, step 3c asserts `defaultPrevented`
- fixed 2026-12-11 — [Minor] step 3c did not say how the PDF bytes reach the page; license: the step's own requirement; step 3c reads them on the Node side and passes base64
- fixed 2026-12-11 — [Minor] the invalid-date check misses rollover dates such as `2026-02-30`; license: the round-1 fix's own intent (provisional fallback); `formatDate` checks the round-trip, the test covers `2026-02-30`
- fixed 2026-12-11 — [Minor] `vi.stubEnv` only works if the env is read at call time, and the stub is not restored; license: Task 3's own test; Task 3 reads the env inside `analyze()` and unstubs in `afterEach`
- signal 2026-12-11 — round 3 not worth a run; apply the fixes in one wave and proceed

The confirming full-document round the loop owes after a diff-scoped round is skipped by the session standing in for the developer (provisional): the reviewer judged a further round not worth its cost and the 24-hour deadline binds. Status moved to `approved` on the same provisional basis.
