# Questionify Frontend

Next.js 14+ TypeScript frontend application with Docker support and CI/CD pipeline.

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- Docker (optional, for containerized deployment)

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Edit .env.local with your configuration
```

### Development

```bash
# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

## 🐳 Docker

### Build Image

```bash
npm run docker:build
# or
docker build -t questionify-frontend .
```

### Run Container

```bash
docker run -p 3000:3000 questionify-frontend
```

### With Environment Variables

```bash
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://your-api-url/api/v1 \
  questionify-frontend
```

## 📁 Project Structure

```text
questionify-frontend/
├── src/
│   ├── app/                # Next.js App Router pages
│   ├── components/         # React components
│   │   └── ui/             # UI component library
│   ├── lib/                # Utility functions
│   ├── store/              # Redux store
│   ├── styles/             # Global styles
│   └── shared/             # Shared types, validators, constants
├── public/                 # Static assets
├── Dockerfile              # Production Docker build
├── next.config.mjs         # Next.js configuration
├── tailwind.config.ts      # TailwindCSS configuration
├── package.json
├── tsconfig.json
└── .env.example
```

## 🔧 Available Scripts

| Script | Description |
| ------ | ----------- |
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Run production server |
| `npm run lint` | Run ESLint and fix issues |
| `npm run lint:check` | Check for lint errors |
| `npm run type-check` | Run TypeScript type checking |
| `npm run docker:build` | Build Docker image |
| `npm run docker:run` | Run Docker container |

## 🔐 Environment Variables

See [.env.example](.env.example) for all available environment variables.

| Variable | Description | Default |
| -------- | ----------- | ------- |
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:4000/api/v1` |
| `NEXT_PUBLIC_APP_NAME` | Application name | `Questionify` |

## 🚀 Deployment

### GitHub Actions

The project includes a CI/CD pipeline (`.github/workflows/ci.yml`) that:

1. Runs linting and type checking
2. Builds the application
3. Builds Docker image
4. Deploys (configure your deployment target)

### Vercel (Recommended)

1. Connect your repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push

### Docker Deployment

1. Build the Docker image:

   ```bash
   docker build -t questionify-frontend:latest .
   ```

2. Push to your registry (Docker Hub, ECR, GCR, etc.)

3. Deploy to your platform (ECS, Kubernetes, Cloud Run, etc.)

## 📦 Shared Code

The `src/shared/` directory contains shared types, validators, and constants that are also used by the backend. When making changes to shared code, ensure the backend project is updated accordingly.

## 🎨 UI Components

This project uses:

- **Radix UI** - Accessible component primitives
- **TailwindCSS** - Utility-first CSS framework
- **Lucide Icons** - Beautiful icons

## 📄 License

UNLICENSED - Private
