# Questionify Frontend

Next.js web app for Questionify. Users chat with the AI to set the requirements, follow generation progress live, review and edit questions, and export them. For the full local setup, including the backend and its workers, see [Getting started](../README.md#getting-started) in the root README.

## Tech stack

- Next.js 14 (App Router), React 18, TypeScript
- Redux Toolkit for state
- Tailwind CSS on the design system's tokens (`src/design-system`), Lucide icons
- next-themes for light and dark mode (follows the device setting by default)
- Axios for API calls, react-markdown for the AI chat, react-hot-toast for notifications
- Storybook 8 for the design system, Jest for unit tests

## Getting started

Requires Node.js 20 or later and a running backend.

```bash
npm install
npm run dev   # http://localhost:3000
```

The app calls the API at `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:5001/api`. To use a different API, create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

In development the backend accepts requests from `localhost:3000`, `3001` and `5173`. Elsewhere, set `FRONTEND_URL` on the backend to this app's origin.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page: what Questionify does and how to use it. Signed-in visitors go on to `/dashboard` |
| `/login`, `/register` | Sign in and sign up |
| `/dashboard` | Runs in progress, totals, start cards and recent generations |
| `/settings` | Account details, theme and sign out |
| `/generations` | History of every generation, text and coding |
| `/generate` | New text-question generation from source material |
| `/generate/[id]` | Redirects to the step the generation is at: clarify, progress or results |
| `/generate/[id]/review` | Clarification chat with the AI, requirements, and starting the run |
| `/generate/[id]/progress` | Live pipeline progress |
| `/generate/[id]/results` | Review, edit, regenerate and export questions |
| `/generate-coding` | New coding-question generation from a job description |
| `/generate-coding/[id]` | Redirects to progress or results, depending on the generation's status |
| `/generate-coding/[id]/progress`, `/generate-coding/[id]/results` | Coding pipeline progress and results |
| `/generate-coding/[id]/question/[questionId]` | One coding question with test cases and solutions in 5 languages |

## Project structure

```text
src/
├── app/            # App Router pages (see the table above), layout.tsx, providers.tsx.
│                   # Signed-in pages live in the (app) group, whose layout checks the session.
│                   # Helpers used by one page sit next to it, with their tests
├── components/     # AppFrame (the design system's AppShell wired to auth and the theme), AuthPage
├── design-system/  # tokens.css, components, patterns, screen templates, stories and Storybook docs
├── lib/            # api.ts (Axios client and API modules), pipeline.ts (status → agent stages),
│                   # questionCountInput.ts, logger, utils (cn, formatDate)
├── store/          # Redux store, typed hooks, and slices: auth, generation,
│                   # questions, codingGeneration, codingQuestions
├── styles/         # globals.css: Tailwind layers, plus borders, selection and scrollbars on the tokens
└── types/          # Shared TypeScript types
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | `next lint` with `next/core-web-vitals` (`.eslintrc.json`) |
| `npm test` | Jest (`jest.config.js`, via `next/jest`). Tests sit next to the code as `*.test.ts`. |
| `npm run storybook` | Storybook for the design system at http://localhost:6006 |
| `npm run build-storybook` | Static Storybook build in `storybook-static/` |

More detail is in [docs/frontend.md](../docs/frontend.md). The UI redesign and its screens are in [docs/design](../docs/design/README.md).
