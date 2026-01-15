# Questionify Backend

AI-Powered Question Generation Platform - Backend Service

## Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js with TypeScript
- **Database**: MongoDB with Mongoose
- **Cloud**: AWS (S3, SNS, SQS) - Cloud-agnostic design
- **AI Providers**: Claude, OpenAI, Gemini, Ollama (Llama/Qwen)

## Getting Started

### Prerequisites

- Node.js 20+
- MongoDB (local or Atlas)
- Docker & Docker Compose (for LocalStack)

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.example` to `.env` and configure your settings.

### Development

```bash
# Start LocalStack (S3, SQS, SNS)
cd infrastructure/localstack && docker-compose up -d

# Create SQS queue (if not auto-created)
aws --endpoint-url=http://localhost:4566 sqs create-queue --queue-name generation-queue --region us-east-1

# Run API server
npm run dev

# Run worker (separate terminal) - for async generation processing
npm run worker
```

### Production Build

```bash
npm run build
npm start

# Start worker in production
npm run start:worker
```

## Architecture

This backend follows a modular monolith architecture with SOLID principles:

- **Controllers**: Handle HTTP requests/responses
- **Services**: Business logic layer
- **Providers**: Cloud and AI provider abstractions
- **Models**: MongoDB schemas
- **Middleware**: Auth, validation, error handling
- **Workers**: Background job processors (SQS consumers)

## Key Features

### Mandatory Clarification Flow
Before question generation, users must complete a clarification process:
- Minimum 2 conversation rounds with AI
- OR AI confirms it has sufficient context
- Ensures high-quality, targeted question generation

### Async Processing
- Generation jobs are queued to SQS
- Worker process polls and processes jobs asynchronously
- Prevents API timeouts for long-running AI operations
- Supports horizontal scaling of workers

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start API server with hot-reload |
| `npm run worker` | Start SQS worker with hot-reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run production API server |
| `npm run start:worker` | Run production worker |
| `npm run typecheck` | Type-check without emitting |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests with coverage |

## API Documentation

See [API.md](../docs/API.md) for detailed endpoint documentation.
