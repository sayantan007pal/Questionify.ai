# Questionify.ai 🎯

> AI-powered interview platform with Rubric-Based AI Evaluation

[![Backend Build](https://img.shields.io/badge/backend-passing-brightgreen)](./questionify-backend)
[![Frontend Build](https://img.shields.io/badge/frontend-passing-brightgreen)](./questionify-frontend)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4+-blue)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green)](https://nodejs.org/)

---

## 📁 Project Structure

This repository contains two independently deployable applications:

```text
questionify.ai/
├── questionify-backend/     # Express.js TypeScript API
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── core/            # Core classes (BaseService, BaseController)
│   │   ├── infrastructure/  # Database, middleware, providers
│   │   ├── modules/         # Feature modules
│   │   └── shared/          # Shared types, validators, constants
│   ├── Dockerfile           # Production Docker build
│   ├── docker-compose.yml   # Local dev with MongoDB
│   └── README.md            # Backend documentation
│
├── questionify-frontend/    # Next.js 14+ TypeScript app
│   ├── src/
│   │   ├── app/             # Next.js App Router pages
│   │   ├── components/      # React components
│   │   ├── lib/             # Utility functions
│   │   ├── store/           # Redux store
│   │   └── shared/          # Shared types, validators, constants
│   ├── Dockerfile           # Production Docker build
│   └── README.md            # Frontend documentation
│
└── implementation plans/    # Project documentation
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- npm 10+
- MongoDB (local or cloud)

### Backend

```bash
cd questionify-backend
npm install
cp .env.example .env
npm run dev
```

Backend will be available at `http://localhost:4000`

### Frontend

```bash
cd questionify-frontend
npm install
cp .env.example .env.local
npm run dev
```

Frontend will be available at `http://localhost:3000`

## 🐳 Docker Deployment

### Backend with MongoDB

```bash
cd questionify-backend
docker-compose up -d
```

### Frontend

```bash
cd questionify-frontend
docker build -t questionify-frontend .
docker run -p 3000:3000 questionify-frontend
```

## 🏗️ Architecture

### Backend Architecture

The backend follows a **modular monolith** architecture with clean separation:

- **Modules**: Feature-based organization (auth, evaluation, interview, etc.)
- **Core**: Base classes for services and controllers
- **Infrastructure**: Database models, providers, middleware
- **Shared**: Types, validators, constants shared across modules

### Type System

The project uses a hybrid typing approach for Mongoose:

- **Mongoose Models**: Use `Types.ObjectId` for document references
- **API Types**: Use `string` IDs (after `toJSON` transformation)
- **Runtime Safety**: `toJSON` transforms automatically convert ObjectId → string

### AI Provider Architecture

AI providers are designed as pluggable modules using native `fetch`:

| Provider | Status | SDK Required |
|----------|--------|--------------|
| OpenAI | ✅ Ready | No (REST API) |
| Anthropic | ✅ Ready | No (REST API) |
| Google Gemini | ✅ Ready | No (REST API) |
| Azure OpenAI | ✅ Ready | No (REST API) |
| Ollama | ✅ Ready | No (REST API) |
| Custom LLM | ✅ Ready | No (REST API) |

> **Note**: AI providers and storage providers are excluded from TypeScript compilation by design. They use dynamic imports for optional cloud SDK dependencies.

## 📦 Shared Code

Both projects contain a `src/shared/` directory with:

- **Types**: Shared interfaces and type definitions
- **Validators**: Common validation schemas (Zod)
- **Constants**: Application-wide constants

When making changes to shared code, ensure both projects are updated accordingly.

## 🔧 Development Commands

### Backend

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run type-check   # Run TypeScript type checking
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
npm run format       # Format with Prettier
npm run test         # Run tests
```

### Frontend

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run lint         # Run ESLint
npm run format       # Format with Prettier
```

## 🔧 CI/CD

Both projects include GitHub Actions workflows (`.github/workflows/ci.yml`) that:

1. Run linting and type checking
2. Build the application
3. Build Docker images
4. Deploy (configure your deployment target)

## 📚 Documentation

- [Backend README](./questionify-backend/README.md)
- [Frontend README](./questionify-frontend/README.md)

## 🛠️ Tech Stack

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 20+ | Runtime |
| Express.js | 4.x | Web framework |
| TypeScript | 5.4+ | Type safety |
| MongoDB | 7.x | Database |
| Mongoose | 8.x | ODM |
| Zod | 3.x | Validation |
| Winston | 3.x | Logging |

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 14+ | React framework |
| React | 18 | UI library |
| TypeScript | 5.4+ | Type safety |
| TailwindCSS | 3.x | Styling |
| Redux Toolkit | 2.x | State management |
| Radix UI | Latest | Accessible components |

## ⚙️ Environment Configuration

### Backend Environment Variables

```env
# Server
PORT=4000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/questionify

# Auth
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=7d

# AI Providers (configure as needed)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GEMINI_API_KEY=AI...
```

See `.env.example` files for complete configuration options.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

UNLICENSED - Private
