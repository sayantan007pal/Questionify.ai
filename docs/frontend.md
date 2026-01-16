# Questionify Frontend - Technical Documentation

> **Version**: 1.0.0  
> **Last Updated**: January 2026  
> **Framework**: Next.js 14 (App Router)  
> **State Management**: Redux Toolkit

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [Configuration & Setup](#3-configuration--setup)
4. [App Router & Pages](#4-app-router--pages)
5. [State Management (Redux)](#5-state-management-redux)
6. [API Client](#6-api-client)
7. [Custom Hooks](#7-custom-hooks)
8. [Components Library](#8-components-library)
9. [Types & Interfaces](#9-types--interfaces)
10. [Styling System](#10-styling-system)
11. [Quick Reference: Where to Make Changes](#11-quick-reference-where-to-make-changes)

---

## 1. Architecture Overview

Questionify Frontend is built with **Next.js 14** using the **App Router** paradigm. It follows a **feature-based architecture** with centralized state management via Redux Toolkit.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser                                                         │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Next.js App Router                                              │
│  ├── Layout (providers, global state)                           │
│  ├── Pages (route-based components)                             │
│  └── Components (reusable UI)                                   │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  State Layer                                                     │
│  ├── Redux Store (global state)                                 │
│  │   ├── authSlice (authentication)                             │
│  │   ├── generationSlice (generations)                          │
│  │   ├── questionsSlice (questions)                             │
│  │   └── uiSlice (UI state)                                     │
│  └── React Query / Local State (server cache)                   │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  API Layer                                                       │
│  ├── Axios Client (interceptors, base config)                   │
│  ├── API Modules (auth, generations, questions, etc.)           │
│  └── Custom Hooks (useRequestPolling, etc.)                     │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Backend API (Express)                                           │
└─────────────────────────────────────────────────────────────────┘
```

### Key Technologies

| Technology | Purpose |
|------------|---------|
| Next.js 14 | React framework with App Router |
| TypeScript | Type safety |
| Redux Toolkit | Global state management |
| Tailwind CSS | Utility-first styling |
| Framer Motion | Animations |
| Axios | HTTP client |
| React Hook Form | Form handling |
| Lucide React | Icons |

---

## 2. Project Structure

```
frontend/src/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout (providers)
│   ├── page.tsx                 # Landing page (/)
│   ├── providers.tsx            # Redux + Theme providers
│   ├── globals.css              # Global styles
│   │
│   ├── generate/                # Generation flow
│   │   ├── page.tsx            # Source input (/generate)
│   │   └── [id]/               # Dynamic routes
│   │       ├── layout.tsx      # Generation layout
│   │       ├── review/
│   │       │   └── page.tsx    # Clarification (/generate/[id]/review)
│   │       ├── progress/
│   │       │   └── page.tsx    # Progress tracking (/generate/[id]/progress)
│   │       └── results/
│   │           └── page.tsx    # Results (/generate/[id]/results)
│   │
│   ├── dashboard/               # User dashboard
│   │   └── page.tsx            # History (/dashboard)
│   │
│   ├── auth/                    # Authentication
│   │   ├── login/
│   │   │   └── page.tsx        # Login (/auth/login)
│   │   └── register/
│   │       └── page.tsx        # Register (/auth/register)
│   │
│   └── api/                     # API routes (if needed)
│
├── components/                   # Reusable components
│   ├── ui/                      # Base UI components
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Select.tsx
│   │   └── ...
│   │
│   ├── v2/                      # V2 Multi-agent components
│   │   ├── PipelineStatus.tsx
│   │   ├── QuestionCard.tsx
│   │   ├── RegenerationModal.tsx
│   │   └── AgentHealthDashboard.tsx
│   │
│   ├── landing/                 # Landing page sections
│   │   ├── Hero.tsx
│   │   ├── Features.tsx
│   │   └── CallToAction.tsx
│   │
│   └── common/                  # Shared components
│       ├── Navbar.tsx
│       ├── Footer.tsx
│       ├── LoadingSpinner.tsx
│       └── ...
│
├── hooks/                        # Custom React hooks
│   ├── useRequestPolling.ts    # V2 status polling
│   ├── useAuth.ts              # Auth helpers
│   └── ...
│
├── lib/                          # Utilities & API client
│   ├── api.ts                  # Axios client & API modules
│   ├── utils.ts                # Helper functions
│   └── constants.ts            # App constants
│
├── store/                        # Redux store
│   ├── index.ts                # Store configuration
│   └── slices/                 # Redux slices
│       ├── authSlice.ts
│       ├── generationSlice.ts
│       ├── questionsSlice.ts
│       └── uiSlice.ts
│
├── types/                        # TypeScript definitions
│   └── index.ts                # All frontend types
│
└── styles/                       # Additional styles
    └── ...
```

---

## 3. Configuration & Setup

### 3.1 Next.js Configuration (`next.config.js`)

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Environment variables exposed to client
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001',
  },
  
  // Image optimization
  images: {
    domains: ['localhost'],
  },
  
  // Redirects
  async redirects() {
    return [
      // Add any redirects here
    ];
  },
};

module.exports = nextConfig;
```

### 3.2 TypeScript Configuration (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### 3.3 Tailwind Configuration (`tailwind.config.ts`)

```typescript
const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: { /* custom primary colors */ },
        secondary: { /* custom secondary colors */ },
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
  ],
};
```

### 3.4 Environment Variables

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:5001/api
NEXT_PUBLIC_APP_NAME=Questionify
NEXT_PUBLIC_ENABLE_V2=true
```

---

## 4. App Router & Pages

### 4.1 Root Layout (`src/app/layout.tsx`)

**Purpose**: Wraps entire application with providers and global layout.

```tsx
// src/app/layout.tsx
import { Providers } from './providers';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Questionify - AI Question Generator',
  description: 'Generate unique assessment questions with AI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

### 4.2 Providers (`src/app/providers.tsx`)

**Purpose**: Sets up Redux, Theme, and Toast providers.

```tsx
// src/app/providers.tsx
'use client';

import { Provider } from 'react-redux';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'react-hot-toast';
import { store } from '@/store';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
        <Toaster position="top-right" />
      </ThemeProvider>
    </Provider>
  );
}
```

### 4.3 Landing Page (`src/app/page.tsx`)

**Purpose**: Marketing landing page with hero, features, and CTA.

```tsx
// src/app/page.tsx
import { Hero } from '@/components/landing/Hero';
import { Features } from '@/components/landing/Features';
import { CallToAction } from '@/components/landing/CallToAction';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow">
        <Hero />
        <Features />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
```

### 4.4 Generate Page (`src/app/generate/page.tsx`)

**Purpose**: Initial source content input and requirements form.

**User Flow**:
1. User enters source content (text, URL, or file upload)
2. User configures requirements (topic, difficulty, question types)
3. System creates generation and redirects to review page

```tsx
// src/app/generate/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch } from '@/store';
import { createGeneration } from '@/store/slices/generationSlice';

export default function GeneratePage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  
  const [sourceContent, setSourceContent] = useState('');
  const [requirements, setRequirements] = useState<Requirements>({
    topic: '',
    useCase: 'academic',
    difficultyLevel: 'auto',
    outputFormats: ['pdf'],
    questionsPerFile: 10,
    questionTypes: ['mcq'],
  });
  
  const handleSubmit = async () => {
    // 1. Create generation via Redux thunk
    const result = await dispatch(createGeneration({
      sourceContent,
      requirements,
    })).unwrap();
    
    // 2. Redirect to review page
    router.push(`/generate/${result.id}/review`);
  };
  
  return (
    <div className="container mx-auto py-8">
      {/* Source Content Section */}
      <section className="mb-8">
        <h2>Source Content</h2>
        <textarea
          value={sourceContent}
          onChange={(e) => setSourceContent(e.target.value)}
          className="w-full h-64 border rounded-lg p-4"
          placeholder="Paste your content here..."
        />
      </section>
      
      {/* Requirements Section */}
      <section className="mb-8">
        <h2>Requirements</h2>
        {/* Topic, UseCase, Difficulty, QuestionTypes selectors */}
      </section>
      
      <button onClick={handleSubmit}>Continue to Review</button>
    </div>
  );
}
```

### 4.5 Review Page (`src/app/generate/[id]/review/page.tsx`)

**Purpose**: Clarification chat with AI + final requirements confirmation.

**User Flow**:
1. AI asks clarification questions
2. User responds in chat
3. After 2+ rounds OR AI has full context, start generation button enables
4. User clicks start → redirects to progress page

```tsx
// src/app/generate/[id]/review/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store';
import { 
  fetchGeneration, 
  sendClarificationMessage, 
  startGeneration 
} from '@/store/slices/generationSlice';

export default function ReviewPage() {
  const { id } = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  const { currentGeneration, clarificationStatus, loading } = useAppSelector(
    (state) => state.generation
  );
  
  const [message, setMessage] = useState('');
  const [conversation, setConversation] = useState<Message[]>([]);
  
  // Load generation data on mount
  useEffect(() => {
    dispatch(fetchGeneration(id as string));
    loadConversation();
  }, [id]);
  
  const handleSendMessage = async () => {
    if (!message.trim()) return;
    
    // Optimistic update
    setConversation(prev => [...prev, { role: 'user', content: message }]);
    
    // Send to API
    const result = await dispatch(sendClarificationMessage({ 
      generationId: id, 
      message 
    })).unwrap();
    
    // Add AI response
    setConversation(prev => [...prev, { role: 'assistant', content: result.response }]);
    setMessage('');
  };
  
  const handleStartGeneration = async () => {
    const result = await dispatch(startGeneration(id as string)).unwrap();
    
    // V2 flow returns requestId
    if (result.mode === 'v2-multi-agent') {
      router.push(`/generate/${id}/progress?requestId=${result.requestId}`);
    } else {
      router.push(`/generate/${id}/progress`);
    }
  };
  
  const canStart = clarificationStatus?.aiHasFullContext || 
                   (clarificationStatus?.roundsCompleted ?? 0) >= 2;
  
  return (
    <div className="container mx-auto py-8 grid grid-cols-3 gap-8">
      {/* Clarification Chat */}
      <div className="col-span-2">
        <h2>Clarification Chat</h2>
        
        {/* Messages */}
        <div className="h-96 overflow-y-auto border rounded-lg p-4 mb-4">
          {conversation.map((msg, i) => (
            <div key={i} className={`mb-4 ${msg.role === 'user' ? 'text-right' : ''}`}>
              <div className={`inline-block p-3 rounded-lg ${
                msg.role === 'user' ? 'bg-blue-500 text-white' : 'bg-gray-100'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
        </div>
        
        {/* Input */}
        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 border rounded-lg p-2"
            placeholder="Type your response..."
          />
          <button onClick={handleSendMessage}>Send</button>
        </div>
      </div>
      
      {/* Requirements Summary */}
      <div className="col-span-1">
        <h2>Requirements</h2>
        {/* Display current requirements */}
        
        <button 
          onClick={handleStartGeneration}
          disabled={!canStart}
          className={`mt-4 w-full py-3 rounded-lg ${
            canStart ? 'bg-green-500' : 'bg-gray-300'
          }`}
        >
          {canStart ? 'Start Generation' : 'Complete Clarification First'}
        </button>
      </div>
    </div>
  );
}
```

### 4.6 Progress Page (`src/app/generate/[id]/progress/page.tsx`)

**Purpose**: Real-time progress tracking with V2 multi-agent support.

**Key Features**:
- Polls request status via `useRequestPolling` hook
- Shows stage progress (clarification → research → generation → review)
- Live updates on approved/rejected/stuck questions
- Auto-redirects to results on completion

```tsx
// src/app/generate/[id]/progress/page.tsx
'use client';

import { useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useRequestPolling } from '@/hooks/useRequestPolling';
import { PipelineStatus } from '@/components/v2/PipelineStatus';

export default function ProgressPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const requestId = searchParams.get('requestId');
  
  // V2 Multi-Agent Polling
  const { 
    data: requestStatus, 
    isLoading, 
    error 
  } = useRequestPolling(requestId, {
    enabled: !!requestId,
    pollingInterval: 3000,
    onComplete: () => router.push(`/generate/${id}/results`),
  });
  
  // V1 Fallback (simple progress polling)
  useEffect(() => {
    if (!requestId) {
      // Poll V1 endpoint
      const interval = setInterval(async () => {
        const response = await fetch(`/api/generations/${id}/progress`);
        const data = await response.json();
        if (data.status === 'completed') {
          router.push(`/generate/${id}/results`);
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [requestId, id]);
  
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorDisplay error={error} />;
  
  return (
    <div className="container mx-auto py-8">
      <h1>Generation Progress</h1>
      
      {/* V2 Pipeline Status Component */}
      {requestId && requestStatus && (
        <PipelineStatus 
          requestId={requestId}
          status={requestStatus}
        />
      )}
      
      {/* Question Stats */}
      <div className="grid grid-cols-4 gap-4 mt-8">
        <StatCard 
          title="Total Expected" 
          value={requestStatus?.totalQuestions ?? 0} 
        />
        <StatCard 
          title="Approved" 
          value={requestStatus?.approvedQuestions ?? 0}
          color="green"
        />
        <StatCard 
          title="In Review" 
          value={requestStatus?.stages?.review?.totalReceived ?? 0}
          color="yellow"
        />
        <StatCard 
          title="Rejected (Retrying)" 
          value={requestStatus?.rejectedQuestions ?? 0}
          color="red"
        />
      </div>
    </div>
  );
}
```

### 4.7 Results Page (`src/app/generate/[id]/results/page.tsx`)

**Purpose**: Display generated questions and file download options.

```tsx
// src/app/generate/[id]/results/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchQuestions } from '@/store/slices/questionsSlice';
import { QuestionCard } from '@/components/v2/QuestionCard';
import { filesAPI } from '@/lib/api';

export default function ResultsPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  
  const { questions, loading } = useAppSelector((state) => state.questions);
  const [files, setFiles] = useState<GeneratedFile[]>([]);
  
  useEffect(() => {
    dispatch(fetchQuestions(id as string));
    loadFiles();
  }, [id]);
  
  const loadFiles = async () => {
    const response = await filesAPI.getByGeneration(id as string);
    setFiles(response.data);
  };
  
  const handleGenerateFiles = async (formats: OutputFormat[]) => {
    const response = await filesAPI.generate(id as string, { formats });
    setFiles(response.data.files);
  };
  
  const handleDownload = async (fileId: string) => {
    const response = await filesAPI.getDownloadUrl(fileId);
    window.open(response.data.downloadUrl, '_blank');
  };
  
  return (
    <div className="container mx-auto py-8">
      <h1>Generated Questions</h1>
      
      {/* File Generation & Download */}
      <section className="mb-8 p-4 bg-gray-50 rounded-lg">
        <h2>Export Options</h2>
        <div className="flex gap-2 mb-4">
          {['pdf', 'docx', 'json', 'csv', 'txt'].map(format => (
            <button 
              key={format}
              onClick={() => handleGenerateFiles([format])}
            >
              Generate {format.toUpperCase()}
            </button>
          ))}
        </div>
        
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map(file => (
              <div key={file.id} className="flex justify-between items-center">
                <span>{file.fileName}</span>
                <button onClick={() => handleDownload(file.id)}>Download</button>
              </div>
            ))}
          </div>
        )}
      </section>
      
      {/* Questions List */}
      <section>
        <h2>Questions ({questions.length})</h2>
        <div className="space-y-4">
          {questions.map((question, index) => (
            <QuestionCard 
              key={question.id}
              question={question}
              index={index + 1}
              onRegenerate={() => handleRegenerate(question.id)}
              onEdit={(updates) => handleEdit(question.id, updates)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
```

### 4.8 Dashboard Page (`src/app/dashboard/page.tsx`)

**Purpose**: User's generation history with filtering and actions.

```tsx
// src/app/dashboard/page.tsx
'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchGenerations, deleteGeneration } from '@/store/slices/generationSlice';
import Link from 'next/link';

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const { generations, loading, pagination } = useAppSelector(
    (state) => state.generation
  );
  
  useEffect(() => {
    dispatch(fetchGenerations({ page: 1, limit: 10 }));
  }, []);
  
  const handleDelete = async (id: string) => {
    if (confirm('Are you sure?')) {
      await dispatch(deleteGeneration(id));
    }
  };
  
  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-8">
        <h1>My Generations</h1>
        <Link href="/generate" className="btn btn-primary">
          New Generation
        </Link>
      </div>
      
      <div className="space-y-4">
        {generations.map(gen => (
          <div key={gen.id} className="p-4 border rounded-lg flex justify-between">
            <div>
              <h3>{gen.requirements?.topic || 'Untitled'}</h3>
              <p className="text-sm text-gray-500">
                Status: {gen.status} | Progress: {gen.progress}%
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/generate/${gen.id}/results`}>View</Link>
              <button onClick={() => handleDelete(gen.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      
      {/* Pagination */}
      <div className="mt-8 flex justify-center gap-2">
        {/* Pagination controls */}
      </div>
    </div>
  );
}
```

### 4.9 Auth Pages

**Login (`src/app/auth/login/page.tsx`)**:
```tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch } from '@/store';
import { login } from '@/store/slices/authSlice';

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [formData, setFormData] = useState({ email: '', password: '' });
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(login(formData)).unwrap();
    router.push('/dashboard');
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <form onSubmit={handleSubmit} className="w-96 p-8 bg-white rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-6">Login</h1>
        {/* Email & Password inputs */}
        <button type="submit" className="w-full">Login</button>
      </form>
    </div>
  );
}
```

---

## 5. State Management (Redux)

### 5.1 Store Configuration (`src/store/index.ts`)

```typescript
// src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import generationReducer from './slices/generationSlice';
import questionsReducer from './slices/questionsSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    generation: generationReducer,
    questions: questionsReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,  // Allow non-serializable values
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

### 5.2 Auth Slice (`src/store/slices/authSlice.ts`)

**State Structure**:
```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
```

**Thunks**:

| Thunk | Description |
|-------|-------------|
| `login(credentials)` | Authenticate user, store token |
| `register(userData)` | Create account, auto-login |
| `logout()` | Clear auth state |
| `checkAuth()` | Verify token, fetch user |
| `updatePassword(data)` | Change password |

```typescript
// Login thunk
export const login = createAsyncThunk(
  'auth/login',
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const response = await authAPI.login(credentials);
      
      // Store token in localStorage
      localStorage.setItem('token', response.data.token);
      
      return response.data;  // { user, token }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Login failed');
    }
  }
);

// Slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});
```

### 5.3 Generation Slice (`src/store/slices/generationSlice.ts`)

**State Structure**:
```typescript
interface GenerationState {
  generations: Generation[];
  currentGeneration: Generation | null;
  clarificationStatus: ClarificationStatus | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

**Thunks**:

| Thunk | Description |
|-------|-------------|
| `fetchGenerations(params)` | Paginated list |
| `fetchGeneration(id)` | Get single generation |
| `createGeneration(data)` | Create new generation |
| `updateRequirements(id, data)` | Update requirements |
| `startGeneration(id)` | Start question generation |
| `deleteGeneration(id)` | Delete generation |
| `sendClarificationMessage(data)` | Send chat message |
| `startClarification(id)` | Start clarification |

```typescript
// Start generation thunk
export const startGeneration = createAsyncThunk(
  'generation/start',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await generationsAPI.start(id);
      return response.data;  // { generationId, requestId?, mode }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to start');
    }
  }
);
```

### 5.4 Questions Slice (`src/store/slices/questionsSlice.ts`)

**State Structure**:
```typescript
interface QuestionsState {
  questions: Question[];
  currentQuestion: Question | null;
  loading: boolean;
  error: string | null;
}
```

**Thunks**:

| Thunk | Description |
|-------|-------------|
| `fetchQuestions(generationId)` | Get all questions for generation |
| `updateQuestion(id, data)` | Update question content |
| `regenerateQuestion(id)` | AI regenerate single question |
| `bulkRegenerate(generationId, ids)` | Regenerate multiple |
| `deleteQuestion(id)` | Delete question |

```typescript
// Regenerate question thunk
export const regenerateQuestion = createAsyncThunk(
  'questions/regenerate',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await questionsAPI.regenerate(id);
      return response.data.question;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Regeneration failed');
    }
  }
);
```

### 5.5 UI Slice (`src/store/slices/uiSlice.ts`)

**State Structure**:
```typescript
interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  notifications: Notification[];
  modals: {
    regeneration: boolean;
    confirmation: boolean;
    // ...
  };
}
```

---

## 6. API Client

### 6.1 Axios Configuration (`src/lib/api.ts`)

```typescript
// src/lib/api.ts
import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Create Axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,  // 60 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired - clear and redirect
      localStorage.removeItem('token');
      window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 6.2 API Modules

**Auth API**:
```typescript
export const authAPI = {
  register: (data: RegisterData) => api.post('/auth/register', data),
  login: (data: LoginData) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updatePassword: (data: PasswordData) => api.put('/auth/password', data),
};
```

**Generations API**:
```typescript
export const generationsAPI = {
  create: (data: CreateGenerationData) => api.post('/generations', data),
  list: (params?: PaginationParams) => api.get('/generations', { params }),
  get: (id: string) => api.get(`/generations/${id}`),
  update: (id: string, data: UpdateData) => api.put(`/generations/${id}`, data),
  delete: (id: string) => api.delete(`/generations/${id}`),
  getProgress: (id: string) => api.get(`/generations/${id}/progress`),
  start: (id: string) => api.post(`/generations/${id}/start`),
  updateRequirements: (id: string, data: Requirements) => 
    api.put(`/generations/${id}/requirements`, data),
};
```

**Questions API**:
```typescript
export const questionsAPI = {
  getByGeneration: (generationId: string) => 
    api.get(`/questions/generation/${generationId}`),
  get: (id: string) => api.get(`/questions/${id}`),
  update: (id: string, data: UpdateQuestionData) => api.put(`/questions/${id}`, data),
  regenerate: (id: string, feedback?: string) => 
    api.post(`/questions/${id}/regenerate`, { feedback }),
  bulkRegenerate: (generationId: string, questionIds: string[]) =>
    api.post(`/questions/generation/${generationId}/regenerate`, { questionIds }),
  delete: (id: string) => api.delete(`/questions/${id}`),
};
```

**Conversations API**:
```typescript
export const conversationsAPI = {
  get: (generationId: string) => api.get(`/conversations/${generationId}`),
  getStatus: (generationId: string) => 
    api.get(`/conversations/${generationId}/status`),
  start: (generationId: string) => 
    api.post(`/conversations/${generationId}/start`),
  sendMessage: (generationId: string, message: string) =>
    api.post(`/conversations/${generationId}/message`, { message }),
  clear: (generationId: string) => 
    api.delete(`/conversations/${generationId}`),
};
```

**Files API**:
```typescript
export const filesAPI = {
  generate: (generationId: string, options: FileOptions) =>
    api.post('/files/generate', { generationId, ...options }),
  getByGeneration: (generationId: string) =>
    api.get(`/files/generation/${generationId}`),
  getDownloadUrl: (fileId: string) =>
    api.get(`/files/${fileId}/download`),
  stream: (fileId: string) =>
    api.get(`/files/${fileId}/stream`, { responseType: 'blob' }),
  delete: (fileId: string) => api.delete(`/files/${fileId}`),
};
```

**V2 Requests API** (Multi-Agent):
```typescript
export const requestsAPI = {
  start: (generationId: string) => 
    api.post(`/requests/${generationId}/start`),
  getStatus: (requestId: string) => 
    api.get(`/requests/${requestId}/status`),
  getQuestions: (requestId: string, approved?: boolean) =>
    api.get(`/requests/${requestId}/questions`, { 
      params: { approved } 
    }),
  editQuestion: (questionId: string, data: EditData) =>
    api.put(`/requests/questions/${questionId}/edit`, data),
  regenerateQuestion: (questionId: string, feedback?: string) =>
    api.post(`/requests/questions/${questionId}/regenerate`, { feedback }),
  bulkRegenerate: (questionIds: string[], feedback?: string) =>
    api.post('/requests/questions/bulk-regenerate', { questionIds, feedback }),
  getAgentHealth: () => api.get('/requests/agents/health'),
};
```

---

## 7. Custom Hooks

### 7.1 useRequestPolling (`src/hooks/useRequestPolling.ts`)

**Purpose**: Polls V2 request status with configurable interval and callbacks.

```typescript
// src/hooks/useRequestPolling.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { requestsAPI } from '@/lib/api';

interface UseRequestPollingOptions {
  enabled?: boolean;
  pollingInterval?: number;
  onComplete?: (data: RequestStatus) => void;
  onError?: (error: Error) => void;
}

interface UseRequestPollingReturn {
  data: RequestStatus | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  stop: () => void;
}

export function useRequestPolling(
  requestId: string | null,
  options: UseRequestPollingOptions = {}
): UseRequestPollingReturn {
  const {
    enabled = true,
    pollingInterval = 3000,
    onComplete,
    onError,
  } = options;
  
  const [data, setData] = useState<RequestStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPollingRef = useRef(false);
  
  const fetchStatus = useCallback(async () => {
    if (!requestId || isPollingRef.current) return;
    
    isPollingRef.current = true;
    setIsLoading(true);
    
    try {
      const response = await requestsAPI.getStatus(requestId);
      const status = response.data.data;
      
      setData(status);
      setError(null);
      
      // Check if complete
      if (status.status === 'complete' || status.status === 'failed') {
        stop();
        onComplete?.(status);
      }
    } catch (err) {
      setError(err as Error);
      onError?.(err as Error);
    } finally {
      setIsLoading(false);
      isPollingRef.current = false;
    }
  }, [requestId, onComplete, onError]);
  
  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);
  
  // Start polling
  useEffect(() => {
    if (!enabled || !requestId) return;
    
    // Initial fetch
    fetchStatus();
    
    // Set up interval
    intervalRef.current = setInterval(fetchStatus, pollingInterval);
    
    return () => stop();
  }, [enabled, requestId, pollingInterval, fetchStatus, stop]);
  
  return {
    data,
    isLoading,
    error,
    refetch: fetchStatus,
    stop,
  };
}
```

**Usage**:
```tsx
const { data, isLoading, stop } = useRequestPolling(requestId, {
  pollingInterval: 3000,
  onComplete: () => router.push(`/generate/${id}/results`),
});
```

### 7.2 useAuth Hook

```typescript
// src/hooks/useAuth.ts
import { useAppSelector, useAppDispatch } from '@/store';
import { login, logout, checkAuth } from '@/store/slices/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, error } = useAppSelector(
    (state) => state.auth
  );
  
  return {
    user,
    isAuthenticated,
    loading,
    error,
    login: (credentials: LoginCredentials) => dispatch(login(credentials)),
    logout: () => dispatch(logout()),
    checkAuth: () => dispatch(checkAuth()),
  };
}
```

---

## 8. Components Library

### 8.1 UI Components (`src/components/ui/`)

**Button Component**:
```tsx
// src/components/ui/Button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  children,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300',
    outline: 'border-2 border-blue-600 text-blue-600 hover:bg-blue-50',
    ghost: 'text-gray-600 hover:bg-gray-100',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  };
  
  return (
    <button
      className={cn(
        'rounded-lg font-medium transition-colors',
        variantClasses[variant],
        sizeClasses[size],
        loading && 'opacity-70 cursor-not-allowed',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner className="mr-2" />}
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  );
}
```

**Card Component**:
```tsx
// src/components/ui/Card.tsx
interface CardProps {
  title?: string;
  description?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Card({ title, description, footer, children, className }: CardProps) {
  return (
    <div className={cn('bg-white rounded-xl shadow-sm border', className)}>
      {(title || description) && (
        <div className="p-4 border-b">
          {title && <h3 className="font-semibold">{title}</h3>}
          {description && <p className="text-sm text-gray-500">{description}</p>}
        </div>
      )}
      <div className="p-4">{children}</div>
      {footer && <div className="p-4 border-t bg-gray-50">{footer}</div>}
    </div>
  );
}
```

**Badge Component**:
```tsx
// src/components/ui/Badge.tsx
interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  children: React.ReactNode;
}

export function Badge({ variant = 'default', children }: BadgeProps) {
  const variants = {
    default: 'bg-gray-100 text-gray-800',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    error: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
  };
  
  return (
    <span className={cn('px-2 py-1 text-xs font-medium rounded-full', variants[variant])}>
      {children}
    </span>
  );
}
```

### 8.2 V2 Components (`src/components/v2/`)

**PipelineStatus Component**:
```tsx
// src/components/v2/PipelineStatus.tsx
interface PipelineStatusProps {
  requestId: string;
  status: RequestStatus;
}

export function PipelineStatus({ requestId, status }: PipelineStatusProps) {
  const stages = [
    { key: 'clarification', label: 'Clarification', icon: MessageCircle },
    { key: 'research', label: 'Research', icon: Search },
    { key: 'generation', label: 'Generation', icon: Sparkles },
    { key: 'review', label: 'Review', icon: CheckCircle },
  ];
  
  const getStageStatus = (stageKey: string) => {
    const stageData = status.stages?.[stageKey];
    if (!stageData) return 'pending';
    return stageData.status;  // 'pending' | 'in-progress' | 'complete' | 'failed'
  };
  
  return (
    <div className="flex justify-between items-center">
      {stages.map((stage, index) => {
        const stageStatus = getStageStatus(stage.key);
        const Icon = stage.icon;
        
        return (
          <div key={stage.key} className="flex items-center">
            {/* Stage circle */}
            <div className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center',
              stageStatus === 'complete' && 'bg-green-500 text-white',
              stageStatus === 'in-progress' && 'bg-blue-500 text-white animate-pulse',
              stageStatus === 'pending' && 'bg-gray-200 text-gray-400',
              stageStatus === 'failed' && 'bg-red-500 text-white',
            )}>
              <Icon size={24} />
            </div>
            
            {/* Connector line */}
            {index < stages.length - 1 && (
              <div className={cn(
                'h-1 w-16 mx-2',
                getStageStatus(stages[index + 1].key) !== 'pending'
                  ? 'bg-green-500'
                  : 'bg-gray-200'
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}
```

**QuestionCard Component**:
```tsx
// src/components/v2/QuestionCard.tsx
interface QuestionCardProps {
  question: Question;
  index: number;
  onRegenerate?: () => void;
  onEdit?: (updates: Partial<Question>) => void;
  onDelete?: () => void;
}

export function QuestionCard({
  question,
  index,
  onRegenerate,
  onEdit,
  onDelete,
}: QuestionCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(question.content);
  
  const statusBadgeVariant = {
    approved: 'success',
    rejected: 'error',
    reviewing: 'warning',
    generating: 'info',
    pending: 'default',
  }[question.status] as 'success' | 'error' | 'warning' | 'info' | 'default';
  
  return (
    <Card className="relative">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2">
          <span className="font-bold text-lg">Q{index}</span>
          <Badge variant={statusBadgeVariant}>
            {question.status}
          </Badge>
          <Badge>{question.type}</Badge>
          <Badge>{question.difficulty}</Badge>
        </div>
        
        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
            <Edit size={16} />
          </Button>
          <Button variant="ghost" size="sm" onClick={onRegenerate}>
            <RefreshCw size={16} />
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 size={16} />
          </Button>
        </div>
      </div>
      
      {/* Content */}
      {isEditing ? (
        <div>
          <textarea
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
            className="w-full p-2 border rounded"
            rows={4}
          />
          <div className="flex gap-2 mt-2">
            <Button onClick={() => {
              onEdit?.({ content: editedContent });
              setIsEditing(false);
            }}>
              Save
            </Button>
            <Button variant="ghost" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-gray-800">{question.content}</p>
      )}
      
      {/* MCQ Options */}
      {question.type === 'mcq' && question.options && (
        <div className="mt-4 space-y-2">
          {question.options.map((opt, i) => (
            <div 
              key={i}
              className={cn(
                'p-2 rounded border',
                opt.isCorrect && 'border-green-500 bg-green-50'
              )}
            >
              <span className="font-medium mr-2">{String.fromCharCode(65 + i)}.</span>
              {opt.text}
            </div>
          ))}
        </div>
      )}
      
      {/* Explanation */}
      {question.explanation && (
        <div className="mt-4 p-3 bg-blue-50 rounded">
          <p className="text-sm font-medium text-blue-800">Explanation:</p>
          <p className="text-sm text-blue-700">{question.explanation}</p>
        </div>
      )}
      
      {/* Version info */}
      <div className="mt-4 text-xs text-gray-400">
        Version {question.currentVersion || 1}
        {question.evaluationHistory?.length > 0 && (
          <span> | {question.evaluationHistory.length} evaluations</span>
        )}
      </div>
    </Card>
  );
}
```

**RegenerationModal Component**:
```tsx
// src/components/v2/RegenerationModal.tsx
interface RegenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (feedback: string) => void;
  question: Question;
}

export function RegenerationModal({
  isOpen,
  onClose,
  onConfirm,
  question,
}: RegenerationModalProps) {
  const [feedback, setFeedback] = useState('');
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4">
        <h2 className="text-xl font-semibold mb-4">Regenerate Question</h2>
        
        <div className="mb-4 p-3 bg-gray-50 rounded">
          <p className="text-sm text-gray-500">Current question:</p>
          <p>{question.content}</p>
        </div>
        
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Feedback (optional)
          </label>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full p-3 border rounded-lg"
            rows={3}
            placeholder="Provide specific guidance for regeneration..."
          />
        </div>
        
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onConfirm(feedback)}>Regenerate</Button>
        </div>
      </div>
    </div>
  );
}
```

---

## 9. Types & Interfaces

### 9.1 Core Types (`src/types/index.ts`)

```typescript
// src/types/index.ts

// ==================== User & Auth ====================
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  name: string;
  password: string;
}

// ==================== Generation ====================
export type GenerationStatus = 
  | 'pending' 
  | 'clarifying' 
  | 'researching' 
  | 'generating' 
  | 'completed' 
  | 'failed';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'auto';
export type QuestionType = 'mcq' | 'short_answer' | 'long_answer' | 'true_false' | 'fill_blank';
export type OutputFormat = 'pdf' | 'docx' | 'json' | 'csv' | 'txt';

export interface Requirements {
  topic: string;
  useCase: string;
  difficultyLevel: DifficultyLevel;
  outputFormats: OutputFormat[];
  questionsPerFile: number;
  questionTypes: QuestionType[];
  additionalInstructions?: string;
}

export interface Generation {
  id: string;
  userId: string;
  status: GenerationStatus;
  sourceContent: string;
  requirements: Requirements;
  extractedTopics: string[];
  progress: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Question ====================
export type V2QuestionStatus = 
  | 'pending' 
  | 'generating' 
  | 'reviewing' 
  | 'approved' 
  | 'rejected';

export interface QuestionOption {
  text: string;
  isCorrect: boolean;
}

export interface EvaluationEntry {
  timestamp: string;
  scores: Record<string, number>;
  overallScore: number;
  passed: boolean;
  feedback: string;
  attemptNumber: number;
}

export interface UserEdit {
  timestamp: string;
  field: string;
  oldValue: string;
  newValue: string;
  userId: string;
}

export interface Question {
  id: string;
  generationId: string;
  requestId?: string;
  questionId?: string;
  status: V2QuestionStatus;
  currentVersion: number;
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: QuestionOption[];
  correctAnswer?: string;
  isEdited: boolean;
  order: number;
  evaluationHistory?: EvaluationEntry[];
  userEdits?: UserEdit[];
  createdAt: string;
  updatedAt: string;
}

// ==================== Conversation ====================
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export interface ClarificationStatus {
  roundsCompleted: number;
  aiHasFullContext: boolean;
  lastCheckedAt?: string;
}

export interface Conversation {
  id: string;
  generationId: string;
  messages: Message[];
  clarificationStatus: ClarificationStatus;
  createdAt: string;
  updatedAt: string;
}

// ==================== V2 Request Tracking ====================
export type V2RequestStatus = 
  | 'pending' 
  | 'researching' 
  | 'generating' 
  | 'reviewing' 
  | 'complete' 
  | 'failed';

export type StageStatus = 'pending' | 'in-progress' | 'complete' | 'failed';

export interface StageInfo {
  status: StageStatus;
  startedAt?: string;
  completedAt?: string;
  [key: string]: any;  // Additional stage-specific fields
}

export interface RequestTracking {
  requestId: string;
  userId: string;
  generationId: string;
  status: V2RequestStatus;
  totalQuestions: number;
  approvedQuestions: number;
  rejectedQuestions: number;
  stuckQuestions: number;
  stages: {
    clarification: StageInfo;
    research: StageInfo;
    generation: StageInfo;
    review: StageInfo;
  };
  createdAt: string;
  updatedAt: string;
}

// ==================== Files ====================
export interface GeneratedFile {
  id: string;
  generationId: string;
  format: OutputFormat;
  fileName: string;
  fileSize: number;
  s3Key: string;
  downloadUrl?: string;
  expiresAt?: string;
  createdAt: string;
}

// ==================== API Response ====================
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ==================== Pagination ====================
export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}
```

---

## 10. Styling System

### 10.1 Tailwind CSS Setup

**Global Styles** (`src/app/globals.css`):
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    scroll-behavior: smooth;
  }
  
  body {
    @apply bg-gray-50 text-gray-900;
  }
}

@layer components {
  .btn {
    @apply px-4 py-2 rounded-lg font-medium transition-colors;
  }
  
  .btn-primary {
    @apply bg-blue-600 text-white hover:bg-blue-700;
  }
  
  .input {
    @apply w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent;
  }
  
  .card {
    @apply bg-white rounded-xl shadow-sm border p-6;
  }
}

@layer utilities {
  .text-gradient {
    @apply bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600;
  }
}
```

### 10.2 Utility Function (`src/lib/utils.ts`)

```typescript
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}
```

---

## 11. Quick Reference: Where to Make Changes

### Adding a New Page

1. **Create page file** in `src/app/[route]/page.tsx`
2. **Add layout** if needed in `src/app/[route]/layout.tsx`
3. **Add route guards** if authentication required
4. **Update navigation** in Navbar component

### Adding a New Component

1. **UI Component**: Create in `src/components/ui/`
2. **Feature Component**: Create in appropriate feature folder
3. **V2 Component**: Create in `src/components/v2/`
4. **Export** in barrel file if exists

### Adding a New Redux Slice

1. **Create slice** in `src/store/slices/newSlice.ts`
2. **Define state interface**
3. **Create thunks** for async operations
4. **Add reducers** for sync state changes
5. **Register** in `src/store/index.ts`
6. **Add types** to RootState

### Adding a New API Endpoint

1. **Add function** in `src/lib/api.ts` under appropriate module
2. **Add types** for request/response in `src/types/index.ts`
3. **Create thunk** if using Redux
4. **Add hook** if needed for specialized logic

### Adding a New Hook

1. **Create hook** in `src/hooks/useNewHook.ts`
2. **Define types** for parameters and return
3. **Export** in `src/hooks/index.ts` if exists

### Modifying Authentication Flow

1. **Auth slice**: `src/store/slices/authSlice.ts`
2. **API calls**: `src/lib/api.ts` → `authAPI`
3. **Auth pages**: `src/app/auth/`
4. **Protected routes**: Add auth check in page components

### Modifying Generation Flow

1. **Generation slice**: `src/store/slices/generationSlice.ts`
2. **API calls**: `src/lib/api.ts` → `generationsAPI`
3. **Pages**: `src/app/generate/`
4. **V2 polling**: `src/hooks/useRequestPolling.ts`

### Modifying Question Management

1. **Questions slice**: `src/store/slices/questionsSlice.ts`
2. **API calls**: `src/lib/api.ts` → `questionsAPI` / `requestsAPI`
3. **Components**: `src/components/v2/QuestionCard.tsx`

---

## Environment Variables Reference

```bash
# .env.local

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5001/api

# App Settings
NEXT_PUBLIC_APP_NAME=Questionify
NEXT_PUBLIC_APP_VERSION=1.0.0

# Feature Flags
NEXT_PUBLIC_ENABLE_V2=true
NEXT_PUBLIC_ENABLE_ANALYTICS=false

# External Services (if any client-side integrations)
NEXT_PUBLIC_SENTRY_DSN=
NEXT_PUBLIC_GA_ID=
```

---

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (port 3000) |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check without building |

---

## File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Pages | `page.tsx` (App Router) | `src/app/generate/page.tsx` |
| Layouts | `layout.tsx` | `src/app/layout.tsx` |
| Components | PascalCase | `QuestionCard.tsx` |
| Hooks | camelCase with `use` prefix | `useRequestPolling.ts` |
| Slices | camelCase with `Slice` suffix | `generationSlice.ts` |
| Types | PascalCase | `Generation`, `Question` |
| Utilities | camelCase | `formatDate`, `cn` |

---

*This documentation is maintained by the Questionify technical team. For questions, refer to the codebase or contact the frontend architecture team.*
