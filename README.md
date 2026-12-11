# PDF Insight

A web app that reads a PDF, writes a short summary of it and turns its content
into structured JSON. The UI is in Polish; the code and docs are in English.

- **Demo:** https://vircung.github.io/greywolf-task/ (not deployed yet)
- **Screenshot:** _to be added after the first deploy_
- **AI log:** [docs/AI_LOG.md](docs/AI_LOG.md)

> **Privacy:** the uploaded file's text is sent to an external AI API through
> the backend proxy. Do not upload confidential documents.

## Status

Project scaffolding only: tooling, CI and the build pipeline work. The upload
flow, PDF text extraction, AI analysis and the backend are not implemented yet.

## Architecture

```
React SPA (GitHub Pages)  ->  API proxy (backend)  ->  LLM API
```

GitHub Pages serves static files only, so AI calls go through a backend that
holds the API key in its secrets. The key never reaches the frontend or the
Git history.

- **Frontend:** React 18, Vite, TypeScript (strict), pdf.js for text extraction,
  Zod for validating the AI response against the result schema.
- **Backend:** _not chosen yet._
- **Result schema:** defined in the task brief (`docs/brief/Brief_Vibe_Coder_PDF_Insight.pdf`, section
  04). Fields may be added, never removed.

### Decisions

- `base` in `vite.config.ts` comes from `VITE_BASE`, which CI sets to
  `/<repo>/`. Locally it is `/`.
- The app has a single view, so no router is used.
- Tool versions (Node, TypeScript) are pinned in `mise.toml`.

## Local setup

Requires [mise](https://mise.jdx.dev/).

```sh
mise install        # Node and TypeScript from mise.toml
mise run install    # npm ci
cp .env.example .env
mise run dev        # Vite dev server
```

| Task               | What it does                              |
| ------------------ | ----------------------------------------- |
| `mise run install` | install dependencies (`npm ci`)           |
| `mise run dev`     | start the dev server                      |
| `mise run check`   | pre-commit: ESLint, Prettier check, `tsc` |
| `npm test`         | unit tests (Vitest)                       |
| `npm run build`    | type-check and build to `dist/`           |

### Environment variables

| Variable       | Description                                   |
| -------------- | --------------------------------------------- |
| `VITE_API_URL` | URL of the backend proxy (see `.env.example`) |
| `VITE_BASE`    | base path for the build; set by CI on Pages   |

Never commit `.env`. Only `.env.example` is tracked.

## Deployment

`.github/workflows/deploy.yml` runs lint, tests and build, then deploys `dist/`
to GitHub Pages. In the repository settings, set Pages source to
**GitHub Actions** and add the repository variable `VITE_API_URL`.

## Known limitations

- Scanned PDFs without a text layer are not supported (no OCR).
- Backend, upload flow and analysis are not implemented yet.
