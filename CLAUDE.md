# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Vite dev server on :5173
npm run build     # tsc + vite build → dist/
node server.mjs   # Local API proxy on :3002 (run alongside dev)
```

The Vite dev server proxies `/api/*` to `http://localhost:3002`. Both processes must be running for AI generation to work locally. The port is controlled by the `PORT` env var (default 3002).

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

**AI generation** (`src/pages/Create.tsx`): POSTs `{ prompt }` to `/api/anthropic`, receives a plain JSON `AISurvey` object, then `scaffoldFromAI()` hydrates it with UUIDs into the full `Survey` shape. The survey is loaded into editable state — nothing is saved until the user clicks Save/Share.

**Design system** is entirely in `src/index.css` via CSS custom properties (`--accent`, `--font-serif`, `--font-mono`, etc.). Use these tokens rather than hardcoded values. Animation utilities (`.anim-fade-up`, `.stagger`) are defined there.

## Key constraints

- Max 50 questions/survey, 500 chars/question (enforced client-side)
- Client-side rate limit on AI generation: 1 req/2s (tracked via `lastSaveRef`)
- All question types: `multiple_choice`, `short_text`, `long_text`, `rating`, `yes_no`
