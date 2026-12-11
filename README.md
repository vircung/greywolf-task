# PDF Insight

A web app that reads a PDF, writes a short summary of it and turns its content
into structured JSON. The UI is in Polish; the code and docs are in English.

- **Demo:** https://vircung.github.io/greywolf-task/ (not deployed yet)
- **Screenshot:** _to be added after the first deploy_
- **API:** https://greywolf-worker.vircung.com (`POST /analyze`)
- **AI log:** [docs/AI_LOG.md](docs/AI_LOG.md)

> **Privacy:** the uploaded file's text is sent to an external AI API through
> the backend proxy. Do not upload confidential documents.

## Status

Tooling, CI, the result schema and the backend proxy (`worker/`) are in place.
The worker is deployed. The upload flow, PDF text extraction and the result
view are not implemented yet.

## Architecture

```
React SPA (GitHub Pages)  ->  API proxy (backend)  ->  LLM API
```

GitHub Pages serves static files only, so AI calls go through a backend that
holds the API key in its secrets. The key never reaches the frontend or the
Git history.

- **Frontend:** React 18, Vite, TypeScript (strict), pdf.js for text extraction,
  Zod for validating the AI response against the result schema.
- **Backend:** Cloudflare Worker (`worker/`) proxying to Google Gemini
  (`gemini-4-hydrogen`, thinking level `medium`: available on the free API tier,
  ~6 s on a short contract, and unlike `gemini-3.5-flash-lite` it added no facts
  to the summary). Each Gemini call times out after 13 s, so the one retry still
  fits the brief's 30 s budget. It
  holds the API key as a secret, allows only the origins in `ALLOWED_ORIGINS`,
  limits requests per IP (10/min) and body size, treats the PDF text as data
  rather than instructions, validates the model's JSON with the shared Zod
  schema and retries once on an invalid response.
- **Result schema:** defined in the task brief (`docs/brief/Brief_Vibe_Coder_PDF_Insight.pdf`, section
  04). Fields may be added, never removed.

### Decisions

- `base` in `vite.config.ts` comes from `VITE_BASE`, which CI sets to
  `/<repo>/`. Locally it is `/`.
- The app has a single view, so no router is used.
- Tool versions (Node, TypeScript, gh) are pinned in `mise.toml`.
- The PDF is parsed in the browser; only its text goes to the backend.
- `fileName` and `pages` are set by the app, never by the model.

## Local setup

Requires [mise](https://mise.jdx.dev/).

```sh
mise install        # Node and TypeScript from mise.toml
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

| Variable       | Description                                   |
| -------------- | --------------------------------------------- |
| `VITE_API_URL` | URL of the backend proxy (see `.env.example`) |
| `VITE_BASE`    | base path for the build; set by CI on Pages   |

Never commit `.env`. Only `.env.example` is tracked.

Worker settings live in `worker/wrangler.toml` (`ALLOWED_ORIGINS`,
`GEMINI_MODEL`). For local runs copy `worker/.dev.vars.example` to
`worker/.dev.vars` and set `GEMINI_API_KEY`.

## Deployment

`.github/workflows/deploy.yml` runs lint, tests and build, then deploys `dist/`
to GitHub Pages. In the repository settings, set Pages source to
**GitHub Actions** and add the repository variable `VITE_API_URL`.

The worker is deployed by hand:

```sh
npx wrangler secret put GEMINI_API_KEY --config worker/wrangler.toml
npm run worker:deploy
```

## Known limitations

- Scanned PDFs without a text layer are not supported (no OCR).
- Upload flow and result view are not implemented yet.
- The rate limit is per Cloudflare location, so it is approximate.
