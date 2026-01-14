# Questionify.ai

An AI-powered question generation platform that uses agentic workflows to create high-quality educational content. Think of it as having a knowledgeable assistant who can research topics, understand your requirements, and generate comprehensive question banks with consistent quality.

## What's This About?

Creating quality educational assessments is time-consuming. Educators spend countless hours writing questions, ensuring variety, and maintaining consistent difficulty levels. Questionify.ai solves this by:

- Using multiple AI models (GPT-4, Claude, Gemini, or local models via Ollama)
- Implementing an agentic workflow for requirements gathering and clarification
- Researching topics to avoid duplicate or low-quality questions
- Generating questions with quality scoring and plagiarism checks
- Supporting multiple export formats (JSON, CSV, PDF, Moodle, Canvas)

## Project Structure

This is a monorepo with three packages that work together:

```
questionify/
├── frontend/          # Next.js app - user interface for question generation
├── backend/           # Express API - handles generation, auth, AI orchestration
├── shared/            # Types, validators, constants - shared between both
├── package.json       # Workspace config
└── docker-compose.yml # MongoDB for local dev
```

**Frontend** is built with Next.js 14, TailwindCSS, and shadcn/ui components. State management with Redux Toolkit.

**Backend** follows a modular monolith pattern with clear separation of concerns. Each feature lives in its own module with defined boundaries.

**Shared** has TypeScript types and Zod schemas for consistent validation across packages.

## Data Models Architecture

The backend uses MongoDB with Mongoose for data persistence. Here's the core data model:

### Entity Relationship

```mermaid
erDiagram
    User ||--o{ Generation : creates
    User ||--o{ Conversation : participates
    Generation ||--o{ Question : produces
    Generation ||--|| Conversation : has
    Question ||--o| Question : "previous version"
    
    User {
        ObjectId _id
        string email
        string passwordHash
        object profile
        object preferences
        object subscription
        object usage
    }
    
    Generation {
        ObjectId _id
        ObjectId userId
        string status
        object input
        object chat
        object refinedRequirements
        object research
        array questions
        string jobId
        object progress
    }
    
    Question {
        ObjectId _id
        ObjectId generationId
        object content
        object metadata
        object quality
        object userFeedback
        number version
    }
    
    Conversation {
        ObjectId _id
        ObjectId generationId
        ObjectId userId
        array messages
        object context
    }
```

### Core Models

| Model | Purpose | Key Features |
|-------|---------|--------------|
| **User** | Authentication & profiles | Subscription tiers (free/pro/enterprise), usage tracking, preferences |
| **Generation** | Question generation workflow | Status tracking, research audit trail, progress monitoring |
| **Question** | Generated questions | Quality metrics, versioning, user feedback, Bloom's taxonomy |
| **Conversation** | Clarification chat flow | Message history, stage tracking, pending clarifications |

### Model Details

#### User Model (`models/User.model.ts`)
- **Authentication**: Email/password with bcrypt hashing
- **Profile**: Name, organization, role
- **Preferences**: Default difficulty, export format, questions per file
- **Subscription**: Plan (free/pro/enterprise), status, expiration
- **Usage Tracking**: Questions generated, monthly limits, reset dates

#### Generation Model (`models/Generation.model.ts`)
- **Status Workflow**: `requirements_gathering` → `researching` → `generating` → `completed`
- **Input Tracking**: Source text, URLs, extracted topics, user requirements
- **Research Audit**: Queries executed, sources found, existing questions detected
- **Progress**: Real-time stage, percentage, sub-task tracking

#### Question Model (`models/Question.model.ts`)
- **Content**: Question text, type, options, correct answer, explanation, hints
- **Metadata**: Topic, subtopics, difficulty, Bloom's level, estimated time, tags
- **Quality Scores**: Uniqueness, relevance, clarity, plagiarism check, AI confidence
- **Versioning**: Track edits with previous version references

#### Conversation Model (`models/Conversation.model.ts`)
- **Messages**: Role (user/assistant/system), content, metadata, attachments
- **Context**: Current stage, pending clarifications, resolved issues
- **Stages**: `topic_extraction` → `requirements_clarification` → `final_confirmation`

### Database Indexes

Optimized for common query patterns:

```typescript
// Generation: User history and status queries
{ userId: 1, createdAt: -1 }
{ status: 1, createdAt: -1 }
{ jobId: 1 }

// Question: Topic and difficulty filtering
{ generationId: 1 }
{ 'metadata.topic': 1, 'metadata.difficulty': 1 }

// Conversation: Generation lookup
{ generationId: 1 }
```

## Getting Started

### Prerequisites

- Node.js 20+ (we use native fetch)
- Docker (for MongoDB, unless you have one running)
- An API key from OpenAI, Anthropic, or Google... OR run Ollama locally

### Setup

```bash
# Clone and enter
git clone <your-repo-url>
cd questionify

# Copy the env template
cp .env.example .env

# Configure your AI provider in .env
# AI_PROVIDER=openai
# OPENAI_API_KEY=sk-...

# Install dependencies (from project root)
npm install

# Fire up MongoDB
docker-compose up -d

# Build the shared package
npm run build:shared

# Run development servers
npm run dev:frontend   # Opens at http://localhost:3000
npm run dev:backend    # API at http://localhost:4000
```

### Local Models (No API Costs)

Ollama lets you run open-source models locally:

```bash
# Install
brew install ollama  # macOS
# or: curl -fsSL https://ollama.com/install.sh | sh  # Linux

# Start and pull models
ollama serve
ollama pull llama3.2
ollama pull nomic-embed-text

# Update .env
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.2
```

## AI Provider Configuration

Swap providers easily via environment variables:

```bash
# OpenAI
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...

# Anthropic Claude
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Google Gemini
AI_PROVIDER=gemini
GEMINI_API_KEY=...

# Azure OpenAI
AI_PROVIDER=azure-openai
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com

# Ollama (local)
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

## Architecture Decisions

**Modular Monolith** - Code is organized for future splitting, but runs in one process for simplicity.

**Factory Pattern for AI Providers** - Adding a new provider means implementing one interface.

**Agentic Workflow** - Multi-step generation with clarification and research phases.

**Quality Scoring** - Every generated question gets uniqueness, relevance, and clarity scores.

**Version Control** - Questions can be edited while maintaining history.

## What's Working

- [x] User authentication (register, login, JWT tokens)
- [x] MongoDB models with Mongoose
- [x] Multi-provider AI integration
- [x] Database connection management
- [x] Frontend scaffolding

## What's Next

- [ ] Question generation workflow
- [ ] Clarification conversation flow
- [ ] Research agent for topic analysis
- [ ] Quality scoring pipeline
- [ ] Export to multiple formats
- [ ] Admin dashboard

## Development

```bash
# Development
npm run dev:frontend
npm run dev:backend

# Quality checks
npm run lint
npm run format
npm run type-check

# Production
npm run build
```

## Environment Variables

Key variables (see `.env.example` for full list):

| Variable | Description |
|----------|-------------|
| `AI_PROVIDER` | AI backend: openai, anthropic, gemini, ollama, azure-openai |
| `MONGODB_URI` | Database connection string |
| `JWT_SECRET` | Authentication secret (32+ chars) |
| `CORS_ORIGIN` | Frontend URL for CORS |

## Contributing

PRs welcome. Keep code style consistent and add tests for non-trivial changes.

## License

MIT - Use freely, no liability.

---

Built to help educators create better assessments in less time.

