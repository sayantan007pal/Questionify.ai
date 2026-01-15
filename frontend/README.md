# Questionify Frontend

Modern, responsive Next.js frontend for the Questionify AI-powered question generation platform.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **State Management**: Redux Toolkit
- **UI Components**: Custom component library
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **HTTP Client**: Axios

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── (auth)/          # Auth routes (login, register)
│   ├── dashboard/       # Dashboard page
│   ├── generate/        # Generation flow pages
│   ├── layout.tsx       # Root layout
│   ├── page.tsx         # Landing page
│   └── providers.tsx    # Global providers
├── components/          # React components
│   └── ui/             # Reusable UI components
├── lib/                # Utilities and API client
│   ├── api.ts          # Axios API client
│   └── utils.ts        # Helper functions
├── store/              # Redux store
│   ├── slices/         # Redux slices
│   ├── hooks.ts        # Typed hooks
│   └── index.ts        # Store configuration
├── styles/             # Global styles
│   └── globals.css     # Tailwind + custom styles
└── types/              # TypeScript types
    └── index.ts        # Shared type definitions
```

## Features

- 🌓 Dark/Light mode with system preference detection
- 🎨 Premium UI with animations and glassmorphism
- 📱 Fully responsive design
- 🔐 JWT-based authentication
- 📊 Real-time generation progress tracking
- 💬 AI chat for clarification
- 📥 Multi-format file downloads

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run tests |
