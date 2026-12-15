# Questionify frontend: technical notes

How the Next.js app in [`frontend/`](../frontend) is put together. For setup, the pages table and the scripts, see
[frontend/README.md](../frontend/README.md). For the design direction and screenshots, see [docs/design](design/README.md).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 14.2 (App Router), React 18, TypeScript (strict) |
| State | Redux Toolkit and react-redux |
| HTTP | Axios (`src/lib/api.ts`) |
| UI | The design system in `src/design-system`, Tailwind CSS on its tokens, Lucide icons |
| Theme | next-themes (`class` on `<html>`, follows the device setting until the user picks one) |
| Other | react-markdown (AI chat messages), react-hot-toast (notifications), clsx and tailwind-merge (`cn`) |
| Tooling | ESLint (`next/core-web-vitals`), Jest via `next/jest`, Storybook 8 (`@storybook/nextjs`) |

## Project structure

```text
frontend/
├── .storybook/           # main.ts (stories, addons, webpack fix), preview.tsx (theme and viewport toolbar)
├── src/
│   ├── app/
│   │   ├── layout.tsx    # Root layout: metadata, globals.css and tokens.css, <body class="q-root">
│   │   ├── providers.tsx # Redux Provider, ThemeProvider, Toaster styled with the tokens
│   │   ├── page.tsx      # / → redirect to /dashboard
│   │   ├── login/, register/   # AuthPage in "login" or "register" mode
│   │   └── (app)/        # Signed-in pages; layout.tsx checks the session
│   │       ├── dashboard/        # page, useGenerations (list + polling), generationSummary, SearchBox, ButtonLink
│   │       ├── generations/      # History
│   │       ├── settings/
│   │       ├── generate/         # GenerateForm (shared with generate-coding), generateRequest
│   │       │   └── [id]/         # page (redirect by status), review, progress, results; flow.ts, shared.tsx
│   │       └── generate-coding/
│   │           └── [id]/         # page (redirect), progress, results, question/[questionId]; coding.ts,
│   │                             # ProblemRow, RunNotFound, useRunTitle
│   ├── components/       # AppFrame, AuthPage, authValidation
│   ├── design-system/    # tokens.css, components/, patterns/, templates/, docs/ (MDX), mocks.ts, index.ts
│   ├── lib/              # api.ts, pipeline.ts, questionCountInput.ts, logger.ts, utils.ts
│   ├── store/            # index.ts, hooks.ts, slices/
│   ├── styles/           # globals.css
│   └── types/            # index.ts: shared types
├── tailwind.config.ts
├── jest.config.js
└── next.config.js
```

Code used by a single page sits next to it (for example `generate/[id]/flow.ts`), with its `*.test.ts` beside it.

## Configuration

- **`next.config.js`**: `reactStrictMode`, and `NEXT_PUBLIC_API_URL` defaulting to `http://localhost:5001/api`.
- **`tsconfig.json`**: strict, `@/*` maps to `src/*`.
- **`tailwind.config.ts`**: `darkMode: 'class'`. Colours, fonts and shadows are the design-system tokens only (see
  [Styling](#styling)); there are no other palettes.
- **`.eslintrc.json`**: `next/core-web-vitals`.
- **`jest.config.js`**: `next/jest` (SWC), `jsdom` environment, `@/` alias.
- **`.storybook/main.ts`**: loads `src/design-system/**/*.mdx` and `*.stories.tsx`. Its `webpackFinal` rebuilds
  `DefinePlugin` and `ProvidePlugin` with Next's bundled webpack; without that, Next 14.2.0's webpack 5.90 fails with
  `Cannot read properties of undefined (reading 'tap')`. Remove it after upgrading Next.

The only environment variable is `NEXT_PUBLIC_API_URL` (put it in `.env.local`).

## Routing and the app frame

- **`/`** is the landing page, the `LandingScreen` template rendered as is. A visitor with a saved token goes on to
  `/dashboard` (`SignedInRedirect`); if that session has expired, the `(app)` layout then sends them to `/login`.
- **`/login`, `/register`** render `AuthPage`, built from the `AuthScreen` template. On mount it clears a stale auth
  error and runs `checkAuth`, so a stored, still-valid session goes straight to `/dashboard`.
- **`(app)/layout.tsx`** wraps every signed-in page. Unless the user just signed in, it runs `checkAuth` once, shows a
  spinner meanwhile, and sends visitors without a session to `/login`.
- **`AppFrame`** (`src/components/AppFrame.tsx`) is the design system's `AppShell` wired to the signed-in user,
  next-themes (`isDark`, `onToggleTheme`) and logout. Every signed-in page renders inside it and passes `active` (nav
  item), `mobileTitle`, `mobileBackHref` and, where it has a sticky action bar, `hideBottomNav`. `useLogout()` from the
  same file signs out and returns to `/login`.

### Generation flows

Text generation:

1. `/generate`: `GenerateForm mode="text"` creates the generation (`createGeneration`) and opens `/generate/[id]/review`.
2. `/generate/[id]`: fetches the generation and redirects by status (`generationHref` in `flow.ts`): `pending` and
   `clarifying` → `review`, `completed` and `failed` → `results`, anything else → `progress`. Coding runs go to
   `/generate-coding/[id]`.
3. `/generate/[id]/review`: chat with the AI (`fetchConversation`, `startClarification`, `sendMessage`), edit the
   requirements (`updateRequirements`) and start the run (`startGeneration`).
4. `/generate/[id]/progress`: polls `pollProgress` every 8 s and shows the pipeline stages; moves to results when done.
5. `/generate/[id]/results`: polls questions every 5 s while the run is going; edit, regenerate (with feedback) and
   delete questions; export through `filesAPI` once the run is complete.

Coding generation:

1. `/generate-coding`: `GenerateForm mode="coding"` creates the run from a job description (`createCodingGeneration`)
   and opens its progress page.
2. `/generate-coding/[id]`: redirects to results once problems exist or the run ended, else to progress
   (`codingRunPath` in `coding.ts`).
3. `/generate-coding/[id]/progress` and `/results`: poll every 8 s while the run is going. Results lists the problems and exports approved ones
   (`codingQuestionsAPI.exportQuestions`).
4. `/generate-coding/[id]/question/[questionId]`: the problem, test cases, solutions in five languages, running them
   (`executeCode`, `executeAllTests`) and the judge's feedback.

The dashboard (`useGenerations`) loads a page of `generationsAPI.getAll`, fetches progress for each row, and re-polls
the rows that are still running every 8 s.

## State (Redux)

`src/store/index.ts` combines five slices. Use the typed `useAppDispatch` and `useAppSelector` from `store/hooks.ts`.

| Slice | Holds | Thunks |
| --- | --- | --- |
| `auth` | `user`, `token`, `isAuthenticated`, `isLoading`, `error` | `login`, `register`, `logout`, `checkAuth` |
| `generation` | `currentGeneration`, the clarify `conversation`, `clarificationStatus`, `readyToGenerate` | `createGeneration`, `fetchGeneration`, `updateRequirements`, `startGeneration`, `pollProgress`, `fetchConversation`, `startClarification`, `sendMessage` |
| `questions` | `questions` of the open generation, `selectedQuestion` | `fetchQuestions`, `fetchQuestionsIncremental`, `updateQuestion`, `regenerateQuestion`, `bulkRegenerateQuestions`, `deleteQuestion` |
| `codingGeneration` | `currentGeneration` (a coding run) | `createCodingGeneration`, `fetchCodingGenerationStatus` |
| `codingQuestions` | `questions` of the open run, `selectedQuestion` | `fetchCodingQuestions`, `fetchCodingQuestionsIncremental`, `fetchCodingQuestion`, `executeCode`, `executeAllTests` |

The incremental fetches merge by `updatedAt` (and status, for coding) so unchanged questions keep their object
identity and do not re-render while polling. The token and user are kept in `localStorage` (`token`, `user`).

## API client

`src/lib/api.ts` exports one Axios instance (base URL `NEXT_PUBLIC_API_URL`, 30 s timeout) and a module per resource:
`authAPI`, `generationsAPI`, `questionsAPI`, `conversationsAPI`, `filesAPI`, `codingGenerationsAPI` and
`codingQuestionsAPI`.

- The request interceptor adds `Authorization: Bearer <token>` from `localStorage`.
- The response interceptor logs errors and, on a 401, clears the stored session and reloads `/login`. Sign in, sign up
  and the session check use their own client without this interceptor, so a wrong password shows a message instead
  of a reload.
- `logger.ts` logs only outside production, with per-area children (`apiLogger`, `authLogger`, `generationLogger`,
  `storeLogger`).
- `pipeline.ts` maps API statuses to the design system's `PipelineStatus` (`toPipelineStatus`) and builds the
  research → generate → judge stages from a run's tracking record (`pipelineStages`).

## Styling

- **Tokens** live in `src/design-system/tokens.css` as RGB triplets (`--q-bg`, `--q-fg`, `--q-brand`, …), light by
  default and dark under `.dark`.
- **Tailwind names** map to the tokens with opacity support: `canvas`, `surface`, `surface-2`, `line`, `line-subtle`,
  `fg`, `fg-muted`, `brand` (+ `hover`, `soft`, `fg`, `on`), `success`, `warning`, `danger`, `violet` (+ `soft`, `fg`).
  Fonts are `font-heading`, `font-body` and `font-code`; shadows are `shadow-card` and `shadow-overlay`.
- **`q-root`** sets the token background, text colour and body font. The root layout puts it on `<body>`.
- **`src/styles/globals.css`** loads Geist, Geist Mono and Space Grotesk (its first line, so the `@import` stays at the top
  of the bundle), then the Tailwind layers and a few base rules on the tokens: the default border colour (`line`), text
  selection and scrollbars.
- Merge class names with `cn()` from `src/lib/utils.ts`.

## Design system and Storybook

Components (`Button`, `Badge`, fields, choices, tabs, cards, progress, misc), patterns (`AppShell`, generation table and
pipeline cards, `QuestionCard`, chat, code, export) and screen templates are in `src/design-system`, each with stories.
`index.ts` re-exports them all; the app's pages import single modules by path. Run `npm run storybook` to browse them
with the theme and viewport toolbar and the a11y panel. The templates are Storybook references with sample props: the
pages follow their layouts but are not built by importing them.

## Tests

Jest runs the `*.test.ts` files next to the code: `lib/pipeline`, `components/authValidation`,
`store/slices/codingGenerationSlice`, and the page helpers `dashboard/generationSummary`, `generate/generateRequest`,
`generate/[id]/flow` and `generate-coding/[id]/coding`. They test plain functions and reducers; keep logic that needs a
test out of the components.

## Where to make changes

| Change | Where |
| --- | --- |
| A new signed-in page | `src/app/(app)/<route>/page.tsx`, rendered inside `AppFrame`; add a nav item in `NAV_ITEMS` (`design-system/patterns/AppShell.tsx`) if it needs one |
| A new UI part | `src/design-system/components` or `patterns`, with a story; export it from `index.ts` |
| Colours, fonts, shadows | `tokens.css`, then the names in `tailwind.config.ts` |
| A new API call | The resource's module in `src/lib/api.ts`, then a thunk in its slice if pages share the result |
| A new slice | `src/store/slices`, registered in `src/store/index.ts`; shared types in `src/types/index.ts` |
| Status labels and stages | `src/lib/pipeline.ts` |
| Sign-in behaviour | `src/store/slices/authSlice.ts`, `src/components/AuthPage.tsx`, `src/app/(app)/layout.tsx` |
