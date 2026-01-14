# Questionify

An AI-powered technical interview platform that uses rubric-based evaluation to provide fair, consistent feedback to candidates. Think of it as having a structured interviewer who never gets tired, maintains the same standards for everyone, and can actually explain *why* they gave the scores they did.

## What's This About?

Technical interviews are broken. Interviewers have bad days, candidates get nervous, and nobody really knows if the feedback was fair. Questionify tries to fix this by:

- Using multiple AI models (pick what works for you - GPT-4, Claude, Gemini, or run Llama locally if you're cost-conscious)
- Applying actual rubrics instead of vibes-based scoring
- Generating consistent, explainable evaluations
- Giving candidates something useful to learn from

## Project Structure

This is a monorepo with three packages that work together:

```
questionify/
├── frontend/          # Next.js app - what candidates and interviewers see
├── backend/           # Express API - handles interviews, evaluations, auth
├── shared/            # Types, validators, constants - shared between both
├── package.json       # Workspace config
└── docker-compose.yml # MongoDB for local dev
```

**Frontend** is built with Next.js 14, TailwindCSS, and shadcn/ui components. State management with Redux Toolkit because it works and the DevTools are nice.

**Backend** follows a modular monolith pattern. Each feature (auth, evaluation) lives in its own module with clear boundaries. We're not doing microservices yet - that's premature optimization for where we are.

**Shared** has TypeScript types and Zod schemas so we're not defining the same stuff in two places.

## Getting Started

### You'll Need

- Node.js 20+ (we use native fetch, so 18+ works but 20 is better)
- Docker (for MongoDB, unless you have one running already)
- An API key from OpenAI, Anthropic, or Google... OR just run Ollama locally

### Setup

```bash
# Clone and enter
git clone <your-repo-url>
cd questionify

# Copy the env template
cp .env.example .env

# Open .env and configure your AI provider
# Most people start with OpenAI:
# AI_PROVIDER=openai
# OPENAI_API_KEY=sk-...

# Install everything
npm install

# You might need this for the backend to resolve paths correctly
cd backend && npm install tsconfig-paths --save-dev && cd ..

# Fire up MongoDB
docker-compose up -d

# Build the shared package (other packages depend on it)
npm run build:shared

# Now you can run things
npm run dev:frontend   # Opens at http://localhost:3000
npm run dev:backend    # API at http://localhost:4000
```

### If You Want to Use Local Models (No API Costs)

Ollama lets you run open-source models on your machine. Surprisingly good for development and even some production use cases.

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the service
ollama serve

# Grab some models (do this once)
ollama pull llama3.2        # Good general purpose
ollama pull qwen2.5         # Also solid, slightly different style
ollama pull nomic-embed-text # For embeddings

# Update your .env
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.2
```

## Switching AI Providers

One of the design goals was making it easy to swap providers. Your .env controls everything:

```bash
# OpenAI (most common)
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo-preview

# Anthropic Claude (better at following complex instructions, imo)
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Google Gemini (good if you're already in GCP)
AI_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-1.5-pro

# Azure OpenAI (for enterprise/compliance needs)
AI_PROVIDER=azure-openai
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_DEPLOYMENT=your-deployment-name

# Ollama (free, runs locally)
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

You can even use different providers for different things. Want Anthropic for interviews but OpenAI for embeddings? That's possible - check the factory pattern in the codebase.

## Architecture Decisions

A few things I chose deliberately:

**Modular Monolith over Microservices** - We're not at the scale where network boundaries between services make sense. Everything runs in one process, but the code is organized so we *could* split later if needed.

**Factory Pattern for Providers** - Adding a new AI provider means implementing one interface and adding a case to one factory. No shotgun surgery across the codebase.

**Zod for Validation** - TypeScript types are compile-time only. Zod gives us runtime validation that matches our types. One source of truth for what data should look like.

**RTK Query on Frontend** - It handles caching, loading states, and cache invalidation. Writing that by hand is tedious and error-prone.

## What's Working

- [x] User auth (register, login, JWT tokens)
- [x] Basic evaluation endpoints
- [x] Multi-provider AI integration
- [x] Frontend scaffolding (landing, auth, dashboard)

## What's Next

- [ ] Actually conducting interviews (question flow, timing)
- [ ] Recording and transcribing responses
- [ ] Generating detailed evaluations against rubrics
- [ ] Admin panel for creating rubrics
- [ ] Analytics and reporting

## Development

```bash
# Run in dev mode
npm run dev:frontend
npm run dev:backend

# Linting and formatting
npm run lint
npm run format

# Type checking
npm run type-check

# Build everything for production
npm run build
```

## Environment Variables

All the env vars are documented in `.env.example`. The important ones:

| Variable | What It Does |
|----------|--------------|
| `AI_PROVIDER` | Which AI backend to use (openai, anthropic, gemini, ollama, azure-openai, custom) |
| `MONGODB_URI` | Database connection string |
| `JWT_SECRET` | Make this long and random in production |
| `CORS_ORIGIN` | Where your frontend runs |

## Contributing

Found a bug? Want to add something? PRs welcome. Just keep the code style consistent and add tests for anything non-trivial.

## License

MIT - do what you want with it, just don't blame me if something breaks.

---

Built because I was tired of hearing "the interviewer just didn't like me" and having no data to back up or refute that claim.
