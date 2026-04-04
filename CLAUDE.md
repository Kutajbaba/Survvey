# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Vite (:5173) + API (:3002) — use this for AI survey generation
npm run dev:web   # Vite only; run `node server.mjs` separately if you need /api
npm run build     # tsc + vite build → dist/
npm run preview   # Preview the production build locally
npm run lint      # ESLint over src/ (ts,tsx)
node server.mjs   # API only (included in `npm run dev`)
```

The Vite dev server proxies `/api/*` to `http://localhost:3002`. `PORT` defaults to 3002.

## Deployment

Deployed on Vercel. `vercel.json` rewrites all non-`/api/*` paths to `/index.html` for SPA routing. The `api/` directory is Vercel serverless functions — `api/anthropic.ts` is the only one.

## Environment

Copy `.env.example` → `.env` and add `ANTHROPIC_API_KEY`. The `server.mjs` loads `.env` manually at startup.

## Architecture

**No backend.** All survey and response data lives in `localStorage` via `src/storage.ts`. The only server-side code is a thin Vercel serverless function (`api/anthropic.ts`) that proxies to the Anthropic Messages API — mirrored locally by `server.mjs`.

**Data flow:**
- `src/types.ts` defines all shared interfaces (`Survey`, `Question`, `Answer`, `SurveyResponse`)
- `src/storage.ts` owns all localStorage reads/writes; keys are prefixed `survvey:`
- Surveys are indexed under `survvey:survey-index` (array of IDs); participants look up surveys by `shareId` (8-char UUID slice), not the internal `id`
- Responses are saved incrementally on every answer change in chat mode (via `useEffect`)

**Routing** (`src/App.tsx` → React Router v6):
- `/` — researcher dashboard
- `/create`, `/create/:surveyId` — builder (same component, loads existing survey when `:surveyId` is present)
- `/survey/:shareId` — mode selector landing
- `/survey/:shareId/form` — all-questions-at-once form
- `/survey/:shareId/chat` — one-question-at-a-time conversational mode

**AI generation** (`src/pages/Create.tsx`): POSTs `{ prompt }` to `/api/anthropic`, which calls `claude-sonnet-4-20250514` and returns a plain JSON `AISurvey` object. `scaffoldFromAI()` hydrates it with `crypto.randomUUID()` IDs into the full `Survey` shape. The survey is loaded into editable state — nothing is saved until the user clicks Save/Share. `lastSaveRef` is shared between save debounce (500 ms) and AI rate-limit (2 000 ms).

**Design system** is entirely in `src/index.css` via CSS custom properties (`--accent`, `--font-serif`, `--font-mono`, etc.). Use these tokens rather than hardcoded values. Animation utilities (`.anim-fade-up`, `.stagger`) are defined there.

## Key constraints

- Max 50 questions/survey, 500 chars/question (enforced client-side)
- Client-side rate limit on AI generation: 1 req/2s; save debounce: 500ms (both tracked via shared `lastSaveRef`)
- All question types: `multiple_choice`, `short_text`, `long_text`, `rating`, `yes_no`
