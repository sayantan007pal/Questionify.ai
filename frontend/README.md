# Questionify Frontend

Next.js web app for Questionify. Users chat with the AI to set the requirements, follow generation progress live, review and edit questions, and export them. For the full local setup, including the backend and its workers, see [Getting started](../README.md#getting-started) in the root README.

## Tech stack

- Next.js 14 (App Router), React 18, TypeScript
- Redux Toolkit for state
- Tailwind CSS, Framer Motion and Lucide icons
- next-themes for light and dark mode (follows the device setting by default)
- Axios for API calls, and react-markdown and react-syntax-highlighter to render questions and code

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
| `/` | Landing page |
| `/login`, `/register` | Authentication |
| `/dashboard` | Overview and entry points |
| `/settings` | Account details, theme and sign out |
| `/generations` | History of past generations |
| `/generate` | New text-question generation from source material |
| `/generate/[id]` | Clarification chat |
| `/generate/[id]/progress` | Live pipeline progress |
| `/generate/[id]/review`, `/generate/[id]/results` | Review, edit, regenerate and export questions |
| `/generate-coding` | New coding-question generation from a job description |
| `/generate-coding/[id]` | Redirects to progress or results, depending on the generation's status |
| `/generate-coding/[id]/progress`, `/generate-coding/[id]/results` | Coding pipeline progress and results |
| `/generate-coding/[id]/question/[questionId]` | One coding question with test cases and solutions in 5 languages |

## Project structure

```text
src/
├── app/            # App Router pages (see the table above), layout.tsx, providers.tsx.
│                   # Signed-in pages live in the (app) group, whose layout checks the session
├── components/     # AppFrame: the design system's AppShell wired to auth and the theme
├── components/ui/  # Badge, Button, Card, Input, Pagination (legacy, used by the current pages)
├── design-system/  # New UI: tokens.css, components, patterns, screen templates, stories
├── lib/            # api.ts (Axios client and API modules), pipeline.ts (status → agent stages), logger, utils
├── store/          # Redux store, typed hooks, and slices: auth, generation,
│                   # questions, codingGeneration, codingQuestions, ui
├── styles/         # globals.css (Tailwind)
└── types/          # Shared TypeScript types
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | `next lint`. There is no ESLint config yet, so the first run asks you to choose one. |
| `npm test` | Jest (`jest.config.js`, via `next/jest`). Tests sit next to the code as `*.test.ts`. |
| `npm run storybook` | Storybook for the design system at http://localhost:6006 |
| `npm run build-storybook` | Static Storybook build in `storybook-static/` |

More detail is in [docs/frontend.md](../docs/frontend.md). The UI redesign and its screens are in [docs/design](../docs/design/README.md).
