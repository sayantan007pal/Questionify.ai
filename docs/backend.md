# Questionify Backend - Technical Documentation

> **Version**: 1.0.0  
> **Last Updated**: January 2026  
> **Architecture**: Modular Monolith with Multi-Agent System  
> **Runtime**: Node.js 20+ with TypeScript

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [Entry Points & Server Setup](#3-entry-points--server-setup)
4. [Configuration System](#4-configuration-system)
5. [Database & Models](#5-database--models)
6. [API Routes & Controllers](#6-api-routes--controllers)
7. [Services Layer](#7-services-layer)
8. [Multi-Agent System (V2)](#8-multi-agent-system-v2)
9. [Workers & Background Processing](#9-workers--background-processing)
10. [Providers (LLM, Cloud, Search)](#10-providers-llm-cloud-search)
11. [Middleware](#11-middleware)
12. [Types & Message Schemas](#12-types--message-schemas)
13. [Utilities](#13-utilities)
14. [Testing](#14-testing)
15. [Quick Reference: Where to Make Changes](#15-quick-reference-where-to-make-changes)

---

## 1. Architecture Overview

Questionify Backend follows a **Modular Monolith** architecture with a **Multi-Agent System** for question generation. The system is designed to be **microservices-ready** - each agent can be extracted to its own service.

### High-Level Data Flow

```
User Request
    ↓
┌─────────────────────────────────────────────────────────────────┐
│  Express API Server                                             │
│  ├── Routes (define endpoints)                                  │
│  ├── Middleware (auth, validation, error handling)              │
│  └── Controllers (handle HTTP request/response)                 │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Services Layer                                                  │
│  ├── GenerationOrchestrator (coordinates workflow)              │
│  ├── AIAgentService (LLM interactions)                          │
│  ├── WebResearchService (web search & analysis)                 │
│  └── FileGeneratorService (PDF, DOCX, etc.)                     │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  V2 Multi-Agent Pipeline (async via SQS)                        │
│  ├── Research Agent → Question Gen Agent → Judge Agent          │
│  └── Feedback Loop for quality assurance                        │
└─────────────────┬───────────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────────────────────────────┐
│  Data Layer                                                      │
│  ├── MongoDB (Mongoose ODM)                                      │
│  ├── S3 Storage (LocalStack for dev)                            │
│  └── SQS Queues (message passing)                               │
└─────────────────────────────────────────────────────────────────┘
```

### Key Design Principles

- **Provider Pattern**: Cloud-agnostic design for LLM, Storage, Queue providers
- **Singleton Pattern**: Services are singleton instances for shared state
- **Factory Pattern**: Provider factories for easy switching
- **Strategy Pattern**: Swappable implementations (Claude/OpenAI/Gemini/Ollama)
- **SOLID Principles**: Interface-driven design for extensibility

---

## 2. Project Structure

```
backend/src/
├── index.ts                    # Server entry point
├── app.ts                      # Express app configuration
├── worker.ts                   # V1 generation worker entry
│
├── config/                     # Configuration management
│   ├── index.ts               # Environment config with Zod validation
│   ├── database.ts            # MongoDB connection (Singleton)
│   └── logger.ts              # Winston logger configuration
│
├── controllers/                # HTTP request handlers
│   ├── authController.ts      # User authentication
│   ├── generationController.ts # Generation CRUD & start
│   ├── questionController.ts  # Question CRUD & regeneration
│   ├── conversationController.ts # Clarification chat
│   ├── fileController.ts      # File generation & download
│   ├── requestController.ts   # V2 multi-agent tracking
│   ├── monitoringController.ts # Health & metrics
│   └── index.ts               # Barrel export
│
├── routes/                     # Route definitions
│   ├── authRoutes.ts          # /api/auth/*
│   ├── generationRoutes.ts    # /api/generations/*
│   ├── questionRoutes.ts      # /api/questions/*
│   ├── conversationRoutes.ts  # /api/conversations/*
│   ├── fileRoutes.ts          # /api/files/*
│   ├── requestRoutes.ts       # /api/requests/* (V2)
│   ├── healthRoutes.ts        # /api/health/*
│   └── index.ts               # Route aggregator
│
├── models/                     # Mongoose schemas
│   ├── User.ts                # User account
│   ├── Generation.ts          # Generation session
│   ├── Question.ts            # Individual questions
│   ├── Conversation.ts        # Clarification chat
│   ├── GeneratedFile.ts       # Output files
│   ├── RequestTracking.ts     # V2 pipeline tracking
│   └── index.ts               # Barrel export
│
├── services/                   # Business logic layer
│   ├── ai/                    # AI/LLM services
│   │   ├── AIAgentService.ts  # Core AI operations
│   │   ├── prompts.ts         # AI prompt templates
│   │   └── index.ts
│   ├── research/              # Web research
│   │   ├── WebResearchService.ts
│   │   └── index.ts
│   ├── generation/            # Orchestration
│   │   ├── GenerationOrchestrator.ts
│   │   └── index.ts
│   ├── file/                  # File generation
│   │   ├── FileGeneratorService.ts
│   │   └── index.ts
│   ├── agents/                # V2 Multi-agent system
│   │   ├── IAgent.ts          # Agent interface
│   │   ├── ResearchAgent.ts   # Research agent
│   │   ├── QuestionGenerationAgent.ts
│   │   ├── JudgeAgent.ts      # Quality evaluation
│   │   └── index.ts
│   └── index.ts               # Barrel export
│
├── workers/                    # Background processors
│   ├── generationWorker.ts    # V1 SQS consumer
│   ├── AgentWorker.ts         # Generic agent worker
│   ├── agentWorkerMain.ts     # V2 agent workers entry
│   └── index.ts
│
├── providers/                  # External service abstractions
│   ├── llm/                   # LLM providers
│   │   ├── LLMProvider.ts     # Interface
│   │   ├── LLMProviderFactory.ts
│   │   ├── ClaudeProvider.ts
│   │   ├── OpenAIProvider.ts
│   │   ├── GeminiProvider.ts
│   │   ├── OllamaProvider.ts
│   │   └── index.ts
│   ├── cloud/                 # Cloud services
│   │   ├── CloudProvider.ts   # Interfaces
│   │   ├── CloudProviderFactory.ts
│   │   ├── S3StorageProvider.ts
│   │   ├── SQSQueueProvider.ts
│   │   ├── SNSPubSubProvider.ts
│   │   └── index.ts
│   └── search/                # Search providers
│       ├── SearchProvider.ts
│       ├── SerperProvider.ts
│       ├── BraveProvider.ts
│       └── index.ts
│
├── middleware/                 # Express middleware
│   ├── auth.ts                # JWT authentication
│   ├── validate.ts            # Request validation
│   ├── errorHandler.ts        # Global error handling
│   └── index.ts
│
├── types/                      # TypeScript types
│   ├── index.ts               # Core types
│   └── messageTypes.ts        # V2 agent message schemas
│
└── utils/                      # Utilities
    ├── AppError.ts            # Custom error class
    ├── helpers.ts             # Helper functions
    └── index.ts
```

---

## 3. Entry Points & Server Setup

### 3.1 Main Server Entry (`src/index.ts`)

**Purpose**: Initializes the Express server, connects to MongoDB, and handles graceful shutdown.

```typescript
// src/index.ts
import { createApp } from './app';
import config from './config';
import database from './config/database';
import logger from './config/logger';

async function startServer(): Promise<void> {
  try {
    // 1. Connect to MongoDB
    await database.connect();

    // 2. Create Express app with middleware
    const app = createApp();

    // 3. Start HTTP server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`);
    });

    // 4. Graceful shutdown handlers
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
```

**Where to modify**:
- Add new initialization logic (e.g., Redis connection) before `createApp()`
- Add new shutdown cleanup in `gracefulShutdown()`

### 3.2 Express App Configuration (`src/app.ts`)

**Purpose**: Configures Express with security middleware, CORS, rate limiting, and routes.

```typescript
// src/app.ts
export function createApp(): Application {
  const app = express();

  // Security
  app.use(helmet());                    // Security headers
  app.use(cors({...}));                 // CORS configuration
  app.use(rateLimit({...}));            // Rate limiting

  // Request processing
  app.use(express.json({ limit: '10mb' }));
  app.use(morgan('dev'));               // Request logging

  // Routes
  app.use('/api', routes);              // All API routes

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);                // Must be last

  return app;
}
```

**Where to modify**:
- Add new global middleware before `app.use('/api', routes)`
- Adjust CORS origins in the `cors()` configuration
- Modify rate limits in `rateLimit()` configuration

---

## 4. Configuration System

### 4.1 Environment Configuration (`src/config/index.ts`)

**Purpose**: Validates and exports all environment variables using Zod schema.

```typescript
// Key configuration sections:
export const config = {
  // Server
  nodeEnv: 'development' | 'production' | 'test',
  port: number,
  
  // Database
  database: { uri: string },
  
  // Authentication
  auth: { jwtSecret: string, jwtExpiresIn: string },
  
  // Cloud (AWS/GCP/Azure/LocalStack)
  cloud: { provider: string, aws: {...} },
  
  // LLM Provider
  llm: {
    provider: 'claude' | 'openai' | 'gemini' | 'ollama',
    claude: { apiKey: string, model: string },
    openai: { apiKey: string, model: string },
    // ...
  },
  
  // Search Provider
  search: { provider: 'serper' | 'brave', ... },
  
  // SQS Queues
  queue: {
    generationQueueUrl: string,      // V1
    researchQueueUrl: string,        // V2
    questionGenQueueUrl: string,     // V2
    judgeQueueUrl: string,           // V2
    feedbackQueueUrl: string,        // V2
  },
  
  // Agent Settings
  agents: {
    judgeQualityThreshold: number,   // Default: 85
    maxRegenerationAttempts: number, // Default: 5
  },
};
```

**Where to modify**:
- Add new environment variables to `envSchema` (Zod schema)
- Add corresponding config property in the `config` object
- Update `.env.example` with new variables

### 4.2 Database Connection (`src/config/database.ts`)

**Purpose**: Singleton MongoDB connection manager.

```typescript
class Database {
  private static instance: Database;
  
  async connect(): Promise<void> {
    await mongoose.connect(config.database.uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
  }
  
  async disconnect(): Promise<void> {
    await mongoose.disconnect();
  }
}

export const database = Database.getInstance();
```

**Where to modify**:
- Adjust connection pool settings in `connect()`
- Add replica set configuration for production

### 4.3 Logger (`src/config/logger.ts`)

**Purpose**: Winston logger with console and file transports.

```typescript
export const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(timestamp(), errors({ stack: true }), logFormat),
  transports: [
    new winston.transports.Console({ format: colorize() }),
  ],
});

// Production adds file transports
if (config.isProduction) {
  logger.add(new winston.transports.File({ filename: 'logs/error.log', level: 'error' }));
}
```

---

## 5. Database & Models

### 5.1 User Model (`src/models/User.ts`)

**Purpose**: User account with authentication.

```typescript
interface IUserDocument extends Document {
  email: string;
  name: string;
  passwordHash: string;
  comparePassword(candidatePassword: string): Promise<boolean>;
  toSafeObject(): { id, email, name, createdAt };
}
```

**Key Features**:
- Password hashing with bcrypt (12 rounds) in pre-save hook
- `comparePassword()` instance method for authentication
- `findByEmail()` static method with password included
- `toSafeObject()` strips sensitive data

**Where to modify**:
- Add new user fields in the schema
- Add new instance methods for user operations

### 5.2 Generation Model (`src/models/Generation.ts`)

**Purpose**: Tracks a question generation session.

```typescript
interface IGenerationDocument extends Document {
  userId: ObjectId;                    // Owner
  status: GenerationStatus;            // pending → clarifying → researching → generating → completed/failed
  sourceContent: string;               // Input content (max 100,000 chars)
  requirements: {
    topic: string;
    useCase: string;
    difficultyLevel: 'easy' | 'medium' | 'hard' | 'auto';
    outputFormats: OutputFormat[];
    questionsPerFile: number;          // 1-100
    questionTypes: QuestionType[];
    additionalInstructions?: string;
  };
  extractedTopics: string[];           // AI-extracted topics
  progress: number;                    // 0-100
  errorMessage?: string;
}
```

**Indexes**:
- `userId, createdAt` - User's generations list
- `status, createdAt` - Admin monitoring
- `userId, status` - Filtered queries

### 5.3 Question Model (`src/models/Question.ts`)

**Purpose**: Individual generated questions with V2 multi-agent tracking.

```typescript
interface IQuestionDocument extends Document {
  generationId: ObjectId;
  
  // V2 Multi-agent fields
  requestId: string;                   // Links to RequestTracking
  questionId: string;                  // UUID for cross-system tracking
  status: QuestionStatus;              // pending → generating → reviewing → approved/rejected
  currentVersion: number;              // Iteration count
  
  // Question content
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: QuestionOption[];          // For MCQ
  correctAnswer?: string;
  
  // Tracking
  isEdited: boolean;
  order: number;
  evaluationHistory: EvaluationEntry[];  // V2: All judge evaluations
  userEdits: UserEditEntry[];            // V2: Manual edits
}
```

**Question Status Flow (V2)**:
```
pending → generating → reviewing → approved
                          ↓
                      rejected → regenerating → reviewing → ...
```

**Indexes**:
- `generationId, order` - Ordered question list
- `requestId, status` - V2 pipeline queries
- `questionId` - Cross-system lookup

### 5.4 Conversation Model (`src/models/Conversation.ts`)

**Purpose**: Clarification chat between user and AI.

```typescript
interface IConversationDocument extends Document {
  generationId: ObjectId;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
  }>;
  clarificationStatus: {
    roundsCompleted: number;           // User-AI exchanges
    aiHasFullContext: boolean;         // AI confidence flag
    lastCheckedAt?: Date;
  };
  
  // Instance methods
  addMessage(role, content): Promise<this>;
  incrementRound(): Promise<this>;
  setAiHasFullContext(bool): Promise<this>;
  isReadyToGenerate(): boolean;        // true if rounds >= 2 OR aiHasFullContext
}
```

**Clarification Logic**:
Generation can start when:
- `roundsCompleted >= 2` (minimum conversations)
- OR `aiHasFullContext === true` (AI confirms sufficient info)

### 5.5 RequestTracking Model (`src/models/RequestTracking.ts`)

**Purpose**: V2 multi-agent pipeline tracking.

```typescript
interface IRequestTrackingDocument extends Document {
  requestId: string;                   // UUID for cross-system tracking
  userId: ObjectId;
  generationId: ObjectId;
  status: RequestStatus;               // pending → researching → generating → reviewing → complete
  
  // Progress metrics
  totalQuestions: number;
  approvedQuestions: number;
  rejectedQuestions: number;
  stuckQuestions: number;              // Hit max attempts
  
  // Stage tracking
  stages: {
    clarification: { status, messageCount, contextConfirmed, ... };
    research: { status, searchQueries, sourcesFound, ... };
    generation: { status, totalExpected, generated, sentToJudge, ... };
    review: { status, totalReceived, approved, rejected, averageAttempts, ... };
  };
  
  // Stored data for agents
  clarificationData: ClarificationData;
  userRequirements: UserRequirements;
  sourceContentPreview: string;        // First 5000 chars
  topics: string[];
}
```

### 5.6 GeneratedFile Model (`src/models/GeneratedFile.ts`)

**Purpose**: Output file metadata with S3 storage.

```typescript
interface IGeneratedFileDocument extends Document {
  generationId: ObjectId;
  format: OutputFormat;                // pdf, docx, json, csv, txt
  fileName: string;
  fileSize: number;
  s3Key: string;                       // Storage key
  downloadUrl?: string;                // Signed URL
  expiresAt?: Date;                    // URL expiration (TTL index)
}
```

---

## 6. API Routes & Controllers

### 6.1 Route Structure

All routes are mounted under `/api`:

```typescript
// src/routes/index.ts
router.use('/auth', authRoutes);           // Authentication
router.use('/generations', generationRoutes);
router.use('/questions', questionRoutes);
router.use('/conversations', conversationRoutes);
router.use('/files', fileRoutes);
router.use('/requests', requestRoutes);    // V2 multi-agent
router.use('/health', healthRoutes);       // Monitoring
```

### 6.2 Authentication Routes (`/api/auth`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| POST | `/register` | `register` | Create new user account |
| POST | `/login` | `login` | Authenticate and get JWT |
| GET | `/me` | `getMe` | Get current user (auth required) |
| POST | `/logout` | `logout` | Client-side logout |
| PUT | `/password` | `updatePassword` | Change password |

**Example: Register**
```typescript
// POST /api/auth/register
// Request:
{ "email": "user@example.com", "name": "John", "password": "securepass123" }

// Response:
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "...", "name": "..." },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Controller Logic** (`authController.ts`):
```typescript
export const register = asyncHandler(async (req, res) => {
  const { email, name, password } = req.body;
  
  // Check existing user
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw AppError.conflict('Email already registered');
  
  // Create user (password hashed in pre-save hook)
  const user = new User({ email, name, passwordHash: password });
  await user.save();
  
  // Generate JWT
  const token = generateToken(user);
  
  res.status(201).json({ success: true, data: { user: user.toSafeObject(), token } });
});
```

### 6.3 Generations Routes (`/api/generations`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| POST | `/` | `createGeneration` | Create new generation |
| GET | `/` | `getGenerations` | List user's generations (paginated) |
| GET | `/:id` | `getGeneration` | Get single generation |
| GET | `/:id/progress` | `getProgress` | Poll generation progress |
| PUT | `/:id/requirements` | `updateRequirements` | Update requirements |
| POST | `/:id/start` | `startGeneration` | Start question generation |
| DELETE | `/:id` | `deleteGeneration` | Delete generation |

**Core Flow: startGeneration**
```typescript
export const startGeneration = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  // 1. Verify generation exists and is ready
  const generation = await Generation.findOne({
    _id: id,
    userId: req.userId,
    status: { $in: ['pending', 'clarifying', 'failed'] },
  });
  
  // 2. Check clarification requirements
  const conversation = await Conversation.findOne({ generationId: id });
  const isReady = conversation?.isReadyToGenerate();
  if (!isReady) throw AppError.badRequest('Clarification not complete');
  
  // 3. Choose V1 or V2 flow based on queue configuration
  if (config.queue.researchQueueUrl) {
    // V2: Multi-agent async flow
    const { requestId } = await generationOrchestrator.startMultiAgentGeneration(id);
    res.json({ success: true, data: { generationId: id, requestId, mode: 'v2-multi-agent' } });
  } else {
    // V1: Synchronous fallback
    const jobId = await generationOrchestrator.queueGenerationJob(id);
    res.json({ success: true, data: { generationId: id, jobId, mode: 'v1-synchronous' } });
  }
});
```

### 6.4 Questions Routes (`/api/questions`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| GET | `/generation/:generationId` | `getQuestionsByGeneration` | Get all questions for a generation |
| GET | `/:id` | `getQuestion` | Get single question |
| PUT | `/:id` | `updateQuestion` | Update question content |
| POST | `/:id/regenerate` | `regenerateQuestion` | AI regenerate question |
| POST | `/generation/:generationId/regenerate` | `bulkRegenerate` | Bulk regenerate |
| DELETE | `/:id` | `deleteQuestion` | Delete question |

### 6.5 Conversations Routes (`/api/conversations`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| GET | `/:generationId` | `getConversation` | Get conversation with messages |
| GET | `/:generationId/status` | `getClarificationStatus` | Get clarification progress |
| POST | `/:generationId/start` | `startClarification` | Start AI clarification |
| POST | `/:generationId/message` | `sendMessage` | Send user message, get AI response |
| DELETE | `/:generationId` | `clearConversation` | Reset conversation |

**sendMessage Flow**:
```typescript
export const sendMessage = asyncHandler(async (req, res) => {
  const { generationId } = req.params;
  const { message } = req.body;
  
  // 1. Add user message to conversation
  conversation.messages.push({ role: 'user', content: message, timestamp: new Date() });
  
  // 2. Get AI response
  const aiResponse = await aiAgentService.continueConversation({ ... }, message);
  
  // 3. Add AI message
  conversation.messages.push({ role: 'assistant', content: aiResponse.content, timestamp: new Date() });
  
  // 4. Increment round count
  conversation.clarificationStatus.roundsCompleted += 1;
  
  // 5. Check if AI has full context (after 1+ rounds)
  if (roundsCompleted >= 1) {
    const contextCheck = await aiAgentService.checkIfHasFullContext(...);
    conversation.clarificationStatus.aiHasFullContext = contextCheck.hasFullContext;
  }
  
  await conversation.save();
  
  res.json({
    success: true,
    data: {
      conversation,
      clarificationStatus: conversation.clarificationStatus,
      readyToGenerate: conversation.isReadyToGenerate(),
    }
  });
});
```

### 6.6 Files Routes (`/api/files`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| POST | `/generate` | `generateFiles` | Generate output files (PDF, DOCX, etc.) |
| GET | `/generation/:generationId` | `getFiles` | List files for generation |
| GET | `/:id/download` | `getDownloadUrl` | Get signed download URL |
| GET | `/:id/stream` | `streamFile` | Direct file streaming (LocalStack) |
| DELETE | `/:id` | `deleteFile` | Delete file |

### 6.7 V2 Request Routes (`/api/requests`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| POST | `/:generationId/start` | `startMultiAgentGeneration` | Start V2 pipeline |
| GET | `/:requestId/status` | `getRequestStatus` | Poll pipeline status |
| GET | `/:requestId/questions` | `getApprovedQuestions` | Get questions (approved/all) |
| PUT | `/questions/:questionId/edit` | `editQuestion` | Manual edit |
| POST | `/questions/:questionId/regenerate` | `regenerateQuestionV2` | V2 regeneration |
| POST | `/questions/bulk-regenerate` | `bulkRegenerateQuestions` | Bulk V2 regen |
| GET | `/agents/health` | `getAgentHealth` | Agent health status |

### 6.8 Health Routes (`/api/health`)

| Method | Endpoint | Controller | Description |
|--------|----------|------------|-------------|
| GET | `/` | inline | Simple health check |
| GET | `/full` | `getFullHealth` | Comprehensive health (DB, Queue, Agents) |
| GET | `/metrics` | `getMetrics` | Agent processing metrics |
| GET | `/config` | `getConfig` | Non-sensitive configuration |

---

## 7. Services Layer

### 7.1 Generation Orchestrator (`src/services/generation/GenerationOrchestrator.ts`)

**Purpose**: Coordinates the entire question generation workflow.

**Key Methods**:

| Method | Purpose |
|--------|---------|
| `startGeneration(generationId)` | V1 synchronous flow |
| `queueGenerationJob(generationId)` | Queue to V1 worker |
| `startMultiAgentGeneration(generationId)` | V2 async flow |
| `getMultiAgentRequestStatus(requestId)` | Get V2 pipeline status |
| `regenerateQuestions(generationId, questionIds)` | Regenerate specific questions |

**V2 Multi-Agent Flow**:
```typescript
async startMultiAgentGeneration(generationId: string): Promise<{ requestId: string }> {
  // 1. Lock generation status
  const generation = await Generation.findOneAndUpdate(
    { _id: generationId, status: { $in: ['pending', 'clarifying'] } },
    { status: 'researching', progress: 5 },
    { new: true }
  );
  
  // 2. Generate unique request ID
  const requestId = uuidv4();
  
  // 3. Extract topics
  const topicAnalysis = await this.extractTopics(generation);
  
  // 4. Aggregate clarification data
  const clarificationData = await this.aggregateClarificationData(generationId);
  
  // 5. Create RequestTracking record
  await RequestTracking.create({
    requestId,
    userId: generation.userId,
    generationId: generation._id,
    status: 'researching',
    // ... stage tracking
  });
  
  // 6. Publish to Research Agent queue
  await this.publishToResearchQueue(requestId, ...);
  
  return { requestId };
}
```

### 7.2 AI Agent Service (`src/services/ai/AIAgentService.ts`)

**Purpose**: Handles all LLM interactions with JSON parsing.

**Key Methods**:

| Method | Input | Output |
|--------|-------|--------|
| `extractTopics(content)` | Source content | Topics, theme, difficulty |
| `checkClarificationNeeded(...)` | Requirements | { needsClarification, questions } |
| `checkIfHasFullContext(...)` | Context | { hasFullContext, confidence } |
| `synthesizeQuestions(...)` | Topics, research | Generated questions |
| `checkQuality(questions, source)` | Questions | Quality scores |
| `refineQuestion(question, feedback, context)` | Question | Refined question |
| `continueConversation(...)` | Message | AI response |

**JSON Parsing with Fallbacks**:
```typescript
private async generateAndParseJSON<T>(prompt: string): Promise<T> {
  const response = await provider.generateCompletion(prompt, systemPrompt);
  
  let jsonStr = response.content.trim();
  
  // Strategy 1: Remove markdown code blocks
  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) jsonStr = codeBlockMatch[1].trim();
  
  // Strategy 2: Find JSON boundaries
  if (!jsonStr.startsWith('{') && !jsonStr.startsWith('[')) {
    // Find first { or [ and extract...
  }
  
  // Strategy 3: Remove trailing text
  // ...
  
  return JSON.parse(jsonStr);
}
```

### 7.3 Web Research Service (`src/services/research/WebResearchService.ts`)

**Purpose**: Performs web research using Serper/Brave APIs.

**Key Methods**:

```typescript
async performComprehensiveResearch(topic, difficulty, useCase): Promise<ResearchResult> {
  // 1. Generate search queries
  const queries = this.generateSearchQueries(topic, difficulty, useCase);
  
  // 2. Execute searches in parallel
  const results = await Promise.all(queries.map(q => searchProvider.search(q)));
  
  // 3. Analyze results for patterns
  const analysis = await this.analyzeResults(results, topic, difficulty);
  
  return {
    searchResults: results.flat(),
    analysis,
    rawContent: this.combineContent(results),
  };
}
```

### 7.4 File Generator Service (`src/services/file/FileGeneratorService.ts`)

**Purpose**: Generates PDF, DOCX, JSON, CSV, TXT output files.

```typescript
async generateFiles(generationId, questions, formats, options): Promise<FileInfo[]> {
  const files: FileInfo[] = [];
  
  for (const format of formats) {
    const buffer = await this.generateFormat(format, questions, options);
    const s3Key = await storage.upload(`${generationId}/${fileName}`, buffer, contentType);
    files.push({ format, fileName, s3Key, fileSize: buffer.length });
  }
  
  return files;
}
```

---

## 8. Multi-Agent System (V2)

### 8.1 Agent Architecture

Each agent implements `IAgent` interface:

```typescript
interface IAgent {
  readonly name: string;
  readonly version: string;
  processMessage(message: QueueMessage): Promise<void>;
  isHealthy(): boolean;
  getMetrics(): AgentMetrics;
  shutdown(): Promise<void>;
}
```

### 8.2 Research Agent (`src/services/agents/ResearchAgent.ts`)

**Queue**: `research-requests-queue`  
**Input**: `RESEARCH_REQUEST` message  
**Output**: `RESEARCH_COMPLETE` message → Question Gen Queue

```typescript
async processMessage(message: QueueMessage): Promise<void> {
  // 1. Validate message schema
  const validation = ResearchRequestMessageSchema.safeParse(message.body);
  
  // 2. Extract payload
  const { generationId, topics, userRequirements } = validation.data.payload;
  
  // 3. Perform comprehensive research
  const researchData = await this.performResearch(topics, ...);
  
  // 4. Search for industry standards
  const industryStandards = await this.searchIndustryStandards(topic, difficulty);
  
  // 5. Publish to Question Generation queue
  await this.publishResearchComplete(requestId, researchData);
  
  // 6. Update RequestTracking
  await this.markResearchComplete(requestId, researchData);
}
```

### 8.3 Question Generation Agent (`src/services/agents/QuestionGenerationAgent.ts`)

**Queue**: `question-generation-queue`, `feedback-queue`  
**Input**: `RESEARCH_COMPLETE` or `QUESTION_REJECTED` message  
**Output**: `QUESTION_GENERATED` message → Judge Queue

```typescript
// Handle initial generation
async handleResearchComplete(message): Promise<void> {
  const { generationId, researchData, userRequirements } = message.payload;
  
  // 1. Generate questions using AI
  const questions = await this.generateQuestions(userRequirements, researchData);
  
  // 2. Create Question records in database
  for (const question of questions) {
    const questionId = uuidv4();
    await this.createQuestionRecord(generationId, requestId, questionId, question);
    
    // 3. Publish each to Judge queue
    await this.publishToJudge(requestId, questionId, question, metadata, ...);
  }
}

// Handle rejection with feedback
async handleQuestionRejected(message): Promise<void> {
  const { originalQuestion, feedback, attemptNumber } = message.payload;
  
  // Check max attempts
  if (attemptNumber > config.agents.maxRegenerationAttempts) {
    await this.markQuestionStuck(questionId);
    return;
  }
  
  // Regenerate incorporating feedback
  const regenerated = await this.regenerateWithFeedback(originalQuestion, feedback, ...);
  
  // Publish new version to Judge
  await this.publishToJudge(requestId, questionId, regenerated, metadata, attemptNumber + 1);
}
```

### 8.4 Judge Agent (`src/services/agents/JudgeAgent.ts`)

**Queue**: `judge-evaluation-queue`  
**Input**: `QUESTION_GENERATED` message  
**Output**: `QUESTION_APPROVED` or `QUESTION_REJECTED` message

**Evaluation Criteria**:
| Criterion | Weight | Description |
|-----------|--------|-------------|
| Requirements Alignment | 25% | Matches user requirements |
| Research Accuracy | 15% | Factually accurate |
| Difficulty Match | 15% | Appropriate difficulty |
| Uniqueness | 15% | Original, not plagiarized |
| Clarity & Grammar | 15% | Well-written |
| Industry Standards | 15% | Follows best practices |

```typescript
async processMessage(message: QueueMessage): Promise<void> {
  const { question, userRequirements, researchData } = message.payload;
  
  // 1. Perform independent research for benchmarking
  const judgeResearchData = await this.performIndustryResearch(topic, difficulty);
  
  // 2. Evaluate using AI
  const evaluation = await this.evaluateQuestion(question, userRequirements, researchData);
  
  // 3. Calculate overall score
  const overallScore = this.calculateOverallScore(evaluation.scores);
  
  // 4. Make decision
  if (overallScore >= this.qualityThreshold) {
    await this.approveQuestion(message, question, qualityScore);
  } else {
    await this.rejectQuestion(message, question, qualityScore, feedback);
  }
  
  // 5. Update RequestTracking
  await this.updateRequestTracking(requestId, approved, attemptNumber);
}
```

### 8.5 Message Flow Diagram

```
┌─────────────────┐     RESEARCH_REQUEST    ┌─────────────────┐
│   Orchestrator  │ ──────────────────────→ │  Research Agent │
└─────────────────┘                         └────────┬────────┘
                                                     │
                                            RESEARCH_COMPLETE
                                                     ↓
                                            ┌─────────────────┐
                                            │  Question Gen   │
                                            │     Agent       │
                                            └────────┬────────┘
                                                     │
                                           QUESTION_GENERATED (per question)
                                                     ↓
                                            ┌─────────────────┐
                                            │   Judge Agent   │
                                            └────────┬────────┘
                                                     │
                         ┌───────────────────────────┼───────────────────────────┐
                         ↓                           ↓                           ↓
                QUESTION_APPROVED           QUESTION_REJECTED             (max attempts)
                         ↓                           ↓                           ↓
                    ┌─────────┐              ┌─────────────────┐          ┌──────────┐
                    │ Database │             │  Question Gen   │          │  Stuck   │
                    │ (status: │             │  (regenerate)   │          │ Question │
                    │ approved)│             └─────────────────┘          └──────────┘
                    └──────────┘
```

---

## 9. Workers & Background Processing

### 9.1 V1 Generation Worker (`src/workers/generationWorker.ts`)

**Purpose**: Polls V1 generation queue and processes synchronously.

```typescript
class GenerationWorker {
  private isRunning = false;
  private pollInterval = 5000;
  
  async start(): Promise<void> {
    this.isRunning = true;
    
    while (this.isRunning) {
      await this.pollAndProcess();
      await this.sleep(this.pollInterval);
    }
  }
  
  private async pollAndProcess(): Promise<void> {
    const messages = await queue.receiveMessages(config.queue.generationQueueUrl);
    
    for (const message of messages) {
      const { generationId } = message.body;
      await generationOrchestrator.startGeneration(generationId);
      await queue.deleteMessage(queueUrl, message.receiptHandle);
    }
  }
}
```

**Run**: `npm run worker`

### 9.2 Agent Worker (`src/workers/AgentWorker.ts`)

**Purpose**: Generic worker that polls a queue and processes with any agent.

```typescript
class AgentWorker {
  private agent: IAgent;
  private queueUrl: string;
  
  async start(): Promise<void> {
    while (this.isRunning) {
      const messages = await queue.receiveMessages(this.queueUrl);
      
      for (const message of messages) {
        await this.agent.processMessage(message);
        await queue.deleteMessage(this.queueUrl, message.receiptHandle);
      }
      
      await this.sleep(this.pollInterval);
    }
  }
}

// Create all agent workers
function createAgentWorkers() {
  return {
    researchWorker: new AgentWorker(getResearchAgent(), config.queue.researchQueueUrl),
    questionGenWorker: new AgentWorker(getQuestionGenerationAgent(), config.queue.questionGenQueueUrl),
    judgeWorker: new AgentWorker(getJudgeAgent(), config.queue.judgeQueueUrl),
    feedbackWorker: new AgentWorker(getQuestionGenerationAgent(), config.queue.feedbackQueueUrl),
  };
}
```

**Run**: `npm run worker:agents`

---

## 10. Providers (LLM, Cloud, Search)

### 10.1 LLM Provider System

**Interface** (`src/providers/llm/LLMProvider.ts`):
```typescript
interface ILLMProvider {
  readonly name: string;
  generateCompletion(prompt, systemPrompt?, options?): Promise<ILLMResponse>;
  streamCompletion(prompt, systemPrompt?, options?): AsyncGenerator<string>;
  isAvailable(): boolean;
  getModel(): string;
}
```

**Implementations**:
- `ClaudeProvider.ts` - Anthropic Claude (claude-sonnet-4-5-20250929)
- `OpenAIProvider.ts` - OpenAI GPT (gpt-4o)
- `GeminiProvider.ts` - Google Gemini (gemini-2.0-flash)
- `OllamaProvider.ts` - Local Ollama (llama3.2)

**Usage**:
```typescript
import { getLLMProvider } from './providers/llm';

const provider = getLLMProvider();  // Returns current active provider
const response = await provider.generateCompletion(prompt, systemPrompt, { maxTokens: 4096 });
```

**To add a new LLM provider**:
1. Create `src/providers/llm/NewProvider.ts` extending `BaseLLMProvider`
2. Implement `generateCompletion()` and `streamCompletion()`
3. Add to `LLMProviderFactory.ts` initialization
4. Add config in `src/config/index.ts`

### 10.2 Cloud Provider System

**Interfaces** (`src/providers/cloud/CloudProvider.ts`):

```typescript
// Storage (S3)
interface IStorageProvider {
  upload(key, body, contentType): Promise<string>;
  download(key): Promise<Buffer>;
  delete(key): Promise<void>;
  getSignedUrl(key, expiresIn?): Promise<string>;
  exists(key): Promise<boolean>;
}

// Queue (SQS)
interface IQueueProvider {
  sendMessage(queueUrl, message): Promise<string>;
  receiveMessages(queueUrl, maxMessages?, waitTimeSeconds?): Promise<QueueMessage[]>;
  deleteMessage(queueUrl, receiptHandle): Promise<void>;
}

// Pub/Sub (SNS)
interface IPubSubProvider {
  publish(topicArn, message, attributes?): Promise<string>;
}
```

**Usage**:
```typescript
import { getStorageProvider, getQueueProvider, getPubSubProvider } from './providers/cloud';

const storage = getStorageProvider();
const queue = getQueueProvider();
const pubsub = getPubSubProvider();
```

### 10.3 Search Provider System

**Interface** (`src/providers/search/SearchProvider.ts`):
```typescript
interface ISearchProvider {
  search(query, numResults?): Promise<SearchResponse>;
}
```

**Implementations**:
- `SerperProvider.ts` - Google Serper API
- `BraveProvider.ts` - Brave Search API

---

## 11. Middleware

### 11.1 Authentication (`src/middleware/auth.ts`)

```typescript
export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    throw AppError.unauthorized('No token provided');
  }
  
  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, config.auth.jwtSecret);
  
  const user = await User.findById(decoded.userId);
  if (!user) throw AppError.unauthorized('User not found');
  
  req.userId = user._id.toString();
  req.user = user;
  
  next();
});

export function generateToken(user: IUserDocument): string {
  return jwt.sign(
    { userId: user._id.toString(), email: user.email },
    config.auth.jwtSecret,
    { expiresIn: config.auth.jwtExpiresIn }
  );
}
```

### 11.2 Validation (`src/middleware/validate.ts`)

```typescript
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(validations.map(v => v.run(req)));
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw AppError.badRequest('Validation failed', errors.array());
    }
    
    next();
  };
};
```

**Usage in routes**:
```typescript
router.post('/register', validate([
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
]), register);
```

### 11.3 Error Handler (`src/middleware/errorHandler.ts`)

```typescript
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      ...(config.isDevelopment && { stack: err.stack }),
    });
  }
  
  // Mongoose validation errors
  if (err.name === 'ValidationError') { ... }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') { ... }
  
  // Default 500
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
};
```

---

## 12. Types & Message Schemas

### 12.1 Core Types (`src/types/index.ts`)

```typescript
// Enums
type GenerationStatus = 'pending' | 'clarifying' | 'researching' | 'generating' | 'completed' | 'failed';
type QuestionType = 'mcq' | 'short_answer' | 'long_answer' | 'true_false' | 'fill_blank';
type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'auto';
type OutputFormat = 'pdf' | 'docx' | 'json' | 'csv' | 'txt';
type MessageRole = 'user' | 'assistant' | 'system';

// LLM Types
interface ILLMOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stopSequences?: string[];
}

interface ILLMResponse {
  content: string;
  usage?: { inputTokens: number; outputTokens: number };
  finishReason?: string;
}
```

### 12.2 Message Types (`src/types/messageTypes.ts`)

**Purpose**: Zod schemas for agent message validation.

```typescript
// Message type enum
export type MessageType = 
  | 'RESEARCH_REQUEST'
  | 'RESEARCH_COMPLETE'
  | 'QUESTION_GENERATED'
  | 'QUESTION_REJECTED'
  | 'QUESTION_APPROVED'
  | 'USER_REGENERATION_REQUEST';

// Example: Research Request
export const ResearchRequestMessageSchema = z.object({
  messageType: z.literal('RESEARCH_REQUEST'),
  requestId: z.string().uuid(),
  timestamp: z.string().datetime(),
  payload: z.object({
    generationId: z.string(),
    clarificationData: ClarificationDataSchema,
    userRequirements: UserRequirementsSchema,
    topics: z.array(z.string()),
    sourceContentPreview: z.string(),
  }),
});

// Factory functions
export function createResearchRequest(...): ResearchRequestMessage {
  return {
    messageType: 'RESEARCH_REQUEST',
    requestId: uuidv4(),
    timestamp: new Date().toISOString(),
    payload: { ... },
  };
}
```

---

## 13. Utilities

### 13.1 AppError (`src/utils/AppError.ts`)

```typescript
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
  
  // Static factory methods
  static badRequest(message) { return new AppError(message, 400); }
  static unauthorized(message) { return new AppError(message, 401); }
  static forbidden(message) { return new AppError(message, 403); }
  static notFound(message) { return new AppError(message, 404); }
  static conflict(message) { return new AppError(message, 409); }
  static internal(message) { return new AppError(message, 500); }
  static serviceUnavailable(message) { return new AppError(message, 503); }
}
```

### 13.2 Helpers (`src/utils/helpers.ts`)

```typescript
// Async handler wrapper
export const asyncHandler = (fn: Function) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Other utilities
export function slugify(text: string): string { ... }
export function truncate(text: string, length: number): string { ... }
```

---

## 14. Testing

### 14.1 Test Structure

```
backend/__tests__/
├── agents/
│   └── BaseAgent.test.ts
├── types/
│   └── messageTypes.test.ts
└── ...
```

### 14.2 Running Tests

```bash
# Run all tests with coverage
npm test

# Run specific test file
npm test -- --testPathPattern=messageTypes.test.ts

# Watch mode
npm run test:watch

# Type checking only
npm run typecheck
```

---

## 15. Quick Reference: Where to Make Changes

### Adding a New API Endpoint

1. **Create/Update Controller** in `src/controllers/`
2. **Create/Update Route** in `src/routes/`
3. **Add validation** using express-validator
4. **Update route index** in `src/routes/index.ts`

### Adding a New Model

1. **Create model** in `src/models/NewModel.ts`
2. **Define interface** `INewModelDocument`
3. **Create schema** with indexes
4. **Export** in `src/models/index.ts`

### Adding a New LLM Provider

1. **Create provider** in `src/providers/llm/NewProvider.ts`
2. **Extend** `BaseLLMProvider`
3. **Add to factory** in `LLMProviderFactory.ts`
4. **Add config** in `src/config/index.ts`

### Adding a New Agent

1. **Create agent** in `src/services/agents/NewAgent.ts`
2. **Extend** `BaseAgent` and implement `IAgent`
3. **Define message types** in `src/types/messageTypes.ts`
4. **Add worker** in `src/workers/agentWorkerMain.ts`
5. **Add queue config** in `src/config/index.ts`

### Modifying Generation Flow

1. **V1 Flow**: `src/services/generation/GenerationOrchestrator.ts` → `startGeneration()`
2. **V2 Flow**: `src/services/generation/GenerationOrchestrator.ts` → `startMultiAgentGeneration()`
3. **AI Logic**: `src/services/ai/AIAgentService.ts`
4. **Prompts**: `src/services/ai/prompts.ts`

### Modifying Clarification Logic

1. **Model**: `src/models/Conversation.ts` → `isReadyToGenerate()`
2. **Controller**: `src/controllers/conversationController.ts` → `sendMessage()`
3. **AI Check**: `src/services/ai/AIAgentService.ts` → `checkIfHasFullContext()`

### Adding New Output Format

1. **Update enum** in `src/types/index.ts`
2. **Add generator** in `src/services/file/FileGeneratorService.ts`
3. **Update model** in `src/models/GeneratedFile.ts`

---

## Environment Variables Reference

```bash
# Server
NODE_ENV=development
PORT=5001
HOST=localhost

# Database
MONGODB_URI=mongodb://localhost:27017/questionify

# Authentication
JWT_SECRET=your-32-char-minimum-secret-key
JWT_EXPIRES_IN=7d

# Cloud Provider
CLOUD_PROVIDER=localstack
LOCALSTACK_ENDPOINT=http://localhost:4566
AWS_REGION=us-east-1

# S3
S3_BUCKET_NAME=questionify-files

# SQS Queues (V2 Multi-Agent)
SQS_RESEARCH_QUEUE_URL=http://localhost:4566/000000000000/research-requests-queue
SQS_QUESTION_GEN_QUEUE_URL=http://localhost:4566/000000000000/question-generation-queue
SQS_JUDGE_QUEUE_URL=http://localhost:4566/000000000000/judge-evaluation-queue
SQS_FEEDBACK_QUEUE_URL=http://localhost:4566/000000000000/feedback-queue

# LLM Provider
LLM_PROVIDER=claude
CLAUDE_API_KEY=sk-ant-...
CLAUDE_MODEL=claude-sonnet-4-5-20250929

# Search Provider
SEARCH_PROVIDER=serper
SERPER_API_KEY=...

# Agent Settings
JUDGE_QUALITY_THRESHOLD=85
MAX_REGENERATION_ATTEMPTS=5
```

---

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run dev` | Start API server with hot-reload |
| `npm run worker` | Start V1 SQS worker |
| `npm run worker:agents` | Start V2 agent workers |
| `npm run worker:all` | Start both V1 and V2 workers |
| `npm run build` | Compile TypeScript |
| `npm start` | Run production server |
| `npm test` | Run tests with coverage |
| `npm run typecheck` | Type-check without emitting |
| `npm run lint` | Run ESLint |

---

*This documentation is maintained by the Questionify technical team. For questions, refer to the codebase or contact the architecture team.*
