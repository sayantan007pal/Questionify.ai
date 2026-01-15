# Questionify Backend

Express.js TypeScript backend API with MongoDB, Docker support, and CI/CD pipeline.

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- Docker & Docker Compose (optional, for containerized development)

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
```

### Development

```bash
# Start development server with hot reload
npm run dev

# Or use Docker Compose (includes MongoDB)
npm run docker:up
```

The API will be available at `http://localhost:4000`

### Building for Production

```bash
# Build TypeScript
npm run build

# Start production server
npm start
```

## 🐳 Docker

### Build Image

```bash
npm run docker:build
# or
docker build -t questionify-backend .
```

### Run with Docker Compose

```bash
# Start all services (MongoDB + Backend)
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

### Run Standalone Container

```bash
docker run -p 4000:4000 --env-file .env questionify-backend
```

## 📁 Project Structure

```
questionify-backend/
├── src/
│   ├── app.ts              # Application entry point
│   ├── config/             # Configuration files
│   ├── core/               # Core classes (BaseService, BaseController)
│   ├── infrastructure/     # Database, middleware, providers
│   ├── modules/            # Feature modules
│   └── shared/             # Shared types, validators, constants
├── Dockerfile              # Production Docker build
├── docker-compose.yml      # Local development with MongoDB
├── package.json
├── tsconfig.json
└── .env.example
```

## 🔧 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build TypeScript to JavaScript |
| `npm start` | Run production server |
| `npm run lint` | Run ESLint and fix issues |
| `npm run lint:check` | Check for lint errors |
| `npm run type-check` | Run TypeScript type checking |
| `npm test` | Run tests |
| `npm run docker:build` | Build Docker image |
| `npm run docker:up` | Start Docker Compose services |
| `npm run docker:down` | Stop Docker Compose services |

## 🔐 Environment Variables

See [.env.example](.env.example) for all available environment variables.

Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `4000` |
| `MONGODB_URI` | MongoDB connection string | - |
| `JWT_SECRET` | JWT signing secret | - |
| `AI_PROVIDER` | AI provider (openai, anthropic, etc.) | `openai` |
| `OPENAI_API_KEY` | OpenAI API key | - |

## 🚀 Deployment

### GitHub Actions

The project includes a CI/CD pipeline (`.github/workflows/ci.yml`) that:

1. Runs linting and type checking
2. Builds the application
3. Runs tests
4. Builds Docker image
5. Deploys (configure your deployment target)

### Manual Deployment

1. Build the Docker image:
   ```bash
   docker build -t questionify-backend:latest .
   ```

2. Push to your registry (Docker Hub, ECR, GCR, etc.)

3. Deploy to your platform (ECS, Kubernetes, Railway, etc.)

## 📝 API Documentation

API is available at `http://localhost:4000/api/v1`

Health check: `GET /health`

## 📦 Shared Code

The `src/shared/` directory contains shared types, validators, and constants that are also used by the frontend. When making changes to shared code, ensure the frontend project is updated accordingly.

## 📄 License

UNLICENSED - Private
