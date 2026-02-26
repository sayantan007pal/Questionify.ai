# Questionify

<div align="center">
  <img src="docs/logo.png" alt="Questionify Logo" width="200" />
  <h3>AI-Powered Question Generation Platform</h3>
  <p>Generate unique, research-backed assessment questions through AI, eliminating plagiarism while ensuring comprehensive concept coverage.</p>
</div>

---

## 🌟 Features

- **🤖 AI-Powered Generation** - Leverages multiple LLM providers (Claude, GPT, Gemini, Llama) for intelligent question synthesis.
- **🔬 V2 Multi-Agent Flow** - Advanced orchestrator with specialized agents (Research, Question Generation, Judge) for higher quality and reliability.
- **🔄 Incremental Saving & Real-time Progress** - Questions are saved and displayed as they are generated.
- **🛡️ Robust Error Handling** - Enhanced AI JSON parsing limits and prompt strengthening to prevent generation failures.
- **💬 Smart Clarification** - AI-driven conversation to understand your exact requirements.
- **📊 Multiple Difficulty Levels** - Easy, Medium, Hard, or Auto-detect based on content.
- **📝 Diverse Question Types** - MCQ, Short Answer, Long Answer, True/False, Fill-in-the-blank.
- **📜 Full History View** - Access and manage all your past generations from the dashboard.
- **📥 Multiple Export Formats** - PDF, DOCX, JSON, CSV, TXT.
- **☁️ Cloud Agnostic** - Works with AWS, GCP, Azure, or LocalStack for local development.

## 🏗️ Architecture

```
questionify/
├── frontend/           # Next.js 14 web application
├── backend/            # Node.js Express API server
└── infrastructure/     # Docker, LocalStack, deployment configs
```

### Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | Next.js 14, Tailwind CSS, Redux Toolkit, Framer Motion |
| **Backend** | Node.js, Express, TypeScript, Mongoose |
| **Database** | MongoDB Atlas |
| **AI/LLM** | Claude, OpenAI, Gemini, Ollama |
| **Search** | Serper API, Brave Search |
| **Cloud** | AWS S3/SQS/SNS (LocalStack for dev) |

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- MongoDB (local or Atlas)

### 1. Clone the Repository

```bash
git clone https://github.com/sayantan007pal/Questionify.ai.git
cd Questionify.ai
```

### 2. Start Infrastructure

```bash
cd infrastructure
docker-compose up -d
```

This starts MongoDB and LocalStack (S3, SQS, SNS).

### 3. Setup Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys
npm run dev
```

### 4. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

### 5. Open the Application

Navigate to `http://localhost:3000`

## 📁 Project Structure

### Backend

```
backend/src/
├── config/           # Configuration and database
├── controllers/      # Route handlers
├── middleware/       # Auth, validation, error handling
├── models/           # Mongoose schemas
├── providers/        # LLM, Search, Cloud abstractions
├── routes/           # Express routes
├── services/         # Business logic
├── services/         # Business logic
│   ├── ai/          # AI agent services (AIAgentService)
│   ├── agents/      # Specialized Agents (QuestionGeneration, Judge, Research)
│   ├── research/    # Web research service
│   ├── generation/  # Orchestration
│   └── file/        # File generation
├── types/           # TypeScript definitions
└── utils/           # Helper functions
```

### Frontend

```
frontend/src/
├── app/             # Next.js App Router (dashboard, generate, generations)
├── components/      # React components
├── lib/             # API client and utilities
├── store/           # Redux state management
├── styles/          # Global CSS
└── types/           # TypeScript types
```

## 🔧 Configuration

### Environment Variables

See `.env.example` for all available options:

| Variable | Description |
|----------|-------------|
| `NODE_ENV` | development, production, test |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for JWT tokens |
| `LLM_PROVIDER` | claude, openai, gemini, ollama |
| `CLAUDE_API_KEY` | Anthropic Claude API key |
| `OPENAI_API_KEY` | OpenAI API key |
| `GEMINI_API_KEY` | Google AI API key |
| `SEARCH_PROVIDER` | serper, brave |
| `SERPER_API_KEY` | Serper search API key |
| `CLOUD_PROVIDER` | aws, gcp, azure |

## 📖 API Documentation

### Auth Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout user |

### Generation Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generations` | Create new generation |
| GET | `/api/generations` | List all generations |
| GET | `/api/generations/:id` | Get generation details |
| POST | `/api/generations/:id/start` | Start generation process |

### Question Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/questions/generation/:id` | Get questions for generation |
| PUT | `/api/questions/:id` | Update question |
| POST | `/api/questions/:id/regenerate` | Regenerate question with AI |

### File Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/files/generate` | Generate output files |
| GET | `/api/files/:id/download` | Get download URL |

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 🚢 Deployment

### Using Docker

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Manual Deployment

1. Build backend: `cd backend && npm run build`
2. Build frontend: `cd frontend && npm run build`
3. Deploy to your cloud provider

## 📄 License

This project is licensed under the Apache License, Version 2.0 - See [LICENSE](LICENSE) for details.

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

---

<div align="center">
  <p>Made with ❤️ by Sayantan Pal</p>
</div>
