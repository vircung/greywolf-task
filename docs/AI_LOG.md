# AI log

## Tools

- Claude Code (CLI): Claude Sonnet 5.5, later Claude Opus 5.5 as the main
  session; subagents on Opus, Sonnet and Haiku for reviews, audits and
  implementation of single plan tasks.
- Plugins in Claude Code: superpowers (planning, subagent-driven
  implementation), working-process (design spec, architect and plan reviews),
  Playwright (browser tests and screenshots).
- Wrangler (Cloudflare CLI) and gh (GitHub CLI), driven by Claude Code.

## Key prompts

1. "Read the brief, which backend should I choose?", then "Cloudflare Workers,
   Gemini — set up `worker/`". Claude compared the brief's options and wrote
   the proxy: origin allow-list, per-IP rate limit, body size limit, PDF text
   wrapped as data against prompt injection, Zod validation, one retry.
2. "Prepare frontend mockups and suggest a CSS framework." Claude built three
   HTML mockups (`docs/mockups/`) checked with Playwright screenshots; I picked
   layout B (data next to the JSON) and Pico CSS, with its defaults.
3. "You are the manager: implement the MUST scope following the working
   process; I won't take part." Claude wrote the design spec, had it reviewed
   by an architect agent (two rounds), wrote the plan, had it reviewed by a
   plan-adversary agent (two rounds), implemented it task by task with
   subagents and a reviewer per task, then tested end to end in a browser.
4. "Read the brief again — is everything it requires in your plan?" Claude
   found gaps: CORS still allowed localhost in production, the AI log limit of
   3–5 prompts, no `dangerouslySetInnerHTML` as a review criterion, a clear
   message for scanned PDFs, and the risk of shipping code I cannot explain.
5. "Can we set the thinking level?" Claude added `GEMINI_THINKING_LEVEL` and
   measured models and levels on the same input; I chose `gemini-4-hydrogen`
   at `medium`.

## Where the AI got it wrong

- **Outdated model name.** Claude picked `gemini-2.5-flash` from memory; the
  API returned 404. Fixed by testing current models on the real key.
- **Blind error handling.** The worker swallowed every Gemini failure into one
  `invalid_ai_response`, so the 404 could not be diagnosed. Fixed: the error
  carries a `reason` (no secrets).
- **Timeouts sized on a short test.** The first limit (13 s per Gemini call)
  came from a one-paragraph contract; the 12-page test PDF needs 11–16 s and
  timed out. Fixed: both attempts share one 24 s budget, and running out of it
  says so instead of "invalid AI response".
- **Quota not considered.** Repeated tests used up the free Gemini quota of
  the main model, and the app reported it as "invalid AI response". Fixed:
  Gemini's 429 is shown as "too many requests", and the retry uses a fallback
  model.
- **PDF text broken by the join.** Joining pdf.js text items with spaces split
  Polish letters ("wy łą cznie"); found by extracting the test PDF before
  coding. Fixed: items are joined without a separator, line breaks from
  `hasEOL`.
- **Layout broken by long JSON lines.** The JSON pane widened to 6000 px and
  squeezed the data column; found on a Playwright screenshot. Fixed with
  `minmax(0, 1fr)` columns and wrapped JSON.
- **Faint keyboard focus.** Pico's default focus ring was barely visible on
  the primary button; a stronger outline was added for keyboard users.
- **Error and layout choices made without a design review.** A UI review by a
  separate agent (frontend-design) found that "Spróbuj ponownie" was offered
  for errors that can never pass, the download button sat 11 000 px down on a
  phone, focus was lost after every step and a PDF dropped outside the zone
  replaced the app. Fixed in one pass of quick wins.
- **Every number counted as an amount.** The first prompt let the model list
  every amount in the PDF, 44 on the test contract, starting with the parties'
  share capital. The prompt now asks for the document's own money terms; the
  same contract gives 16, contract value first.
- **Fighting the framework.** On the Pico mockup Claude overrode Pico's font
  scale and radius to match the plain-CSS mockup; I decided to keep Pico's
  defaults.
- **Overly broad login.** Default `wrangler login` asks for nearly every scope;
  caught before approving, logged in with three.
