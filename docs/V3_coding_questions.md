# V3 Implementation Plan: JD-Based Coding Question Generation

## Plan: Coding Question Generator with Multi-Language Solutions

**TL;DR**: Extend Questionify V2 multi-agent architecture to generate **coding questions** (algorithmic problems) based on Job Description requirements. The system will research competitive programming platforms (LeetCode, Codeforces, HackerRank patterns), generate original problems with test cases, and create solutions in 5 languages (Python, JavaScript, Java, C++, C) following a standardized structure.

---

## Phase 1: Schema & Type Extensions

### Step 1.1: Define Coding Question Schema (Zod + Mongoose)
*Parallel with Step 1.2*

**New file**: `backend/src/types/codingQuestionTypes.ts`
- Define the target JSON schema as Zod schemas:
  - `CodingQuestionSchema` - main question structure
  - `TestCaseSchema` - input/output test cases
  - `StarterCodeSchema` - 5 language templates
  - `SolutionCodeSchema` - 5 language solutions
  - `ConstraintsSchema` - problem constraints

**Relevant patterns**:
- [messageTypes.ts](backend/src/types/messageTypes.ts) - Use same Zod pattern with `.extend()`
- [GeneratedQuestionSchema](backend/src/types/messageTypes.ts#L100-L120)

**Key fields**:
```
question_id, title, difficulty, slug, topic_tags[], content, 
constraints[], testCases[], starterCode{c,cpp,java,js,py}, 
solutionCode{c,cpp,java,js,py}, inputFormat, outputFormat
```

### Step 1.2: Create Coding Question Mongoose Model
*Parallel with Step 1.1*

**New file**: `backend/src/models/CodingQuestion.ts`
- Extend pattern from [Question.ts](backend/src/models/Question.ts)
- Include V2 tracking fields: `status`, `evaluationHistory`, `requestId`
- Add coding-specific fields: `testCases[]`, `starterCode`, `solutionCode`
- Add indexes for `difficulty`, `topic_tags`, `slug`

### Step 1.3: Extend Generation Model & Request Types
*Depends on Steps 1.1, 1.2*

**Modify**: `backend/src/models/Generation.ts`
- Add `questionCategory`: `'educational' | 'coding'`
- Add `jdRequirements` field for JD-based generation:
  - `companies: string[]`
  - `targetRole: string`
  - `experienceLevel: string`
  - `requiredSkills: string[]`
  - `preferredLanguages: string[]`
  - `problemDomains: string[]` (DP, graphs, arrays, etc.)

**Modify**: `backend/src/types/messageTypes.ts`
- Add `CODING_RESEARCH_REQUEST`, `CODING_QUESTION_GENERATED` message types
- Add `CodingResearchData` schema for algorithm patterns

---

## Phase 2: Prompts for Coding Question Generation

### Step 2.1: Create Coding Question Prompts
*Parallel with Phase 1*

**New file**: `backend/src/services/ai/codingPrompts.ts`

**Prompts to create**:

1. **JD_ANALYSIS_PROMPT**: Extract coding requirements from Job Description
   - Identify: DSA topics, difficulty expectations, company patterns
   - Output: structured requirements JSON

2. **CODING_RESEARCH_ANALYSIS_PROMPT**: Analyze competitive programming patterns
   - Input: search results from LeetCode/Codeforces/HackerRank-style platforms
   - Output: common patterns, difficulty benchmarks, test case formats

3. **CODING_QUESTION_SYNTHESIS_PROMPT**: Main generation prompt (user-provided, modified)
   - Takes: research insights, JD requirements, topic tags
   - Outputs: single CodingQuestion JSON
   - Key modifications to user's prompt:
     - Add JD context injection: `{{jdRequirements}}`
     - Add uniqueness instructions: "Generate ORIGINAL problems inspired by but NOT copied from existing questions"
     - Add topic tag reference: `{{targetTopics}}`

4. **TEST_CASE_GENERATION_PROMPT**: Generate additional test cases
   - Edge cases, boundary conditions
   - Ensure stdin/stdout format compliance

5. **SOLUTION_VERIFICATION_PROMPT**: Verify solutions compile and are correct
   - Cross-check all 5 language solutions produce same output
   - Verify main() → helper() → formatter() structure

6. **CODING_JUDGE_PROMPT**: Quality evaluation for coding questions
   - Criteria: uniqueness, difficulty match, test case coverage, solution correctness, JD alignment

### Step 2.2: Update Prompt Template System
*Depends on Step 2.1*

**Modify**: `backend/src/services/ai/prompts.ts`
- Export new coding prompts via `fillPromptTemplate()`
- Add template variables: `{{jdRequirements}}`, `{{targetTopics}}`, `{{difficultyLevel}}`, `{{sampleProblems}}`

---

## Phase 3: V3 Agent Pipeline

### Step 3.1: Create JD Analysis Agent
*New agent, parallel with Step 3.2*

**New file**: `backend/src/services/agents/JDAnalysisAgent.ts`
- Implements `IAgent` interface from [IAgent.ts](backend/src/services/agents/IAgent.ts)
- Input: Raw JD text or structured JD requirements
- Process:
  - Extract company, role, experience level
  - Identify required DSA topics (from JD keywords)
  - Map to problem domains: arrays, strings, DP, graphs, trees, etc.
  - Determine expected difficulty range
- Output: `JD_ANALYSIS_COMPLETE` message with structured requirements

### Step 3.2: Create Coding Research Agent
*New agent, parallel with Step 3.1*

**New file**: `backend/src/services/agents/CodingResearchAgent.ts`
- Extends pattern from [ResearchAgent.ts](backend/src/services/agents/ResearchAgent.ts)
- Uses [WebResearchService](backend/src/services/research/WebResearchService.ts)
- Search queries:
  1. `{topic} coding interview questions {company}` (8 results)
  2. `{topic} leetcode problems {difficulty}` (5 results)
  3. `algorithmic patterns for {topic}` (5 results)
- Output:
  - Common question patterns (DO NOT to copy)
  - Input/output format standards
  - Constraint patterns
  - Difficulty benchmarks

### Step 3.3: Create Coding Question Generation Agent
*Depends on Steps 2.1, 3.1, 3.2*

**New file**: `backend/src/services/agents/CodingQuestionGenerationAgent.ts`
- Extends pattern from [QuestionGenerationAgent.ts](backend/src/services/agents/QuestionGenerationAgent.ts)
- Input: Research data + JD requirements
- Process:
  1. Generate question content (original problem)
  2. Generate test cases (stdin/stdout format)
  3. Generate starter code (5 languages)
  4. Generate full solutions (5 languages with main+helper+formatter pattern)
  5. Validate JSON schema compliance
- Output: `CODING_QUESTION_GENERATED` message per question

### Step 3.4: Create Coding Judge Agent
*Depends on Step 2.1*

**New file**: `backend/src/services/agents/CodingJudgeAgent.ts`
- Extends pattern from [JudgeAgent.ts](backend/src/services/agents/JudgeAgent.ts)
- Evaluation criteria (0-100 each):
  1. **JD Alignment** (25%): Matches target role/topics
  2. **Uniqueness** (20%): Not copied from existing problems
  3. **Problem Clarity** (15%): Unambiguous, well-defined
  4. **Test Case Quality** (15%): Edge cases, correct I/O
  5. **Solution Correctness** (15%): All 5 solutions work
  6. **Difficulty Match** (10%): Appropriate for level

### Step 3.5: Create Solution Validation Agent
*New specialized agent, depends on Step 3.3*

**New file**: `backend/src/services/agents/SolutionValidationAgent.ts`
- Validates solutions are syntactically correct (optional: execute via sandboxed runner)
- Checks all languages produce same output for test cases
- Verifies main+helper+formatter pattern

---

## Phase 4: Queue Infrastructure & Orchestration

### Step 4.1: Add V3 SQS Queues
*Parallel with Phase 3*

**Modify**: `infrastructure/localstack/V2-init-aws.sh` → create `V3-init-aws.sh`
- Add queues:
  - `jd-analysis-queue` + DLQ
  - `coding-research-queue` + DLQ
  - `coding-question-gen-queue` + DLQ
  - `coding-judge-queue` + DLQ
  - `coding-solution-validation-queue` + DLQ (optional)

### Step 4.2: Extend GenerationOrchestrator for V3
*Depends on Steps 3.1-3.5, 4.1*

**Modify**: `backend/src/services/generation/GenerationOrchestrator.ts`
- Add `startCodingQuestionGeneration()` method
- Detects `questionCategory === 'coding'`
- Routes to V3 pipeline instead of V2

### Step 4.3: Create Coding Agent Workers
*Depends on Step 4.2*

**New file**: `backend/src/workers/codingAgentWorkerMain.ts`
- Initializes all V3 agents
- Connects to V3 queues
- Entry point: `npm run worker:coding-agents`

---

## Phase 5: API & Controller Updates

### Step 5.1: Extend Generation Controller
*Depends on Phase 4*

**Modify**: `backend/src/controllers/generationController.ts`
- Add endpoint for JD-based generation
- Accept `jdRequirements` in request body
- Validate coding-specific fields

### Step 5.2: Create Coding Question Controller
*New controller*

**New file**: `backend/src/controllers/codingQuestionController.ts`
- `GET /api/coding-questions/:generationId` - List generated coding questions
- `GET /api/coding-questions/:questionId` - Get single question with solutions
- `POST /api/coding-questions/:questionId/regenerate` - Regenerate with feedback
- `GET /api/coding-questions/:questionId/export` - Export single question JSON

### Step 5.3: Add V3 Routes
*Depends on Steps 5.1, 5.2*

**New file**: `backend/src/routes/codingQuestionRoutes.ts`
- Wire up new endpoints
- Add to main router in [routes/index.ts](backend/src/routes/index.ts)

---

## Phase 6: File Generation for Coding Questions

### Step 6.1: Extend FileGeneratorService for Coding
*Depends on Phase 1*

**Modify**: `backend/src/services/file/FileGeneratorService.ts`
- Add `generateCodingJSON()` - exports full schema with all fields
- Add `generateCodingPDF()` - formatted problem statement with code blocks
- Add `generateCodingMarkdown()` - new format for coding questions

---

## Relevant Files

| File | Action | Description |
|------|--------|-------------|
| [backend/src/types/messageTypes.ts](backend/src/types/messageTypes.ts) | Extend | Add V3 message types, CodingQuestion schemas |
| [backend/src/models/Question.ts](backend/src/models/Question.ts) | Reference | Pattern for new CodingQuestion model |
| [backend/src/services/agents/ResearchAgent.ts](backend/src/services/agents/ResearchAgent.ts) | Reference | Pattern for CodingResearchAgent |
| [backend/src/services/agents/QuestionGenerationAgent.ts](backend/src/services/agents/QuestionGenerationAgent.ts) | Reference | Pattern for CodingQuestionGenerationAgent |
| [backend/src/services/agents/JudgeAgent.ts](backend/src/services/agents/JudgeAgent.ts) | Reference | Pattern for CodingJudgeAgent |
| [backend/src/services/ai/prompts.ts](backend/src/services/ai/prompts.ts) | Reference | Prompt patterns, fillPromptTemplate() |
| [backend/src/services/research/WebResearchService.ts](backend/src/services/research/WebResearchService.ts) | Reuse | For research queries |
| [backend/src/services/generation/GenerationOrchestrator.ts](backend/src/services/generation/GenerationOrchestrator.ts) | Extend | Add V3 orchestration |
| [backend/src/models/Generation.ts](backend/src/models/Generation.ts) | Extend | Add questionCategory, jdRequirements |
| [infrastructure/localstack/V2-init-aws.sh](infrastructure/localstack/V2-init-aws.sh) | Clone | Create V3 queue init script |

---

## Verification

1. **Unit Tests**:
   - Test Zod schemas parse correctly
   - Test prompt templates fill properly
   - Test each agent processes messages correctly

2. **Integration Tests**:
   - End-to-end: JD input → coding questions output
   - Verify all 5 language solutions in output
   - Verify test case stdin/stdout format

3. **Manual Verification**:
   - Generate 3 questions from sample JD
   - Verify uniqueness (not copied from LeetCode/Codeforces)
   - Execute solutions against test cases (Python at minimum)

4. **Quality Checks**:
   - Run coding-judge with threshold 80
   - Verify difficulty distribution matches JD

---

## Decisions & Scope

**Included**:
- JD-based requirement extraction
- Coding question generation with target schema
- Multi-language solutions (Python, JS, Java, C++, C)
- Test case generation (stdin/stdout format)
- Integration with existing V2 multi-agent infrastructure
- Web research for patterns (not copying)

**Excluded (Future work)**:
- Actual code execution/validation (would need sandboxed runner)
- Real-time compilation checks
- Interactive problem types
- Multiple correct solutions per language
- Automated test case generation from solution code

**Key Assumptions**:
- LLM can generate syntactically correct code in all 5 languages
- Web research provides sufficient pattern guidance
- JSON schema validation catches malformed outputs

---

## Further Considerations

1. **Solution Execution**: Should we integrate a sandboxed code runner (e.g., Judge0, Piston) to verify solutions actually work? 
   - *Recommendation*: Start without it (V3.0), add in V3.1 as enhancement

2. **Copyright Detection**: Should we integrate plagiarism detection against known problems?
   - *Recommendation*: Use research agent to identify existing problems, instruct LLM to avoid; add similarity check in Judge agent

3. **Difficulty Calibration**: How do we ensure "Medium" means LeetCode-Medium equivalent?
   - *Recommendation*: Include difficulty benchmarks in research (time complexity expectations, expected solve time)

---

## Refined Coding Question Synthesis Prompt

Based on your requirements, here's the enhanced prompt with JD integration:

```typescript
export const CODING_QUESTION_SYNTHESIS_PROMPT = `You are a coding assistant and data formatter that transforms algorithmic problems into standardized JSON and generates fully working solutions in five programming languages.

## CONTEXT FROM JOB DESCRIPTION
Target Company: {{targetCompany}}
Role: {{targetRole}}
Experience Level: {{experienceLevel}}
Required Topics: {{requiredTopics}}
Preferred Languages: {{preferredLanguages}}

## RESEARCH INSIGHTS (Patterns to AVOID copying)
Existing Problems Found:
{{existingProblems}}

Common Patterns in Industry:
{{commonPatterns}}

Coverage Gaps (opportunities for original questions):
{{coverageGaps}}

---

## YOUR TASK
Generate ORIGINAL coding problems that:
1. Match the JD requirements above
2. Are INSPIRED BY but NOT COPIED from existing problems
3. Test the candidate's understanding of: {{targetTopics}}
4. Follow competitive programming standards (LeetCode/Codeforces style)

---

### TARGET JSON SCHEMA
{
  "question_id": "<unique id>",
  "title": "<question title>",
  "difficulty": "<Easy | Medium | Hard>",
  "slug": "<url-friendly-title>",
  "topic_tags": ["<relevant topics matching JD>"],
  "content": "<full problem statement in plain text (no markdown)>",
  "constraints": ["<list of constraints>"],
  "testCases": [
    {
      "id": <integer>,
      "input": "<exact stdin input>",
      "expectedOutput": "<exact stdout output>",
      "description": "<optional reasoning>",
      "original_input": "<original phrasing>",
      "original_output": "<original phrasing>"
    }
  ],
  "starterCode": {
    "c": "<c starter code>",
    "cpp": "<cpp starter code>",
    "java": "<java starter code>",
    "javascript": "<javascript starter code>",
    "python": "<python starter code>"
  },
  "solutionCode": {
    "c": "<complete C solution>",
    "cpp": "<complete C++ solution>",
    "java": "<complete Java solution>",
    "javascript": "<complete JavaScript solution>",
    "python": "<complete Python solution>"
  },
  "inputFormat": "<input format description>",
  "outputFormat": "<output format description>"
}

---

### TRANSFORMATION RULES
1. Questions must be ORIGINAL — do not copy from {{existingProblems}}
2. Difficulty inference: ≤2 logical steps → Easy, Multiple loops → Medium, Advanced algorithms → Hard
3. Generate at least 3 test cases including edge cases
4. stdin format: exact console input (e.g., "5\\n1 2 3 4 5\\n")
5. stdout format: exact program output (e.g., "15\\n")
6. Constraints must be explicit with data ranges

### SOLUTION STRUCTURE (All 5 languages must follow)
1. **Main Function**: Handles input reading and output printing
2. **Helper Function**: Performs core computation (called from main)
3. **Output Formatter**: Ensures printed output matches examples exactly

Example Python skeleton:
\`\`\`python
def solve_problem(...):
    # core logic
    return result

def format_output(result):
    return str(result)

def main():
    # input handling
    result = solve_problem(...)
    print(format_output(result))

if __name__ == "__main__":
    main()
\`\`\`

### LANGUAGE-SPECIFIC I/O
- Python → input(), print()
- JavaScript → fs.readFileSync(0, 'utf8'), console.log()
- Java → Scanner, System.out.println()
- C++ → cin, cout
- C → scanf, printf

---

### OUTPUT
Return ONLY ONE valid JSON object following the schema above.
Include: standardized question, accurate stdin/stdout test cases, starter code (5 languages), full solutions (5 languages with main+helper+formatter).`;
```

---

## Input Format Specification

### Input Format
```
- Line 1: Description of first input line
- Line 2: Description of second input line
- ...
```

### Output Format
Description of output including:
- Exact format requirements
- Newline handling
- Space/delimiter requirements

These sections must appear in **every problem output** for consistency.
Code blocks must use **triple backticks** and bullet points must start with **"- "**.
Keep consistent spacing and line breaks for Markdown readability.
