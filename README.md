# Questionify

[![Backend CI](https://github.com/sayantan007pal/Questionify.ai/actions/workflows/backend.yml/badge.svg)](https://github.com/sayantan007pal/Questionify.ai/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/sayantan007pal/Questionify.ai/actions/workflows/frontend.yml/badge.svg)](https://github.com/sayantan007pal/Questionify.ai/actions/workflows/frontend.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)

Questionify generates original assessment questions with a team of AI agents. You give it source material or a job description. A research agent studies the topic on the web, a generator writes the questions, and a judge agent scores each one and sends weak ones back for rewriting. Only questions that pass the judge reach you.

It has two pipelines:

- **Text questions**: MCQ, short answer, long answer, true/false and fill-in-the-blank questions written from your study material, at the difficulty you choose.
- **Coding questions**: algorithm problems matched to a job description, each with test cases, starter code and reference solutions in Python, JavaScript, Java, C++ and C. If you turn on code execution, the solutions run against the test cases on [Judge0](https://judge0.com), and a question is approved only when every run passes.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Development](#development)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Multi-agent generation.** Research, generation and judge agents run as separate workers and talk through message queues, so you can scale each one on its own and a crash loses no work.
- **Quality gate.** The judge scores every question. A question below the threshold goes back to the generator with feedback, up to a set number of attempts.
- **Clarification before generation.** A short chat with the AI pins down topic, audience and question mix before any questions are written.
- **Live progress.** Questions are saved as soon as they are approved and show up in the UI while the run is still going.
- **Edit and regenerate.** Edit any question by hand, or ask the AI to regenerate one or several with your feedback.
- **Export.** Download questions as PDF, DOCX, JSON, CSV or TXT. Coding questions export as JSON.
- **Swappable providers.** Choose the LLM (Claude, OpenAI, Gemini, Ollama), the web search (Serper, Brave) and the cloud (AWS or LocalStack) in configuration.
- **Optional similarity check.** OpenAI embeddings can flag coding questions that are too close to existing ones.

## How it works

```text
                     ┌──────────────┐
  Next.js UI  ──────▶│  Express API │──── MongoDB
                     └──────┬───────┘
                            │ SQS
       ┌────────────────────┴─────────────────────┐
       ▼ text questions                            ▼ coding questions
  Research ─▶ Question Gen ─▶ Judge        JD Analysis ─▶ Coding Research
                   ▲            │                 ─▶ Coding Question Gen ─▶ Coding Judge
                   └─ feedback ─┘                          ▲                    │
                                                           └──── feedback ──────┘
```

1. The API saves the request in MongoDB and puts a message on the first queue of the pipeline.
2. Each agent worker reads its queue, does its job and passes the result to the next queue.
3. The judge approves or rejects each question. A rejected question goes to the feedback queue and is regenerated, up to `MAX_REGENERATION_ATTEMPTS` times (`MAX_CODING_REGENERATION_ATTEMPTS` for coding questions).
4. The frontend polls the API for progress and shows approved questions as they arrive.

The design is covered in more depth in [docs/V2_MULTI_AGENT.md](docs/V2_MULTI_AGENT.md) and [docs/V3_coding_questions.md](docs/V3_coding_questions.md).

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, Redux Toolkit, Tailwind CSS, Storybook |
| Backend | Node.js 20, Express, TypeScript, Mongoose, Zod |
| Database | MongoDB |
| Messaging and storage | SQS (LocalStack in development) or a MongoDB queue, and S3-compatible storage |
| LLM | Anthropic Claude, OpenAI, Google Gemini, Ollama |
| Web search | Serper, Brave Search |
| Code execution | OnlineCompiler.io (optional) |

## Getting started

### Prerequisites

- Node.js 20 or later
- Docker and Docker Compose
- An API key for at least one LLM provider and one search provider

### 1. Clone the repository

```bash
git clone https://github.com/sayantan007pal/Questionify.ai.git
cd Questionify.ai
```

### 2. Start MongoDB and LocalStack

```bash
docker compose -f infrastructure/docker-compose.yml up -d
```

Starting the containers does not create the AWS resources. When LocalStack is healthy, create the S3 bucket and SQS queues:

```bash
LOCALSTACK_CONTAINER=questionify-localstack bash infrastructure/localstack/init-all.sh
```

The scripts run `awslocal` inside the container through `docker exec`. `LOCALSTACK_CONTAINER` names the container. Without it, the scripts look for a container called `selectprism-localstack`. If you use Podman, make sure a real `docker` command is on your `PATH`, because the scripts run in bash and can't see a shell alias. LocalStack also logs errors from these scripts when it starts, because it runs them inside the container where `docker` doesn't exist. You can ignore those errors.

### 3. Configure the backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set your LLM and search API keys. The defaults already point at the local MongoDB and LocalStack. See [Configuration](#configuration).

### 4. Run the backend

The API and the agent workers are separate processes. Run each in its own terminal from `backend/`:

```bash
npm run dev          # API on http://localhost:5001
npm run worker:all   # text and coding agent workers
```

Without the workers, requests are queued but no questions are generated.

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

Open http://localhost:3000, register an account, and start a generation from the dashboard.

## Configuration

The backend reads its settings from `backend/.env` and checks them with Zod when it starts. It exits with an error if a setting is invalid. [backend/.env.example](backend/.env.example) lists every setting with comments. The main ones:

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | API port | `5000` (`5001` in `.env.example`) |
| `MONGODB_URI` | MongoDB connection string | required |
| `JWT_SECRET` | Secret for signing auth tokens, at least 32 characters | required |
| `CLOUD_PROVIDER` | `localstack` or `aws` | `localstack` |
| `LLM_PROVIDER` | `claude`, `openai`, `gemini` or `ollama` | `claude` |
| `CLAUDE_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `OLLAMA_BASE_URL` | Credentials for the chosen LLM provider | none |
| `SEARCH_PROVIDER` | `serper` or `brave` | `serper` |
| `SERPER_API_KEY`, `BRAVE_API_KEY` | Credentials for the chosen search provider | none |
| `SQS_*_QUEUE_URL` | One URL per agent queue. The LocalStack values in `.env.example` work as they are. | none |
| `JUDGE_QUALITY_THRESHOLD` | Lowest judge score (0–100) at which a text question is approved | `85` |
| `CODING_JUDGE_QUALITY_THRESHOLD` | The same threshold for coding questions | `80` |
| `ENABLE_CODE_EXECUTION` | Run coding solutions against their test cases on OnlineCompiler.io | `false` |
| `ONLINECOMPILER_API_URL`, `ONLINECOMPILER_API_KEY` | Code runner address and its free key. Any server that accepts Judge0 requests works. | `https://api.onlinecompiler.io/api/judge0`, none |
| `ENABLE_SIMILARITY_CHECK` | Flag near-duplicate coding questions with OpenAI embeddings | `false` |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | API rate limit | `900000`, `100` |
| `FRONTEND_URL` | Origin allowed by CORS outside development. In development the API allows `localhost:3000`, `3001` and `5173`. | none |

The frontend calls the API at `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:5001/api`.

## API reference

All endpoints are under `/api`. Every endpoint except register, login and health needs an `Authorization: Bearer <token>` header. A user can only access their own generations.

<details>
<summary><strong>Auth</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Log in and receive a token |
| GET | `/auth/me` | Get the current user |
| POST | `/auth/logout` | Log out |
| PUT | `/auth/password` | Change password |

</details>

<details>
<summary><strong>Generations</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/generations` | Create a text-question generation from source content |
| GET | `/generations` | List your generations |
| GET | `/generations/:id` | Get a generation |
| GET | `/generations/:id/progress` | Get pipeline progress |
| PUT | `/generations/:id/requirements` | Update requirements |
| POST | `/generations/:id/start` | Start generation, or retry a failed one. Needs at least 2 clarification rounds, or the AI's confirmation that it has enough context. |
| DELETE | `/generations/:id` | Delete a generation |
| POST | `/generations/coding` | Create a coding-question generation from a job description (1–15 questions) |
| GET | `/generations/coding/list` | List your coding generations |

</details>

<details>
<summary><strong>Clarification</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/conversations/:generationId/start` | Start the clarification chat |
| POST | `/conversations/:generationId/message` | Send a message |
| GET | `/conversations/:generationId` | Get the conversation |
| GET | `/conversations/:generationId/status` | Get clarification status |
| DELETE | `/conversations/:generationId` | Clear the conversation |

</details>

<details>
<summary><strong>Questions</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/questions/generation/:generationId` | List the questions of a generation |
| GET | `/questions/:id` | Get a question |
| PUT | `/questions/:id` | Edit a question |
| POST | `/questions/:id/regenerate` | Regenerate a question, with optional feedback |
| POST | `/questions/generation/:generationId/regenerate` | Regenerate several questions |
| DELETE | `/questions/:id` | Delete a question |

</details>

<details>
<summary><strong>Coding questions</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/coding-questions/:generationId` | List the coding questions of a generation |
| GET | `/coding-questions/:generationId/status` | Get pipeline status |
| GET | `/coding-questions/:generationId/export` | Export approved questions as JSON |
| GET | `/coding-questions/question/:questionId` | Get a question with solutions and test cases |
| POST | `/coding-questions/question/:questionId/execute` | Run one language's solution on Judge0 |
| POST | `/coding-questions/question/:questionId/execute-all` | Run the solutions in all five languages |

</details>

<details>
<summary><strong>Files</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/files/generate` | Generate export files (`pdf`, `docx`, `json`, `csv`, `txt`) |
| GET | `/files/generation/:generationId` | List the files of a generation |
| GET | `/files/:id/download` | Get a signed download URL |
| GET | `/files/:id/stream` | Stream a file |
| DELETE | `/files/:id` | Delete a file |

</details>

<details>
<summary><strong>Health</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Liveness check |
| GET | `/health/full` | Status of the database, queues and providers |
| GET | `/health/metrics` | Memory and CPU use of the API process |
| GET | `/health/config` | Non-secret configuration |

</details>

## Development

Common scripts:

| Where | Command | What it does |
| --- | --- | --- |
| `backend/` | `npm run dev` | API with hot reload |
| `backend/` | `npm run worker:agents` / `worker:coding-agents` / `worker:all` | Text workers, coding workers, or both |
| `backend/` | `npm test` | Jest tests with coverage |
| `backend/` | `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `backend/` | `npm run build && npm start` | Production build and API server |
| `frontend/` | `npm run dev` / `build` / `start` | Next.js dev server, build, production server |
| `frontend/` | `npm run lint` / `npm run typecheck` | Next.js lint / TypeScript checks |

The backend tests use [supertest](https://github.com/ladjs/supertest) and need a running MongoDB. By default they use `mongodb://localhost:27017/questionify-test`, and you can point them elsewhere with `TEST_MONGODB_URI`. They never use your dev database or a paid LLM API. They cover the API, the agents, the worker and the JSON parsing.

GitHub Actions runs lint, type checks, tests and a build for each app on every push and pull request to `main` that touches it. The workflows are in [.github/workflows](.github/workflows).

## Project structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        # Environment validation, database, logger
│   │   ├── controllers/   # Route handlers
│   │   ├── middleware/    # Auth, validation, error handling
│   │   ├── models/        # Mongoose schemas
│   │   ├── providers/     # LLM, search and cloud (S3, SQS, MongoDB queue) adapters
│   │   ├── routes/        # Express routers
│   │   ├── services/
│   │   │   ├── agents/      # Research, generation and judge agents (text and coding)
│   │   │   ├── ai/          # Prompts and clarification logic
│   │   │   ├── code/        # Judge0 client
│   │   │   ├── file/        # PDF, DOCX, CSV, JSON and TXT export
│   │   │   ├── generation/  # Starts the text pipeline
│   │   │   ├── research/    # Web research
│   │   │   └── similarity/  # Embedding similarity check
│   │   ├── types/         # Shared types and Zod message schemas
│   │   ├── utils/         # Errors, JSON repair, helpers
│   │   └── workers/       # Queue consumers for each agent
│   └── __tests__/
├── frontend/
│   └── src/
│       ├── app/           # Pages: dashboard, generate, generate-coding, generations
│       ├── components/
│       ├── lib/           # API client and utilities
│       └── store/         # Redux slices
├── infrastructure/        # Docker Compose and LocalStack setup scripts
└── docs/                  # Architecture and design documents
```

## Documentation

- [V2 multi-agent architecture](docs/V2_MULTI_AGENT.md)
- [V3 coding questions](docs/V3_coding_questions.md)
- [Backend technical notes](docs/backend.md)
- [Frontend technical notes](docs/frontend.md)
- [Deploying to a free Oracle Cloud VM](deploy/README.md)

## Contributing

Contributions are welcome. For anything larger than a small fix, please open an issue first so we can agree on the approach.

1. Fork the repository and create a branch from `main`.
2. Make your change and add tests for new behaviour.
3. Check that `npm run lint`, `npm run typecheck` and `npm test` pass in each app you changed.
4. Open a pull request that describes the change and links the issue.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
