# Questionify UI redesign

This folder holds the design sample for the new Questionify UI. The components themselves live in
[`frontend/src/design-system`](../../frontend/src/design-system) and are documented in Storybook.

## The direction: Ledger + Workbench

Three directions were explored on a design canvas (private to the project owner):

| Direction | Idea |
| --- | --- |
| A · Ledger | Calm and light: a sidebar, hairline tables, Space Grotesk headings on Geist, one indigo accent |
| B · Workbench | Dark and technical: top navigation, IBM Plex, lime accent, and live pipeline cards that show each agent working |
| C · Classroom | Warm and rounded for teachers: coral and teal, big "start" cards, generations as cards |

**Chosen: A + B.** Ledger's layout and type, with Workbench's live pipeline cards. Workbench's near-black palette
became the dark theme, with its lime marking finished work.

## What changed from the current UI

| Problem in the current UI | Fix in the redesign |
| --- | --- |
| Landing sections render as empty blocks (scroll animations never fire) and gradients are everywhere | Flat surfaces; colour only carries meaning (brand = action and live work, green = done, amber = judging, red = failed) |
| On phones, dashboard rows break: titles truncate, dates wrap one word per line, the progress bar overlaps text | `GenerationTable` becomes a stacked list below 768px |
| Every page has a different header; there's no mobile navigation | One `AppShell`: a sidebar from 1024px, and a top bar, bottom tabs and menu drawer on phones |
| The AI chat shows raw `**markdown**` | `ChatMessage` renders Markdown |
| You can't see what the agents are doing until the run is over | `PipelineCard` and `PipelineStages` show research → generate → judge live |
| Action buttons wrap awkwardly on phones | Sticky bottom action bars (Export, Clarify) with 48px buttons |
| Dark only | Light and dark themes from one set of tokens; axe finds no contrast failures in either theme |

## Screens

Built only from design-system parts, captured from Storybook. Laptop is 1440px wide; mobile is 390px.

| Screen | Laptop | Mobile |
| --- | --- | --- |
| Dashboard | ![](screens/dashboard-laptop.png) | ![](screens/dashboard-mobile.png) |
| New generation (text) | ![](screens/generate-laptop.png) | ![](screens/generate-mobile.png) |
| New generation (coding) | ![](screens/generate-coding-laptop.png) | ![](screens/generate-coding-mobile.png) |
| Clarify (AI chat) | ![](screens/review-laptop.png) | ![](screens/review-mobile.png) |
| Progress (live) | ![](screens/progress-laptop.png) | ![](screens/progress-mobile.png) |
| Results | ![](screens/results-laptop.png) | ![](screens/results-mobile.png) |
| Coding question | ![](screens/coding-question-laptop.png) | ![](screens/coding-question-mobile.png) |
| Sign in | ![](screens/login-laptop.png) | ![](screens/login-mobile.png) |

### Dark theme

| Dashboard | Coding question | Results (mobile) |
| --- | --- | --- |
| ![](screens/dashboard-dark.png) | ![](screens/coding-question-dark.png) | ![](screens/results-mobile-dark.png) |

### Before

The current UI, for comparison, is in [`before/`](before).

## Running Storybook

```bash
cd frontend
npm install
npm run storybook        # http://localhost:6006
npm run build-storybook  # static build in frontend/storybook-static
```

Use the toolbar to switch theme (light/dark) and viewport (Mobile 390, Tablet 820, Laptop 1440, Desktop 1920).
The Accessibility panel runs axe on each story.

## Building the real pages from it

1. The tokens are already imported in `src/app/layout.tsx`, so design-system components work in any page.
2. For each route, start from its template in `src/design-system/templates` (the Storybook "Introduction" page maps
   templates to routes). Keep the markup and swap the sample props for Redux state and API calls.
3. Wire `AppShell`'s `isDark` / `onToggleTheme` to `next-themes`, and `onLogout` to the auth slice.
4. Once every page has moved over, delete `src/components/ui`, the legacy `primary`/`secondary`/`accent`/`dark` colours
   in `tailwind.config.ts`, and the old component classes in `src/styles/globals.css`.

### Note on the Storybook webpack fix

`frontend/.storybook/main.ts` rebuilds Storybook's `DefinePlugin` and `ProvidePlugin` with Next's bundled webpack.
Without that, Next 14.2.0's webpack (5.90) fails with `Cannot read properties of undefined (reading 'tap')`.
The workaround can go once Next is upgraded.
