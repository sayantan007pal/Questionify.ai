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
docker-compose up -d

# Run development server
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

## Architecture

This backend follows a modular monolith architecture with SOLID principles:

- **Controllers**: Handle HTTP requests/responses
- **Services**: Business logic layer
- **Providers**: Cloud and AI provider abstractions
- **Models**: MongoDB schemas
- **Middleware**: Auth, validation, error handling

## API Documentation

See [API.md](../docs/API.md) for detailed endpoint documentation.
