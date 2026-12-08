# Questionify Frontend - Technical Documentation

> **Package version**: 1.0.0 (`frontend/package.json`)  
> **Last Updated**: December 2026  
> **Framework**: Next.js 14.2 (App Router)  
> **State Management**: Redux Toolkit

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [Configuration & Setup](#3-configuration--setup)
4. [App Router & Pages](#4-app-router--pages)
5. [State Management (Redux)](#5-state-management-redux)
6. [API Client](#6-api-client)
7. [Polling & Data Flow](#7-polling--data-flow)
8. [Components Library](#8-components-library)
9. [Types & Interfaces](#9-types--interfaces)
10. [Styling System](#10-styling-system)
11. [Quick Reference: Where to Make Changes](#11-quick-reference-where-to-make-changes)
12. [Known Issues](#12-known-issues)

---

## 1. Architecture Overview

The frontend is a **Next.js 14** app using the **App Router**. Every page is a client component (`'use client'`) that talks to the Express backend through a shared Axios instance, mostly via Redux Toolkit async thunks. There are no Next.js API routes, no middleware and no server components that fetch data.

It covers two question flows:

- **Educational (MCQ / written) questions** under `/generate/...`: paste source content, clarify requirements in a chat with the AI, generate, then review, edit, regenerate and download.
- **Coding questions** under `/generate-coding/...`: describe a job (role, skills, languages), generate coding problems, then browse them and run the reference solutions against test cases.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser                                                         │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Next.js App Router (src/app)                                    │
│  ├── layout.tsx + providers.tsx (Redux, next-themes, Toaster)    │
│  ├── page.tsx files (all client components)                     │
│  └── components/ui (Badge, Button, Card, Input, Pagination)      │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  State Layer (src/store)                                         │
│  ├── authSlice                                                   │
│  ├── generationSlice / questionsSlice        (educational flow) │
│  ├── codingGenerationSlice / codingQuestionsSlice (coding flow) │
│  ├── uiSlice                                                     │
│  └── local useState in pages (forms, tabs, pagination)          │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  API Layer (src/lib/api.ts)                                      │
│  ├── Axios instance (base URL, JWT header, 401 handling)        │
│  └── API modules (authAPI, generationsAPI, questionsAPI, ...)   │
│  Polling is done with setInterval inside the pages (section 7)  │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Backend API (Express), default http://localhost:5001/api        │
└─────────────────────────────────────────────────────────────────┘
```

### Key Technologies

| Technology | Purpose |
|------------|---------|
| Next.js 14.2 | React framework with App Router |
| React 18 | UI library |
| TypeScript 5 | Type safety (`strict: true`) |
| Redux Toolkit + React Redux | Global state and async thunks |
| Tailwind CSS 3 | Utility-first styling |
| Framer Motion | Animations |
| Axios | HTTP client |
| next-themes | Dark/light theme (`class` attribute) |
| react-hot-toast | Toast notifications |
| Lucide React | Icons |
| clsx + tailwind-merge | Class name merging (`cn`) |

Forms are plain controlled inputs with `useState`; there is no form library.

`react-markdown` and `react-syntax-highlighter` are listed in `package.json` but are not imported anywhere in `src/`.

---

## 2. Project Structure

This is the tracked tree (`git ls-files frontend`):

```
frontend/
├── next.config.js
├── package.json / package-lock.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
├── README.md
└── src/
    ├── app/                                  # Next.js App Router
    │   ├── layout.tsx                       # Root layout (metadata, <Providers>)
    │   ├── providers.tsx                    # Redux + ThemeProvider + Toaster
    │   ├── page.tsx                         # Landing page (/)
    │   ├── login/page.tsx                   # /login
    │   ├── register/page.tsx                # /register
    │   ├── dashboard/page.tsx               # /dashboard
    │   ├── generations/page.tsx             # /generations (history, both flows)
    │   │
    │   ├── generate/                        # Educational flow
    │   │   ├── page.tsx                     # /generate (source + requirements)
    │   │   └── [id]/
    │   │       ├── page.tsx                 # /generate/[id] (redirects by status)
    │   │       ├── review/page.tsx          # Clarification chat + configuration
    │   │       ├── progress/page.tsx        # Progress tracking
    │   │       └── results/page.tsx         # Questions, edit, regenerate, download
    │   │
    │   └── generate-coding/                 # Coding flow
    │       ├── page.tsx                     # /generate-coding (job requirements)
    │       └── [id]/
    │           ├── page.tsx                 # /generate-coding/[id] (redirects by status)
    │           ├── progress/page.tsx        # Stage tracking
    │           ├── results/page.tsx         # Question list + JSON export
    │           └── question/[questionId]/page.tsx  # Problem, solutions, tests, history
    │
    ├── components/
    │   └── ui/                              # Badge, Button, Card, Input, Pagination, index.ts
    │
    ├── lib/
    │   ├── api.ts                           # Axios instance + API modules
    │   ├── logger.ts                        # Dev-only console logger
    │   ├── questionCountInput.ts            # Question count limits + parsing
    │   └── utils.ts                         # cn() and small helpers
    │
    ├── store/
    │   ├── index.ts                         # configureStore, RootState, AppDispatch
    │   ├── hooks.ts                         # useAppDispatch, useAppSelector
    │   └── slices/
    │       ├── authSlice.ts
    │       ├── generationSlice.ts
    │       ├── questionsSlice.ts
    │       ├── uiSlice.ts
    │       ├── codingGenerationSlice.ts
    │       └── codingQuestionsSlice.ts
    │
    ├── styles/
    │   └── globals.css                      # Tailwind layers, CSS variables, component classes
    │
    └── types/
        └── index.ts                         # All shared frontend types
```

There is no `src/hooks/`, no `public/` directory, no route groups, no `layout.tsx` below the root, and no `src/app/api/`.

---

## 3. Configuration & Setup

### 3.1 Next.js Configuration (`next.config.js`)

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api',
  },
};

module.exports = nextConfig;
```

### 3.2 TypeScript Configuration (`tsconfig.json`)

Key settings: `target: "ES2017"`, `strict: true`, `moduleResolution: "bundler"`, `jsx: "preserve"`, the `next` plugin, and these path aliases:

```json
"paths": {
  "@/*": ["./src/*"],
  "@/components/*": ["./src/components/*"],
  "@/lib/*": ["./src/lib/*"],
  "@/store/*": ["./src/store/*"],
  "@/types/*": ["./src/types/*"],
  "@/styles/*": ["./src/styles/*"]
}
```

All aliases resolve to the same place as `@/*`; the code only needs `@/...`.

### 3.3 Tailwind Configuration (`tailwind.config.ts`)

- `content`: `./src/pages/**`, `./src/components/**`, `./src/app/**` (`.js,.ts,.jsx,.tsx,.mdx`).
- `darkMode: 'class'` (matches next-themes `attribute="class"`).
- Custom colour scales `primary` (sky), `secondary` (fuchsia), `accent` (emerald) and `dark` (slate), each 50 to 950.
- Fonts: `sans` = Inter, `display` = Cal Sans / Inter.
- Animations: `fade-in`, `slide-up`, `slide-in-right`, `pulse-slow`, `bounce-gentle`, `gradient` with matching keyframes.
- Background images: `gradient-radial`, `gradient-conic`, `mesh-gradient`.
- Shadows: `glow`, `glow-lg`, `inner-glow`.
- `plugins: []` (no Tailwind plugins).

PostCSS (`postcss.config.js`) runs `tailwindcss` and `autoprefixer`.

### 3.4 Environment Variables

The only variable the frontend reads is `NEXT_PUBLIC_API_URL` (see [Environment Variables Reference](#environment-variables-reference)).

---

## 4. App Router & Pages

All pages are client components. Route protection is done per page (see 4.15); there is no `middleware.ts`.

### 4.1 Root Layout (`src/app/layout.tsx`)

Exports `metadata` (title "Questionify - AI-Powered Question Generation", description, keywords, Open Graph) and renders:

```tsx
<html lang="en" suppressHydrationWarning>
  <head>
    <link rel="icon" href="/favicon.ico" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
  </head>
  <body className="min-h-screen bg-white dark:bg-dark-900 antialiased">
    <Providers>
      {children}
    </Providers>
  </body>
</html>
```

It imports `@/styles/globals.css`. The Inter font is loaded by an `@import` in `globals.css`, not by `next/font`.

### 4.2 Providers (`src/app/providers.tsx`)

```tsx
export function Providers({ children }: ProvidersProps) {
  return (
    <Provider store={store}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--toast-bg)',
              color: 'var(--toast-text)',
              borderRadius: '0.75rem',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </ThemeProvider>
    </Provider>
  );
}
```

The default theme is **dark**. `--toast-bg` and `--toast-text` are not defined in `globals.css`.

### 4.3 Landing Page (`/`, `src/app/page.tsx`)

A single file with local section components: hero (CTAs to `/generate` and `/generate-coding`), features, "how it works" steps, a call to action (link to `/register`) and a footer. It does not use Redux or the API.

### 4.4 Login (`/login`) and Register (`/register`)

- **Login** (`src/app/login/page.tsx`): email + password, dispatches `login`, redirects to `/dashboard` on success or if already authenticated. Errors from the slice are shown as toasts and then cleared with `clearError`. It links to `/forgot-password`, which has no page.
- **Register** (`src/app/register/page.tsx`): name, email, password, confirm password. Shows a checklist (8+ characters, one uppercase letter, one number), but only "all fields filled", "passwords match" and "at least 8 characters" block submission. Dispatches `register`, then redirects to `/dashboard`.

There is no `(auth)` route group and no `/auth/...` prefix.

### 4.5 Dashboard (`/dashboard`, `src/app/dashboard/page.tsx`)

- Dispatches `checkAuth()` on mount; redirects to `/login` when not authenticated.
- Dispatches `fetchGenerations({ page: 1, limit: 10 })` and shows stats (total, completed, in progress) computed from that first page, plus the 5 most recent educational generations linking to `/generate/[id]`.
- Links to `/generate` and `/generations`. Has a logout button (`logout()` then `router.push('/')`).
- Shows educational generations only; coding generations appear on `/generations`.

### 4.6 Generations History (`/generations`, `src/app/generations/page.tsx`)

- Guards like the dashboard (`checkAuth()`, redirect to `/login`).
- Fetches both lists for the current page: `fetchGenerations({ page, limit: 10 })` and `fetchCodingGenerations({ page, limit: 10 })`.
- Merges them, sorts by `createdAt` descending, and filters with tabs **All / Educational / Coding**.
- Each row links to `/generate/[id]` or `/generate-coding/[id]` (the status-redirect pages). The title is `requirements.topic` (educational) or `jdRequirements.targetRole` (coding).
- Page controls render only when `state.generation.pagination` is set (see Known Issues).

### 4.7 Generate Page (`/generate`, `src/app/generate/page.tsx`)

Source content and initial requirements for the educational flow.

- Tab selector: "Educational Questions" (this page) and "Coding Questions" (navigates to `/generate-coding`).
- Fields: source content (textarea, at least 50 characters to enable submit), topic, use case, difficulty (`auto`/`easy`/`medium`/`hard`), question types (`mcq`, `short_answer`, `long_answer`, `true_false`, `fill_blank`; default `mcq` + `short_answer`), number of questions (default 10, clamped 1 to 100 via `questionCountInput.ts`), additional instructions.
- On submit: requires sign-in (otherwise toast + redirect to `/login`), then:

```tsx
const result = await dispatch(createGeneration({
  sourceContent,
  requirements: {
    topic: topic || 'Auto-detect',
    useCase: useCase || 'General Assessment',
    difficultyLevel: difficulty,
    questionTypes: selectedTypes,
    questionsPerFile: normalizedCount,
    additionalInstructions,
  },
})).unwrap();

toast.success('Generation created! Proceeding to requirements review...');
router.push(`/generate/${result.id}/review`);
```

### 4.8 Generation Redirect (`/generate/[id]`, `src/app/generate/[id]/page.tsx`)

Not a content page. It calls `generationsAPI.getById(id)` and `router.replace`s by status:

| Status | Destination |
|--------|-------------|
| `pending`, `clarifying` | `/generate/[id]/review` |
| `researching`, `generating` | `/generate/[id]/progress` |
| `completed`, `failed` | `/generate/[id]/results` |
| anything else | `/generate/[id]/progress` |

On error it shows "Generation Not Found" with a button to `/dashboard`. See Known Issues: the status is read from the wrong field, so in practice it always goes to the progress page.

### 4.9 Review Page (`/generate/[id]/review`, `src/app/generate/[id]/review/page.tsx`)

Clarification chat with the AI plus final configuration, in two tabs (`clarify` / `configure`).

- On mount: `fetchGeneration(id)` and `fetchConversation(id)`; if fetching the conversation fails it dispatches `startClarification(id)`.
- The form is pre-filled from `currentGeneration.requirements` (topic, use case, difficulty, types, count, output formats, instructions) and `extractedTopics`.
- Sending a message dispatches `sendMessage({ generationId, message })`; the response replaces `conversation`, `clarificationStatus` and `readyToGenerate` in the slice.
- `requiredRounds = 2` is used for the progress display and the error text. The button is gated on the backend's `readyToGenerate` flag; when it becomes true a toast says clarification is complete.
- Output formats: `pdf` (default), `docx`, `json`, `csv`, `txt`. At least one type and one format are required.
- Start generation:

```tsx
await dispatch(updateRequirements({
  id,
  requirements: {
    topic,
    useCase,
    difficultyLevel: difficulty,
    questionTypes: selectedTypes,
    questionsPerFile: normalizedCount,
    outputFormats: selectedFormats,
    additionalInstructions,
  },
})).unwrap();

await dispatch(startGeneration(id)).unwrap();

toast.success('Generation started! Tracking progress...');
router.push(`/generate/${id}/progress`);
```

Topics can be added/removed in the UI, but `extractedTopics` is not part of the `updateRequirements` payload, so those edits are not saved.

### 4.10 Progress Page (`/generate/[id]/progress`, `src/app/generate/[id]/progress/page.tsx`)

- `fetchGeneration(id)` on mount, then polls `pollProgress(id)` every **8 s** while the status is not `completed` or `failed`.
- Steps shown: Clarifying Requirements, Researching Content, Generating Questions, Complete; plus a progress bar and `questionStats` counts.
- Redirects:
  - **Early**: as soon as `questionStats.approved >= 1` while status is `generating` or `researching`.
  - **On completion**: 1 s after status becomes `completed`.
  - Target is `/generate/[id]/results`, or `/generate-coding/[id]/results` if `questionCategory === 'coding'`.
- On failure it shows the error with links back to review and to `/generate`.

### 4.11 Results Page (`/generate/[id]/results`, `src/app/generate/[id]/results/page.tsx`)

- On mount: `fetchGeneration(id)` and `fetchQuestionsByGeneration(id)`.
- While the generation is not `completed`/`failed`, every **5 s** it dispatches `pollProgress(id)` and `fetchQuestionsIncremental(id)`, so questions appear as they are approved without resetting the list.
- New or changed questions (by content, status, difficulty) are highlighted for 2 s.
- Filter by question type, client-side pagination with the `Pagination` component (default 10 per page).
- Per question: expand, copy to clipboard, inline edit (`updateQuestion` with `{ content }`), regenerate (`regenerateQuestion`).
- Download buttons for **PDF, DOCX and JSON**: `filesAPI.generate({ generationId, formats: [format] })`, then `filesAPI.getDownloadUrl(fileId)`. If the URL is a backend stream URL (`/api/files/.../stream`) it is fetched with the bearer token and saved as a blob; otherwise (S3 signed URL) it is opened in a new tab.

### 4.12 Generate Coding Page (`/generate-coding`, `src/app/generate-coding/page.tsx`)

Job requirements for the coding flow.

- Fields: optional job description text (`jdText`), target companies (Enter to add), target role (required), experience level (`junior`/`mid`/`senior`/`lead`, default `mid`), required skills (at least one; free text or quick-pick chips), preferred languages (`python`, `javascript`, `java`, `cpp`, `c`; default python + javascript, at least one kept), problem domains, difficulty (`auto`/`Easy`/`Medium`/`Hard`), number of questions (default 5, input `min=1 max=15`).
- Requires sign-in, then dispatches `createCodingGeneration({ jdText, jdRequirements })` and pushes `/generate-coding/[id]/progress`.

### 4.13 Coding Redirect and Progress (`/generate-coding/[id]`, `/generate-coding/[id]/progress`)

- **Redirect page** (`[id]/page.tsx`): calls `codingQuestionsAPI.getStatus(id)`. If `hasGeneratedQuestions`, `questionStats.approved > 0` or `questionStats.total > 0`, or the status is `completed`/`failed`, it goes to `results`; otherwise to `progress`. Errors show "Generation Not Found" with a button to `/generations`.
- **Progress page** (`[id]/progress/page.tsx`): dispatches `fetchCodingGenerationStatus(id)` on mount and every **8 s** (interval kept in a `useRef`). Shows four stages from `tracking.stages` (JD Analysis, Research, Generation, Review) and the `questionStats` counts. Polling stops when the status is `failed`. It navigates to results when the run is `completed` (after 1.5 s) or as soon as any question exists (`hasGeneratedQuestions` or `questionStats.total > 0`, after 0.5 s).

### 4.14 Coding Results and Question Detail

- **Results** (`/generate-coding/[id]/results`): on mount `fetchCodingGenerationStatus` + `fetchCodingQuestions`; while the status is not `completed`/`failed` it polls both (status + `fetchCodingQuestionsIncremental`) every **8 s**. Lists all questions except `rejected`, sorted by `order`, with client-side pagination. "Export" calls `codingQuestionsAPI.exportQuestions(id, 'approved')` (blob) and saves `coding-questions-<id>.json`. Each question links to `/generate-coding/[id]/question/[questionId]` using the question's `questionId` field.
- **Question detail** (`/generate-coding/[id]/question/[questionId]`): `fetchCodingQuestion(questionId)` on mount, result in `codingQuestions.selectedQuestion`. Tabs: **Problem** (topic tags, statement, constraints, input/output format, starter code for the selected language), **Solutions** (solution code per language: Python, JavaScript, Java, C++, C, each with copy and run buttons), **Test Cases**, **Evaluation History** (`evaluationHistory` with judge scores and feedback). "Run all" dispatches `executeAllTests(questionId)`; running one language dispatches `executeCode({ questionId, language })`. Results are kept in local state, not in Redux.

### 4.15 Route Protection

There is no shared guard. Pages handle auth themselves:

| Page | Behaviour |
|------|-----------|
| `/dashboard`, `/generations` | `checkAuth()` on mount; redirect to `/login` when not authenticated |
| `/generate`, `/generate-coding` | `checkAuth()` on mount; blocks submit and redirects to `/login` if not authenticated |
| `/generate/[id]/review`, `/progress`, `/results` | `checkAuth()` on mount (used for header links); no redirect |
| `/login`, `/register` | Redirect to `/dashboard` if already authenticated |
| Coding `[id]` pages | No auth check of their own |

Any API call that returns **401** clears the stored token and user and does `window.location.href = '/login'` (see 6.1), which covers the pages without a guard.

---

## 5. State Management (Redux)

### 5.1 Store Configuration (`src/store/index.ts`)

```typescript
export const store = configureStore({
  reducer: {
    auth: authReducer,
    generation: generationReducer,
    questions: questionsReducer,
    ui: uiReducer,
    codingGeneration: codingGenerationReducer,
    codingQuestions: codingQuestionsReducer,
  },
  devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

Typed hooks live in `src/store/hooks.ts`:

```typescript
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

All thunks follow the same pattern: call an API module, return `response.data.data...`, and on failure `rejectWithValue(err.response?.data?.message || '<fallback>')`.

### 5.2 Auth Slice (`src/store/slices/authSlice.ts`)

State (`AuthState`): `user`, `token`, `isAuthenticated`, `isLoading`, `error`.

| Thunk | What it does |
|-------|--------------|
| `login(credentials)` | `authAPI.login`; stores `token` and `user` in `localStorage` |
| `register(credentials)` | `authAPI.register`; stores `token` and `user` in `localStorage` |
| `logout()` | Removes `token` and `user` from `localStorage` (does not call `authAPI.logout`) |
| `checkAuth()` | Rejects if nothing is stored; otherwise calls `authAPI.getMe()` to verify, and clears storage if that fails |

Reducers: `clearError`, `setUser`.

The token lives in `localStorage` (not cookies). The initial Redux state is empty, so pages that need the user dispatch `checkAuth()` on mount.

### 5.3 Generation Slice (`src/store/slices/generationSlice.ts`)

State: `currentGeneration`, `generations`, `conversation`, `clarificationStatus`, `readyToGenerate`, `isLoading`, `error`, `pagination`.

| Thunk | API call |
|-------|----------|
| `createGeneration({ sourceContent, requirements })` | `generationsAPI.create`; also resets clarification state |
| `fetchGenerations({ page, limit })` | `generationsAPI.getAll`; sets `generations` |
| `fetchGeneration(id)` | `generationsAPI.getById`; sets `currentGeneration` |
| `updateRequirements({ id, requirements })` | `generationsAPI.updateRequirements` |
| `startGeneration(id)` | `generationsAPI.start` |
| `pollProgress(id)` | `generationsAPI.getProgress`; updates `status`, `progress`, `questionStats` on `currentGeneration` |
| `fetchConversation(id)` | `conversationsAPI.get` |
| `startClarification(id)` | `conversationsAPI.start` |
| `sendMessage({ generationId, message })` | `conversationsAPI.sendMessage` |

The three conversation thunks each set `conversation`, `clarificationStatus` and `readyToGenerate` from the response.

Reducers: `clearError`, `setCurrentGeneration`, `updateProgress`, `resetClarification`.

### 5.4 Questions Slice (`src/store/slices/questionsSlice.ts`)

State (`QuestionsState`): `questions`, `selectedQuestion`, `isLoading`, `error`.

| Thunk | Notes |
|-------|-------|
| `fetchQuestions(generationId)` (also exported as `fetchQuestionsByGeneration`) | Replaces the list; `isLoading` only on the first load |
| `fetchQuestionsIncremental(generationId)` | For polling. Merges with the current list, keeping unchanged objects (same `id` and `updatedAt`) so React does not re-render them; sorts by `order`; errors are swallowed |
| `updateQuestion({ id, data })` | Replaces the question in the list and in `selectedQuestion` |
| `regenerateQuestion({ id, feedback? })` | Replaces the question in the list |
| `deleteQuestion(id)` | Removes it from the list (no page uses this yet) |

Reducers: `clearError`, `setSelectedQuestion`, `clearQuestions`.

### 5.5 UI Slice (`src/store/slices/uiSlice.ts`)

State (`UIState`): `sidebarOpen`, `chatPanelOpen`, `theme` (`'light' | 'dark' | 'system'`). Actions: `toggleSidebar`, `setSidebarOpen`, `toggleChatPanel`, `setChatPanelOpen`, `setTheme`.

No page reads or dispatches these. The actual theme is handled by `next-themes`.

### 5.6 Coding Generation Slice (`src/store/slices/codingGenerationSlice.ts`)

Defines and exports the `CodingGeneration` interface (status, progress, `jdRequirements`, `hasGeneratedQuestions`, `questionStats`, `tracking.stages`, ...).

State: `currentGeneration`, `generations`, `isLoading`, `error`, `pagination`.

| Thunk | API call |
|-------|----------|
| `createCodingGeneration({ jdText?, jdRequirements })` | `codingGenerationsAPI.create`; returns `data.generation` |
| `fetchCodingGenerations({ page, limit })` | `codingGenerationsAPI.getList`; sets `generations` and `pagination` |
| `fetchCodingGenerationStatus(generationId)` | `codingGenerationsAPI.getStatus`; merges the response into `currentGeneration` (works on a fresh page load too) |

Reducers: `clearError`, `setCurrentCodingGeneration`, `updateCodingProgress`.

### 5.7 Coding Questions Slice (`src/store/slices/codingQuestionsSlice.ts`)

State: `questions`, `selectedQuestion`, `isLoading`, `error`.

| Thunk | Notes |
|-------|-------|
| `fetchCodingQuestions(generationId)` | Replaces the list (always stores an array) |
| `fetchCodingQuestionsIncremental(generationId)` | Same merge strategy as the educational slice, but a question also counts as changed when its `status` differs |
| `fetchCodingQuestion(questionId)` | Sets `selectedQuestion` |
| `executeCode({ questionId, language, customCode? })` | Returns the execution result; does not change state |
| `executeAllTests(questionId)` | Returns `{ results }`; does not change state |

Reducers: `clearError`, `setSelectedQuestion`, `clearQuestions`.

---

## 6. API Client

### 6.1 Axios Configuration (`src/lib/api.ts`)

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});
```

- **Request interceptor**: in the browser, reads `localStorage.token` and sets `Authorization: Bearer <token>`; logs the request with `apiLogger.debug`.
- **Response interceptor**: logs errors; on **401** removes `token` and `user` from `localStorage` and sets `window.location.href = '/login'`. The error is still rejected to the caller.
- The instance is the default export.

### 6.2 API Modules

All paths are relative to the base URL.

**`authAPI`**

| Method | Request |
|--------|---------|
| `register({ email, name, password })` | `POST /auth/register` |
| `login({ email, password })` | `POST /auth/login` |
| `getMe()` | `GET /auth/me` |
| `logout()` | `POST /auth/logout` (not called by the UI) |

**`generationsAPI`** (educational)

| Method | Request |
|--------|---------|
| `create({ sourceContent, requirements })` | `POST /generations` |
| `getAll(page = 1, limit = 10)` | `GET /generations?page=&limit=` |
| `getById(id)` | `GET /generations/:id` |
| `getProgress(id)` | `GET /generations/:id/progress` |
| `updateRequirements(id, requirements)` | `PUT /generations/:id/requirements` |
| `start(id)` | `POST /generations/:id/start` |
| `delete(id)` | `DELETE /generations/:id` |

**`questionsAPI`**

| Method | Request |
|--------|---------|
| `getByGeneration(generationId)` | `GET /questions/generation/:generationId` |
| `getById(id)` | `GET /questions/:id` |
| `update(id, data)` | `PUT /questions/:id` |
| `regenerate(id, feedback?)` | `POST /questions/:id/regenerate` |
| `bulkRegenerate(generationId, questionIds)` | `POST /questions/generation/:generationId/regenerate` |
| `delete(id)` | `DELETE /questions/:id` |

**`conversationsAPI`**

| Method | Request |
|--------|---------|
| `get(generationId)` | `GET /conversations/:generationId` |
| `getStatus(generationId)` | `GET /conversations/:generationId/status` |
| `start(generationId)` | `POST /conversations/:generationId/start` |
| `sendMessage(generationId, message)` | `POST /conversations/:generationId/message` |
| `clear(generationId)` | `DELETE /conversations/:generationId` |

**`filesAPI`**

| Method | Request |
|--------|---------|
| `generate({ generationId, formats?, options? })` | `POST /files/generate` |
| `getByGeneration(generationId)` | `GET /files/generation/:generationId` |
| `getDownloadUrl(id)` | `GET /files/:id/download` |
| `delete(id)` | `DELETE /files/:id` |

**`codingGenerationsAPI`**

| Method | Request |
|--------|---------|
| `create({ jdText?, jdRequirements })` | `POST /generations/coding` |
| `getList(page = 1, limit = 10)` | `GET /generations/coding/list?page=&limit=` |
| `getStatus(generationId)` | `GET /coding-questions/:generationId/status` |

**`codingQuestionsAPI`**

| Method | Request |
|--------|---------|
| `getByGeneration(generationId)` | `GET /coding-questions/:generationId` |
| `getStatus(generationId)` | `GET /coding-questions/:generationId/status` |
| `getQuestion(questionId)` | `GET /coding-questions/question/:questionId` |
| `execute(questionId, language, customCode?)` | `POST /coding-questions/question/:questionId/execute` |
| `executeAll(questionId)` | `POST /coding-questions/question/:questionId/execute-all` |
| `exportQuestions(generationId, status = 'approved')` | `GET /coding-questions/:generationId/export?status=` (`responseType: 'blob'`) |

Some methods exist without a caller in the UI: `authAPI.logout`, `generationsAPI.delete`, `questionsAPI.getById` / `bulkRegenerate` / `delete`, `conversationsAPI.getStatus` / `clear`, `filesAPI.getByGeneration` / `delete`.

### 6.3 Logger (`src/lib/logger.ts`)

A small `Logger` class that prefixes messages with a timestamp, scope and level and writes to `console`. It is enabled only when `NODE_ENV !== 'production'`. Exports: `logger` (prefix `Questionify`), `apiLogger`, `authLogger`, `generationLogger`, `storeLogger`, and `child(prefix)` for sub-scopes (used by `questionsSlice`).

---

## 7. Polling & Data Flow

There are no custom hooks. Polling is written inline in the pages with `setInterval` and cleared in the effect cleanup.

| Page | Interval | Dispatches | Stops when |
|------|----------|------------|------------|
| `/generate/[id]/progress` | 8 s | `pollProgress(id)` | status is `completed` or `failed` (and on redirect) |
| `/generate/[id]/results` | 5 s | `pollProgress(id)` + `fetchQuestionsIncremental(id)` | status is `completed` or `failed` |
| `/generate-coding/[id]/progress` | 8 s | `fetchCodingGenerationStatus(id)` | status is `failed`, or on navigation to results |
| `/generate-coding/[id]/results` | 8 s | `fetchCodingGenerationStatus(id)` + `fetchCodingQuestionsIncremental(id)` | status is `completed` or `failed` |

Both flows move the user from progress to results early, as soon as there is something to show, and keep polling on the results page so new questions appear in place. The incremental thunks (5.4, 5.7) keep unchanged question objects so already rendered questions do not flicker or lose their expanded/edit state.

### Educational flow

```
/generate ──createGeneration──> /generate/[id]/review
   chat: fetchConversation / startClarification / sendMessage
   until readyToGenerate
   ──updateRequirements + startGeneration──> /generate/[id]/progress
   poll pollProgress (8 s) ──approved >= 1 or completed──> /generate/[id]/results
   poll pollProgress + fetchQuestionsIncremental (5 s)
   edit / regenerate / download (filesAPI)
```

### Coding flow

```
/generate-coding ──createCodingGeneration──> /generate-coding/[id]/progress
   poll fetchCodingGenerationStatus (8 s) ──any question or completed──> /generate-coding/[id]/results
   poll status + fetchCodingQuestionsIncremental (8 s), export JSON
   ──click a question──> /generate-coding/[id]/question/[questionId]
   executeAllTests / executeCode
```

---

## 8. Components Library

### 8.1 UI Components (`src/components/ui/`)

These are the only shared components. The barrel file `index.ts` exports:

```typescript
export { default as Button } from './Button';
export { default as Input } from './Input';
export { Card, CardHeader, CardContent, CardFooter } from './Card';
export { default as Badge } from './Badge';
export { Pagination } from './Pagination';
```

Only `Pagination` is imported by pages (both results pages). The pages build the rest of their UI inline with Tailwind and the component classes from `globals.css` (`btn-primary`, `card`, `input`, ...).

**Button** (`forwardRef`, extends `ButtonHTMLAttributes`)

| Prop | Type | Default |
|------|------|---------|
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'danger'` | `'primary'` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `isLoading` | `boolean` | `false` (shows a spinner and disables the button) |
| `leftIcon`, `rightIcon` | `ReactNode` | none |

**Input** (`forwardRef`, extends `InputHTMLAttributes`): `label?`, `error?` (red border and message), `leftIcon?`, `rightIcon?`.

**Card** (`forwardRef`): `variant?: 'default' | 'hover' | 'glass'`. Also `CardHeader`, `CardContent`, `CardFooter`.

**Badge**: `variant?: 'default' | 'primary' | 'success' | 'warning' | 'error'`, `size?: 'sm' | 'md'`, `className?`.

**Pagination** (`'use client'`)

| Prop | Type | Default |
|------|------|---------|
| `currentPage`, `totalPages`, `totalItems`, `itemsPerPage` | `number` | required |
| `onPageChange` | `(page: number) => void` | required |
| `onItemsPerPageChange` | `(n: number) => void` | none |
| `showItemsPerPage` | `boolean` | `true` |
| `itemsPerPageOptions` | `number[]` | `[5, 10, 20, 50]` |
| `className` | `string` | `''` |

Shows "x-y of n", first/previous/next/last buttons and up to 5 page numbers with ellipses.

---

## 9. Types & Interfaces

### 9.1 Core Types (`src/types/index.ts`)

All shared types live in this one file. Main groups:

**Auth**: `User` (`id`, `email`, `name`, `createdAt`), `AuthState`, `LoginCredentials`, `RegisterCredentials`.

**Educational generation**

```typescript
export type GenerationStatus =
  | 'pending'
  | 'clarifying'
  | 'researching'
  | 'generating'
  | 'completed'
  | 'failed';

export type QuestionType =
  | 'mcq'
  | 'short_answer'
  | 'long_answer'
  | 'true_false'
  | 'fill_blank';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'auto';

export type OutputFormat = 'pdf' | 'docx' | 'json' | 'csv' | 'txt';
```

- `Requirements`: `topic`, `useCase`, `difficultyLevel`, `outputFormats`, `questionsPerFile`, `questionTypes`, `additionalInstructions?`.
- `QuestionStats`: `total`, `approved`, `generating`, `reviewing`, `rejected`, `pending`.
- `Generation`: `id`, `userId`, `status`, `sourceContent`, `requirements`, `extractedTopics`, `progress`, `errorMessage?`, `questionStats?`, `questionCategory?: 'educational' | 'coding'`, `createdAt`, `updatedAt`.
- `GenerationState`, `Pagination` (`page`, `limit`, `total`, `totalPages`).

**Questions**: `QuestionOption` (`text`, `isCorrect`), `Question` (`id`, `generationId`, `content`, `type`, `difficulty`, `concept`, `explanation?`, `options?`, `correctAnswer?`, `isEdited`, `order`, `status?`, timestamps), `QuestionsState`.

**Conversation**: `ConversationMessage` (`role: 'user' | 'assistant'`, `content`, `timestamp`), `ClarificationStatus` (`roundsCompleted`, `aiHasFullContext`, `lastCheckedAt?`), `Conversation`.

**Files and API**: `GeneratedFile`, `ApiResponse<T>`, `PaginatedResponse<T>`.

**UI**: `UIState`.

**Coding (V3)**

```typescript
export type CodingDifficulty = 'Easy' | 'Medium' | 'Hard';
export type ExperienceLevel = 'junior' | 'mid' | 'senior' | 'lead';
export type CodingLanguage = 'python' | 'javascript' | 'java' | 'cpp' | 'c';

export type CodingQuestionStatus =
  | 'pending'
  | 'jd_analyzing'
  | 'researching'
  | 'generating'
  | 'reviewing'
  | 'executing'
  | 'approved'
  | 'rejected'
  | 'regenerating';
```

- `JDRequirements`: `companies`, `targetRole`, `experienceLevel`, `requiredSkills`, `preferredLanguages`, `problemDomains`, `difficultyLevel: CodingDifficulty | 'auto'`, `questionsCount`.
- `TestCase`: `id`, `input`, `expectedOutput`, `description?`, `original_input?`, `original_output?`.
- `LanguageCode`: one string per language (`c`, `cpp`, `java`, `javascript`, `python`).
- `CodingJudgeScore`: `jdAlignment`, `uniqueness`, `problemClarity`, `testCaseQuality`, `solutionCorrectness`, `difficultyMatch`, `overallScore`.
- `CodingQuestion`: `id`, `generationId`, `questionId`, `status`, `currentVersion`, `question_id`, `title`, `difficulty`, `slug`, `topic_tags`, `content`, `constraints`, `testCases`, `starterCode`, `solutionCode`, `inputFormat`, `outputFormat`, `order`, `evaluationHistory[]` (attempt, judge decision and score, feedback, optional `executionResults`), timestamps.
- `CodeExecutionResult`: `language`, `status` (`accepted`, `wrong_answer`, `runtime_error`, `compilation_error`, `time_limit_exceeded`, `skipped`, `pending`), `actualOutput?`, `expectedOutput?`, `error?`, `executionTimeMs?`.
- `V3QuestionStats`, `V3GenerationStatus` (shape of the coding status endpoint).

The `CodingGeneration` interface used by the coding slice is defined in `codingGenerationSlice.ts`, not in `types/index.ts`.

---

## 10. Styling System

### 10.1 Tailwind CSS Setup

Global styles are in `src/styles/globals.css` (imported by `layout.tsx`). It contains:

- `@tailwind base; @tailwind components; @tailwind utilities;` and an `@import` of the Inter font from Google Fonts.
- CSS variables on `:root` and `.dark` (`--background`, `--foreground`, `--primary`, `--secondary`, `--accent`, `--muted`, `--card`, `--card-foreground`, `--border`, `--ring`, `--radius`) as space-separated RGB values.
- Base styles for `*` (border colour), `html` (smooth scroll), `body` (background, text colour, Inter), `::selection` and the WebKit scrollbar.
- Component classes in `@layer components`: `btn`, `btn-primary`, `btn-secondary`, `btn-outline`, `btn-ghost`, `btn-lg`, `btn-sm`, `card`, `card-hover`, `input`, `input-error`, `textarea`, `label`, `badge`, `badge-primary`, `badge-success`, `badge-warning`, `badge-error`, `glass`, `gradient-text`, `gradient-bg`, `glow`.
- Utilities in `@layer utilities`: `animate-in` and `stagger-1` to `stagger-5` (animation delays).

Dark mode uses the `dark:` variant; `next-themes` toggles the `dark` class on `<html>` (default theme: dark).

### 10.2 Utility Functions (`src/lib/utils.ts`)

| Function | Purpose |
|----------|---------|
| `cn(...inputs)` | `twMerge(clsx(inputs))`, used by the UI components |
| `formatDate(dateString)` | `toLocaleDateString('en-US', { year, month: 'short', day, hour, minute })` |
| `truncate(text, maxLength)` | Cut with `...` |
| `getStatusColor(status)` | Tailwind background class per generation status |
| `getDifficultyColor(difficulty)` | Tailwind text class per difficulty |
| `formatBytes(bytes)` | Human-readable size |
| `sleep(ms)`, `debounce(fn, wait)` | Async helpers |

Pages use `formatDate`, `getStatusColor` and `truncate`. The others are currently unused.

### 10.3 Question Count Input (`src/lib/questionCountInput.ts`)

Shared by `/generate` and the review page:

```typescript
export const DEFAULT_QUESTION_COUNT = 10;
export const MIN_QUESTION_COUNT = 1;
export const MAX_QUESTION_COUNT = 100;
```

`clampQuestionCount(value)` clamps to that range. `parseQuestionCountInput(raw, fallback)` parses the text field and returns `fallback` for empty or invalid input, so the field does not snap to 1 while the user is typing.

---

## 11. Quick Reference: Where to Make Changes

### Adding a New Page

1. Create `src/app/<route>/page.tsx` with `'use client'` (all pages are client components).
2. If it needs a signed-in user, dispatch `checkAuth()` on mount and redirect to `/login` when `!isAuthenticated` (copy the pattern from `dashboard/page.tsx`).
3. Add links from the pages that should reach it; there is no shared navbar, each page renders its own header.

### Adding a New Component

1. Shared, generic UI: add it to `src/components/ui/` and export it from `src/components/ui/index.ts`.
2. Page-specific pieces are currently written inline in the page file.

### Adding a New Redux Slice

1. Create `src/store/slices/<name>Slice.ts` with state, thunks and reducers.
2. Register the reducer in `src/store/index.ts`; `RootState` picks it up automatically.
3. Use `useAppDispatch` / `useAppSelector` from `@/store/hooks`.

### Adding a New API Endpoint

1. Add a method to the right module in `src/lib/api.ts`.
2. Add request/response types to `src/types/index.ts`.
3. Add a thunk in the matching slice if the result belongs in global state; otherwise call the API from the page.

### Modifying Authentication Flow

1. Thunks and token storage: `src/store/slices/authSlice.ts`.
2. API calls and the 401 redirect: `src/lib/api.ts` (`authAPI` and the interceptors).
3. Pages: `src/app/login/page.tsx`, `src/app/register/page.tsx`.
4. Guards: per page (section 4.15).

### Modifying the Educational Generation Flow

1. Slice: `src/store/slices/generationSlice.ts` (generation + clarification chat).
2. API: `generationsAPI`, `conversationsAPI`, `filesAPI` in `src/lib/api.ts`.
3. Pages: `src/app/generate/` (polling lives in `progress/page.tsx` and `results/page.tsx`).

### Modifying the Coding Generation Flow

1. Slices: `codingGenerationSlice.ts`, `codingQuestionsSlice.ts`.
2. API: `codingGenerationsAPI`, `codingQuestionsAPI`.
3. Pages: `src/app/generate-coding/`.

### Modifying Question Management

1. Slice: `src/store/slices/questionsSlice.ts` (or `codingQuestionsSlice.ts`).
2. API: `questionsAPI` (or `codingQuestionsAPI`).
3. UI: `src/app/generate/[id]/results/page.tsx` (or the coding results / question pages).

---

## 12. Known Issues

Facts about the current code, listed so they are not mistaken for intended behaviour:

- **`/generate/[id]` always redirects to progress.** It reads `response.data.data.status`, but `GET /generations/:id` returns `{ data: { generation } }`, so the status is `undefined` and the `default` branch (`/progress`) is taken. A finished generation still reaches results via the progress page's redirect.
- **Pagination on `/generations` never shows.** `generationSlice` has a `pagination` field, but `fetchGenerations` never sets it.
- **Review page topic edits are not saved.** `extractedTopics` changes are local only.
- **`/forgot-password` is linked from the login page but has no page.**
- **`/favicon.ico` is linked in the layout, but there is no `public/` directory.**
- **`--toast-bg` / `--toast-text`** used by the Toaster are not defined in CSS.
- **Unused code**: `uiSlice`, `deleteQuestion`, several API methods (6.2), and the `react-markdown` / `react-syntax-highlighter` dependencies.

---

## Environment Variables Reference

```bash
# frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

| Variable | Read in | Default |
|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | `src/lib/api.ts`, `next.config.js` | `http://localhost:5001/api` |

`NODE_ENV` (set by Next.js) controls the logger and Redux DevTools. No other variables are read.

---

## Scripts Reference

| Script | Command | Description |
|--------|---------|-------------|
| `npm run dev` | `next dev` | Development server (port 3000 by default) |
| `npm run build` | `next build` | Production build |
| `npm start` | `next start` | Serve the production build |
| `npm run lint` | `next lint` | See note below |
| `npm run typecheck` | `tsc --noEmit` | Type check; currently passes |
| `npm test` | `jest` | See note below |

Current state:

- **Lint**: there is no ESLint config in `frontend/` (no `.eslintrc*`), so `npm run lint` starts Next.js's interactive ESLint setup prompt instead of linting.
- **Tests**: there are no frontend test files and no Jest config. CI runs `npm test -- --passWithNoTests`.
- **CI**: the frontend workflow (`.github/workflows/frontend.yml`) runs lint, typecheck and tests, then a build. It currently fails on `main`.

---

## File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Pages | `page.tsx` (App Router) | `src/app/generate/page.tsx` |
| Dynamic segments | `[param]` folders | `src/app/generate-coding/[id]/question/[questionId]/page.tsx` |
| Layouts | `layout.tsx` (root only) | `src/app/layout.tsx` |
| Components | PascalCase | `Pagination.tsx` |
| Slices | camelCase with `Slice` suffix | `codingQuestionsSlice.ts` |
| Lib modules | camelCase | `questionCountInput.ts` |
| Types | PascalCase | `Generation`, `CodingQuestion` |
| Utilities | camelCase | `formatDate`, `cn` |
