# PDF Insight

A web app that reads a PDF, writes a short summary of it and turns its content
into structured JSON. The UI is in Polish; the code and docs are in English.

- **Demo:** https://vircung.github.io/greywolf-task/ (redirects to
  https://www.vircung.com/greywolf-task/, the account's custom domain)
- **API:** https://greywolf-worker.vircung.com (`POST /analyze`)
- **AI log:** [docs/AI_LOG.md](docs/AI_LOG.md)

![PDF Insight: summary and data on the left, the JSON on the right](docs/screenshot.png)

> **Privacy:** the uploaded file's text is sent to an external AI API (Google
> Gemini) through the backend proxy. Do not upload confidential documents.

## How it works

1. Drop a PDF on the page or pick it (PDF only, up to 10 MB).
2. The browser extracts its text with pdf.js; the file itself never leaves
   the browser.
3. The text goes to the worker, which asks Gemini for the summary and the data
   and validates the answer against the result schema.
4. The page shows the summary, the data table and the JSON, and offers
   "Pobierz JSON".

## Architecture

```
React SPA (GitHub Pages)  ->  Cloudflare Worker (API proxy)  ->  Gemini API
```

GitHub Pages serves static files only, so AI calls go through a backend that
holds the API key in its secrets. The key never reaches the frontend or the
Git history.

- **Frontend** (`src/`): React 18, Vite, TypeScript (strict), Pico CSS.
  - `lib/` — file check, pdf.js text extraction, formatting, the result schema
    (Zod) and the error messages.
  - `api/` — the worker client: sends the text, validates the response with
    the same schema before anything is shown.
  - `components/` — the upload zone and the result view; `App.tsx` holds the
    four states (empty, loading, result, error).
- **Backend** (`worker/`): a Cloudflare Worker. It allows only the demo
  origins (CORS), limits requests per IP (10/min) and the body size, sends the
  PDF text wrapped as data with a system prompt that forbids following
  instructions inside it, validates the model's JSON with the shared schema
  and retries once on an invalid answer.
- **Result schema:** brief section 04 (`src/lib/schema.ts`). Fields may be
  added, never removed. `fileName` and `pages` come from the browser, never
  from the model.

### Decisions

- **Model:** `gemini-4-hydrogen` with thinking level `medium` — on the free API
  tier, and on a short contract it added no facts to the summary, unlike
  `gemini-3.5-flash-lite`. When its free-tier quota is spent (HTTP 429) or it
  is overloaded (HTTP 503, about one call in three in testing), the retry goes to `gemini-3.5-flash-lite`: a lower-quality answer, still
  validated against the schema, is better for the demo than no answer.
- **30 s budget:** both Gemini attempts share one 24 s budget, leaving room for
  text extraction and the network. A 12-page contract takes about 11–16 s end
  to end; past the budget the app says the analysis took too long.
- **Errors:** every failure maps to one Polish message; failures that can pass
  on retry (quota, timeout, server or network) offer "Spróbuj ponownie", and
  "Wybierz inny plik" always returns to the start.
- **Accessibility:** focus moves to the result title or the error's first
  action after each step, loading is announced (`role="status"`), errors
  interrupt (`role="alert"`), and a file dropped anywhere on the page is caught
  instead of replacing the app.
- **Layout:** mockup B from `docs/mockups/` (data next to the JSON) on Pico CSS
  defaults, one column from 820 px down. "Pobierz JSON" sits above the result,
  so it is in view on phones too. Small overrides: a stronger keyboard focus
  outline, tabular numbers and muted labels in the data table.
- **No router:** the app has a single view, so neither `HashRouter` nor
  `404.html` is needed. `base` comes from `VITE_BASE`, which CI sets to
  `/<repo>/`; the pdf.js worker URL is imported through Vite, so it follows the
  base path.
- **Process:** design spec, plan and review records are in `docs/specs/` and
  `docs/plans/`.

## Local setup

Requires [mise](https://mise.jdx.dev/).

```sh
mise install        # Node, TypeScript and gh from mise.toml
mise run install    # npm ci
cp .env.example .env                              # points the app at the local worker
cp worker/.dev.vars.example worker/.dev.vars      # put your own GEMINI_API_KEY here
npm run worker:dev  # local worker on port 8787 (separate terminal)
mise run dev        # Vite dev server on port 5173
```

The deployed worker accepts only the demo origins, so local development runs
against the local worker with your own Gemini key.

| Task                 | What it does                              |
| -------------------- | ----------------------------------------- |
| `mise run install`   | install dependencies (`npm ci`)           |
| `mise run dev`       | start the dev server                      |
| `mise run check`     | pre-commit: ESLint, Prettier check, `tsc` |
| `npm test`           | unit tests (Vitest)                       |
| `npm run build`      | type-check and build to `dist/`           |
| `npm run worker:dev` | run the worker locally (port 8787)        |

### Environment variables

| Variable          | Where                                      | Description                            |
| ----------------- | ------------------------------------------ | -------------------------------------- |
| `VITE_API_URL`    | `.env`, repo variable                      | URL of the worker (see `.env.example`) |
| `VITE_BASE`       | set by CI                                  | base path of the Pages build           |
| `GEMINI_API_KEY`  | `worker/.dev.vars`, worker secret          | Gemini key, never in the frontend      |
| `ALLOWED_ORIGINS` | `worker/wrangler.toml`, `worker/.dev.vars` | origins allowed by CORS                |

`GEMINI_MODEL`, `GEMINI_THINKING_LEVEL` and `GEMINI_FALLBACK_MODEL` live in
`worker/wrangler.toml`. Never commit `.env` or `worker/.dev.vars`; only the
`.example` files are tracked.

## Deployment

`.github/workflows/deploy.yml` runs lint, tests and build on every push to
`main`, then deploys `dist/` to GitHub Pages. The repository needs Pages source
set to **GitHub Actions** and the variable `VITE_API_URL`.

The worker is deployed by hand:

```sh
npx wrangler secret put GEMINI_API_KEY --config worker/wrangler.toml
npm run worker:deploy
```

## Known limitations

- Scanned PDFs without a text layer are not supported (no OCR); the app says
  so instead of sending empty text.
- Long documents are sent whole in one model call, up to 600 000 characters
  of request body (about 300 pages). The brief suggests splitting and merging
  (F-08); measured on the deployed worker, one call took 5.6 s for 62 000
  characters, 6.2 s for 145 000 and 9.1 s for 414 000, so splitting would only
  multiply the free-tier quota without better results. Longer documents get
  the "too long" message.
- History of the last 5 analyses is kept only in this browser
  (`localStorage`) and is lost when site data is cleared.
- The free Gemini tier has a small quota. When both models are out of quota
  the app shows "Za dużo zapytań" and the user has to wait — up to a day if
  the daily quota is spent.
- pdf.js can return text in a different order than it appears on complex
  layouts.
- The per-IP rate limit is per Cloudflare location, so it is approximate; CORS
  stops other websites, not scripts that forge the `Origin` header.
- No history of past analyses.
