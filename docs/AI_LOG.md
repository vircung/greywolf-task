# AI log

## Tools

- Claude Code (CLI): Claude Sonnet 5.5, later Claude Opus 5.5
- Wrangler (Cloudflare CLI), driven by Claude Code for deploys and tests

## Key prompts

### Backend: Cloudflare Worker + Gemini

1. "How do I choose a backend?" Claude compared the options from the brief and
   recommended Cloudflare Workers (secrets, CORS, rate limiting binding, no cold
   start, free tier); I picked Workers with Gemini.
2. "Set up `worker/`." Claude wrote a proxy with `POST /analyze`: origin
   allow-list, per-IP rate limit, body size limit, the PDF text wrapped as data
   (prompt injection), validation with the shared Zod schema and one retry.
3. "Minimal permissions for `wrangler login`." Claude listed the scopes and
   reduced them to `account:read user:read workers_scripts:write`.
4. "Deploy on `workers.dev` and set the rest." Claude deployed the worker,
   tested it with a made-up contract containing an injected instruction, set
   the `VITE_API_URL` repository variable and updated the README.
5. "Can we set the thinking level?" Claude added an optional
   `GEMINI_THINKING_LEVEL` and compared models and levels on the same input.

## Where the AI got it wrong

- **Outdated model name.** Claude picked `gemini-2.5-flash` from memory; the
  API returned 404. Fixed by testing current models on the real key.
- **Blind error handling.** The worker swallowed every Gemini failure into one
  `invalid_ai_response`, so the 404 could not be diagnosed without logs. Fixed:
  the error response now carries a `reason` (e.g. `gemini_http_404`,
  `gemini_timeout`, `schema_mismatch`), which contains no secrets.
- **No timeout.** With Gemini overloaded (503) a request with its retry took
  52 s, over the brief's 30 s limit. Fixed: 13 s timeout per Gemini call.
- **Model choice from speed alone.** Claude first chose `gemini-3.5-flash-lite`
  as the fastest; its summary added a fact not in the text ("first payment
  date"). I pointed to `gemini-4-hydrogen` and its thinking levels; it was
  correct on the same input and is on the free API tier. Now
  `gemini-4-hydrogen` with thinking level `medium`.
- **Overly broad login.** Default `wrangler login` asks for nearly every scope
  (KV, D1, Pages, AI…). Caught before approving; logged in with three scopes.
