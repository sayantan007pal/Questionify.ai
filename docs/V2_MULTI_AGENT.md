# Questionify V2 - Multi-Agent Architecture

## Overview

Questionify V2 introduces a **multi-agent architecture** for question generation that uses asynchronous message passing between specialized agents. This enables:

- **Quality Assurance**: Every question is evaluated by a Judge Agent before approval
- **Iterative Refinement**: Questions can be regenerated based on quality feedback
- **Scalability**: Each agent can be scaled independently
- **Resilience**: Message queues ensure no work is lost on failures

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Orchestrator                              │
│  - Initiates workflow after clarification                        │
│  - Creates RequestTracking record                                │
│  - Publishes to Research Queue                                   │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Research Agent                              │
│  - Performs web research using Serper/Brave                      │
│  - Searches for industry standards                               │
│  - Publishes ResearchCompleteMessage                             │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                Question Generation Agent                         │
│  - Generates questions using AI (Claude/GPT/Gemini)              │
│  - Publishes individual questions to Judge                       │
│  - Handles regeneration with feedback                            │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Judge Agent                                 │
│  - Multi-criteria quality evaluation                             │
│  - Independent research for industry standards                   │
│  - Routes to Approval or Feedback queue                          │
└───────────┬─────────────────────────────────┬───────────────────┘
            │                                 │
    ┌───────▼───────┐               ┌────────▼────────┐
    │ Approval Queue│               │  Feedback Queue │
    │  (Approved)   │               │   (Rejected)    │
    └───────┬───────┘               └────────┬────────┘
            │                                 │
            ▼                                 │
    ┌───────────────┐                         │
    │   Database    │◄────────────────────────┘
    │ (Question w/  │         (Back to Generation
    │   status)     │          for refinement)
    └───────────────┘
```

## Message Types

| Message | From | To | Purpose |
|---------|------|-----|---------|
| `RESEARCH_REQUEST` | Orchestrator | Research Agent | Start research phase |
| `RESEARCH_COMPLETE` | Research Agent | Question Gen Agent | Research data ready |
| `QUESTION_GENERATED` | Question Gen Agent | Judge Agent | Individual question for review |
| `QUESTION_APPROVED` | Judge Agent | Approval Queue | Question passed quality check |
| `QUESTION_REJECTED` | Judge Agent | Question Gen Agent | Question needs refinement |
| `USER_REGENERATION_REQUEST` | Frontend | Question Gen Agent | User-triggered regeneration |

## SQS Queues

| Queue | Purpose | DLQ |
|-------|---------|-----|
| `research-requests-queue` | Research Agent input | ✅ |
| `question-generation-queue` | Question Gen Agent input | ✅ |
| `judge-evaluation-queue` | Judge Agent input | ✅ |
| `feedback-queue` | Rejected questions for regen | ✅ |
| `approval-queue` | Approved questions | ✅ |
| `user-update-queue` | Frontend notifications | ✅ |

## Quality Evaluation Criteria

The Judge Agent evaluates questions on 6 criteria (0-100 each):

1. **Requirements Alignment** (25%) - Does it match user requirements?
2. **Research Accuracy** (15%) - Is content factually accurate?
3. **Difficulty Match** (15%) - Appropriate difficulty level?
4. **Uniqueness** (15%) - Original and not plagiarized?
5. **Clarity & Grammar** (15%) - Well-written and clear?
6. **Industry Standards** (15%) - Follows best practices?

**Threshold**: Questions scoring ≥85 (configurable) are approved.

## Running the System

### Start All Services

```bash
# Terminal 1: Start LocalStack (SQS)
cd infrastructure && docker-compose up -d

# Terminal 2: Start Backend API
cd backend && npm run dev

# Terminal 3: Start V1 Worker
cd backend && npm run worker

# Terminal 4: Start V2 Agent Workers
cd backend && npm run worker:agents

# Terminal 5: Start Frontend
cd frontend && npm run dev
```

### Or use Combined Worker

```bash
cd backend && npm run worker:all
```

## API Endpoints

### V2 Multi-Agent Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/requests/:generationId/start` | Start V2 workflow |
| GET | `/api/requests/:requestId/status` | Poll pipeline status |
| GET | `/api/requests/:requestId/questions` | Get approved questions |
| PUT | `/api/requests/questions/:questionId/edit` | Manual edit |
| POST | `/api/requests/questions/:questionId/regenerate` | Trigger regen |
| POST | `/api/requests/questions/bulk-regenerate` | Bulk regeneration |
| GET | `/api/requests/agents/health` | Agent health status |

### Monitoring Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Simple health check |
| GET | `/api/health/full` | Comprehensive health status |
| GET | `/api/health/metrics` | API process memory and CPU |
| GET | `/api/health/config` | Public configuration |

## Configuration

### Environment Variables

```bash
# Agent Quality Settings
JUDGE_QUALITY_THRESHOLD=85      # Minimum score to approve (0-100)
MAX_REGENERATION_ATTEMPTS=5     # Max retry attempts

# Frontend Polling
FRONTEND_POLL_INTERVAL=3000     # Polling interval in ms

# Queue URLs (LocalStack)
SQS_RESEARCH_QUEUE_URL=http://localhost:4566/000000000000/research-requests-queue
SQS_QUESTION_GEN_QUEUE_URL=http://localhost:4566/000000000000/question-generation-queue
SQS_JUDGE_QUEUE_URL=http://localhost:4566/000000000000/judge-evaluation-queue
SQS_FEEDBACK_QUEUE_URL=http://localhost:4566/000000000000/feedback-queue
SQS_APPROVAL_QUEUE_URL=http://localhost:4566/000000000000/approval-queue
SQS_USER_UPDATE_QUEUE_URL=http://localhost:4566/000000000000/user-update-queue
```

## Frontend Integration

### Polling Hook

```tsx
import { useRequestPolling } from '@/hooks';

function GenerationProgress({ requestId }) {
  const { data, isLoading, error, isPolling } = useRequestPolling(requestId, {
    interval: 3000,
    onComplete: (data) => console.log('Complete!', data),
  });

  return <PipelineStatus tracking={data} />;
}
```

### Components

- `PipelineStatus` - Visual pipeline progress
- `QuestionCard` - Question with status badge and actions
- `RegenerationModal` - Feedback input for regeneration
- `AgentHealthDashboard` - Agent monitoring

## Testing

```bash
# Run all tests
npm test

# Run specific test file
npm test -- --testPathPattern=messageTypes.test.ts

# Watch mode
npm run test:watch
```

## Microservices Migration

The implementation is designed for easy extraction to microservices:

1. **Each agent implements `IAgent` interface**
2. **All communication is message-based via SQS**
3. **Configuration is externalized**
4. **Workers are independent processes**

To extract an agent:
1. Copy agent + worker code to new repo
2. Configure queue URLs
3. Deploy independently
4. Scale as needed

## Troubleshooting

### Queues Not Created
```bash
# Manually run init script
chmod +x infrastructure/localstack/init-aws.sh
./init-aws.sh
```

### Messages Not Processing
1. Check worker is running: `npm run worker:agents`
2. Check queue URLs in `.env`
3. Check agent health: `GET /api/requests/agents/health`

### Low Quality Scores
1. Adjust `JUDGE_QUALITY_THRESHOLD` in `.env`
2. Review Judge feedback in `evaluationHistory`
3. Improve source content quality
