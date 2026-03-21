# Questionify V3 PRD - JD-Based Coding Question Generation

## Problem Statement
Extend Questionify V2 multi-agent architecture to generate **coding questions** (algorithmic problems) based on Job Description requirements. The system researches competitive programming patterns (LeetCode/Codeforces/HackerRank), generates original problems with test cases, and creates solutions in 5 languages (Python, JavaScript, Java, C++, C).

## Architecture

### V3 Pipeline (Queue-based Multi-Agent)
```
POST /api/generations/coding
  → JD_ANALYSIS_REQUEST → jd-analysis-queue
  → JDAnalysisAgent → JD_ANALYSIS_COMPLETE → coding-research-queue
  → CodingResearchAgent → CODING_RESEARCH_COMPLETE → coding-question-gen-queue
  → CodingQuestionGenerationAgent → CODING_QUESTION_GENERATED (per question) → coding-judge-queue
  → CodingJudgeAgent → APPROVED → coding-approval-queue (saved to DB)
                     → REJECTED → coding-feedback-queue → CodingQuestionGenerationAgent (regeneration)
```

## User Personas
- Software engineering hiring managers (need algorithmic interview questions)
- Technical recruiters at companies (Amazon, Google, Flipkart, etc.)
- Interview prep content creators

## Core Requirements (Static)

### Functional
1. JD text input → structured requirements extraction
2. Coding question generation with all 5 languages
3. Test cases in stdin/stdout format
4. Configurable questions per request: 1-15 (user must provide, no default)
5. Multi-language solutions: Python, JavaScript, Java, C++, C
6. Code execution via Judge0 (configurable on/off)
7. Plagiarism detection via OpenAI embeddings (configurable on/off)
8. Quality scoring with weighted criteria (JD alignment 25%, uniqueness 20%, etc.)
9. Auto-regeneration up to MAX_CODING_REGENERATION_ATTEMPTS times

### Non-Functional
- All config via environment variables
- Backward compatible with V2 (educational) questions
- TypeScript strict compliance for V3 code

## What's Been Implemented (as of 2026-02-xx)

### New Files Created (13)
| File | Description |
|------|-------------|
| `backend/src/types/codingQuestionTypes.ts` | Zod schemas: TestCase, LanguageCode, CodingQuestion, JDRequirements, CodingResearchData, CodeExecutionResult, CodingJudgeScore, CodingJudgeFeedback, JUDGE0_LANGUAGE_IDS |
| `backend/src/models/CodingQuestion.ts` | Mongoose model with full V3 tracking fields |
| `backend/src/services/ai/codingPrompts.ts` | 5 prompts: JD_ANALYSIS, CODING_RESEARCH_ANALYSIS, CODING_QUESTION_SYNTHESIS, CODING_JUDGE, CODING_REGENERATION + fillCodingPromptTemplate |
| `backend/src/services/code/Judge0Service.ts` | Judge0 code execution service (configurable, supports RapidAPI + public + self-hosted) |
| `backend/src/services/similarity/EmbeddingSimilarityService.ts` | OpenAI embedding-based cosine similarity for plagiarism detection |
| `backend/src/services/agents/JDAnalysisAgent.ts` | Extracts structured JD requirements via LLM |
| `backend/src/services/agents/CodingResearchAgent.ts` | Researches coding patterns via web search |
| `backend/src/services/agents/CodingQuestionGenerationAgent.ts` | Generates original coding problems with 5-language solutions |
| `backend/src/services/agents/CodingJudgeAgent.ts` | Evaluates questions (6 criteria), approves/rejects with feedback |
| `backend/src/controllers/codingQuestionController.ts` | CRUD + execute endpoints for coding questions |
| `backend/src/routes/codingQuestionRoutes.ts` | V3 API routes |
| `backend/src/workers/codingAgentWorkerMain.ts` | Worker entry point for V3 agents |
| `infrastructure/localstack/V3-init-aws.sh` | LocalStack V3 queue initialization script |

### Modified Files (9)
| File | Change |
|------|--------|
| `backend/src/types/messageTypes.ts` | Added 6 V3 message types + factory functions |
| `backend/src/models/Generation.ts` | Added `questionCategory` + `jdRequirements` fields |
| `backend/src/models/index.ts` | Exports CodingQuestion model |
| `backend/src/config/index.ts` | Added codingQueue, codeExecution, similarity, codingAgents config sections |
| `backend/src/routes/index.ts` | Mounts `/api/coding-questions` routes |
| `backend/src/routes/generationRoutes.ts` | Added POST /coding + GET /coding/list |
| `backend/src/controllers/generationController.ts` | Added createCodingGeneration + listCodingGenerations |
| `backend/src/services/agents/index.ts` | Exports V3 agents |
| `backend/.env.example` | Added V3 env vars documentation |
| `backend/package.json` | Added worker:coding-agents script |

## API Endpoints

### V3 Generation
```
POST /api/generations/coding
Body: {
  jdText: string,
  jdRequirements: {
    companies: string[],
    targetRole: string,          // required
    experienceLevel: "junior"|"mid"|"senior"|"lead",  // required
    requiredSkills: string[],
    preferredLanguages: string[],
    problemDomains: string[],
    difficultyLevel: "Easy"|"Medium"|"Hard"|"auto",
    questionsCount: number       // required, 1-15
  }
}
```

### Coding Questions
```
GET  /api/coding-questions/:generationId          # List all questions
GET  /api/coding-questions/:generationId/status   # Pipeline status
GET  /api/coding-questions/:generationId/export   # Export as JSON
GET  /api/coding-questions/question/:questionId   # Single question
POST /api/coding-questions/question/:questionId/execute     # Execute one language
POST /api/coding-questions/question/:questionId/execute-all # Execute all 5
```

## Environment Variables (V3 Additions)
```
# V3 SQS Queues
SQS_JD_ANALYSIS_QUEUE_URL=...
SQS_CODING_RESEARCH_QUEUE_URL=...
SQS_CODING_QUESTION_GEN_QUEUE_URL=...
SQS_CODING_JUDGE_QUEUE_URL=...
SQS_CODING_FEEDBACK_QUEUE_URL=...
SQS_CODING_APPROVAL_QUEUE_URL=...

# Judge0 Code Execution
ENABLE_CODE_EXECUTION=false   # toggle
JUDGE0_API_URL=https://ce.judge0.com
JUDGE0_API_KEY=               # required for RapidAPI

# Similarity Check
ENABLE_SIMILARITY_CHECK=false  # toggle (requires OPENAI_API_KEY)
SIMILARITY_THRESHOLD=0.85

# Coding Agent Tuning
CODING_JUDGE_QUALITY_THRESHOLD=80
MAX_CODING_REGENERATION_ATTEMPTS=3
CODING_QUESTIONS_MAX_PER_REQUEST=15
```

## Setup Instructions
1. Run V3 queues: `bash infrastructure/localstack/V3-init-aws.sh`
2. Add V3 env vars from `.env.example`
3. Start V3 workers: `npm run worker:coding-agents`
4. Or start all workers: `npm run worker:all`

## Prioritized Backlog

### P0 (Critical for V3 to work)
- [ ] Runtime end-to-end test with live LLM (need running LocalStack + DB)
- [ ] Verify JSON parsing works for LLM responses (glm-4.7/Claude)

### P1 (High Priority)
- [ ] File export: PDF/Markdown format for coding questions (FileGeneratorService extension)
- [ ] V3 API integration test with real JD text
- [ ] Frontend UI for coding question generation

### P2 (Backlog)
- [ ] Real-time WebSocket progress for V3 pipeline
- [ ] Batch export: all questions for a generation as ZIP
- [ ] Solution execution report in generated files
- [ ] Multiple correct solution variants per language
- [ ] Rate limiting per user for coding generation

## Branch
`V3-coding-question` - all V3 code on this branch
Committed: 5df1859
