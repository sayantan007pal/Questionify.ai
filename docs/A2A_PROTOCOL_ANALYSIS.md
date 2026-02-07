# A2A Protocol Analysis for Questionify.ai

## Executive Summary

**Does Questionify.ai use A2A?** ❌ **No**, the codebase does **NOT** currently use the A2A (Agent-to-Agent) communication protocol.

**What it uses instead:** The codebase uses **AWS SQS (Simple Queue Service)** with a custom JSON message format for inter-agent communication.

---

## Current Architecture Analysis

### Communication Mechanism

The Questionify V2 multi-agent system uses:

| Aspect | Current Implementation |
|--------|------------------------|
| **Transport** | AWS SQS (SimpleQueueService) |
| **Message Format** | Custom JSON with Zod validation |
| **Discovery** | Hardcoded queue URLs via environment variables |
| **Interaction Model** | Asynchronous message passing |
| **Task Management** | Custom `RequestTracking` MongoDB document |

### Current Agent Architecture

```mermaid
graph TD
    subgraph "Orchestrator"
        O[Start Workflow]
    end
    
    subgraph "Research Agent"
        RA[Research Agent]
    end
    
    subgraph "Question Gen Agent"
        QGA[Question Generation Agent]
    end
    
    subgraph "Judge Agent"
        JA[Judge Agent]
    end
    
    O -->|RESEARCH_REQUEST| SQS1[research-requests-queue]
    SQS1 --> RA
    RA -->|RESEARCH_COMPLETE| SQS2[question-generation-queue]
    SQS2 --> QGA
    QGA -->|QUESTION_GENERATED| SQS3[judge-evaluation-queue]
    SQS3 --> JA
    JA -->|QUESTION_APPROVED| SQS4[approval-queue]
    JA -->|QUESTION_REJECTED| SQS5[feedback-queue]
    SQS5 --> QGA
```

### Message Types

The current system defines 6 message types in [messageTypes.ts](file:///Users/sayantanpal100/Desktop/Questionify.ai/backend/src/types/messageTypes.ts):

1. `RESEARCH_REQUEST` - Orchestrator → Research Agent
2. `RESEARCH_COMPLETE` - Research Agent → Question Gen Agent
3. `QUESTION_GENERATED` - Question Gen Agent → Judge Agent
4. `QUESTION_REJECTED` - Judge Agent → Question Gen Agent
5. `QUESTION_APPROVED` - Judge Agent → Approval Queue
6. `USER_REGENERATION_REQUEST` - Frontend → Question Gen Agent

---

## What is the A2A Protocol?

A2A (Agent2Agent) is an **open communication protocol** introduced by Google in April 2025, now maintained by the Linux Foundation. It enables AI agents from different providers/frameworks to communicate.

### A2A Key Features

| Feature | Description |
|---------|-------------|
| **Transport** | HTTPS with TLS |
| **Data Exchange** | JSON-RPC 2.0 |
| **Agent Discovery** | Agent Cards (`/.well-known/agent.json`) |
| **Interaction Modes** | Sync request/response, SSE streaming, async push |
| **Task Management** | Built-in Task Object with stateful workflows |
| **Content Types** | Multi-modal (text, audio, video) |
| **Security** | TLS, authentication, capability-based access |

### A2A Protocol Flow

```mermaid
sequenceDiagram
    participant CA as Client Agent
    participant RA as Remote Agent
    
    CA->>RA: Discover (GET /.well-known/agent.json)
    RA-->>CA: Agent Card (capabilities, endpoints)
    CA->>RA: JSON-RPC Request (task/send)
    RA-->>CA: Task Object (status, artifacts)
    CA->>RA: Poll or receive push updates
```

---

## Comparison: Current vs A2A

| Aspect | Current (SQS) | A2A Protocol |
|--------|---------------|--------------|
| **Transport** | AWS SQS | HTTPS |
| **Format** | Custom JSON + Zod | JSON-RPC 2.0 |
| **Discovery** | Hardcoded env vars | Dynamic Agent Cards |
| **Coupling** | Tightly coupled to AWS | Cloud agnostic |
| **External Agents** | ❌ Not supported | ✅ Built-in |
| **Streaming** | ❌ No | ✅ SSE support |
| **Human-in-loop** | Via MongoDB polling | Built-in support |
| **Interoperability** | ❌ Proprietary | ✅ Open standard |
| **Maturity** | Production-ready | Emerging (2025) |

---

## Do You Need A2A?

### ✅ You SHOULD Consider A2A If:

1. **External Agent Integration** - You want to integrate with third-party AI agents (e.g., Salesforce Agentforce, ServiceNow, SAP agents)
2. **Multi-vendor Ecosystem** - Building a marketplace of agents from different providers
3. **Cross-organization Collaboration** - Agents need to communicate across company boundaries
4. **Dynamic Agent Discovery** - Need runtime discovery of agent capabilities
5. **Compliance Requirements** - Need a standardized, auditable protocol

### ❌ You DO NOT Need A2A If:

1. **Internal Agents Only** - All agents are within your control (✅ **This is your case**)
2. **SQS Works Well** - Current message queue architecture is performing adequately
3. **Simple Workflow** - Linear, predictable agent workflows
4. **No External Integration** - Not planning to expose agents to external systems
5. **Cost Sensitivity** - A2A requires HTTP servers per agent (more infrastructure)

---

## Recommendation for Questionify.ai

### Current Assessment

Based on my analysis, **you do NOT need A2A right now** because:

1. **All agents are internal** - ResearchAgent, QuestionGenerationAgent, and JudgeAgent are all within your monorepo
2. **SQS is working** - Your message queue pattern is clean and well-structured
3. **No external integrations** - You're not integrating with third-party AI agents
4. **Async-first design** - Your workflow is inherently async, which SQS handles excellently

### When to Reconsider

You should consider A2A if you plan to:
- **Expose agents as services** to external customers
- **Integrate with LLM frameworks** like LangGraph, CrewAI, or AgentOps that support A2A
- **Build a multi-tenant platform** where customers bring their own agents
- **Participate in industry ecosystems** (e.g., enterprise automation platforms)

---

## How to Integrate A2A (If Needed in Future)

If you decide to adopt A2A later, here's a high-level integration approach:

### Phase 1: Add Agent Cards

Create an agent card for each agent:

```json
// /.well-known/agent.json
{
  "name": "Questionify Research Agent",
  "description": "Performs web research for question generation",
  "version": "1.0.0",
  "capabilities": ["research", "web-search"],
  "endpoints": {
    "base": "https://api.questionify.ai/agents/research",
    "task": "/task"
  }
}
```

### Phase 2: Add A2A HTTP Endpoints

Wrap each agent with HTTP endpoints:

```typescript
// routes/a2a.ts
app.post('/agents/:agentId/task/send', async (req, res) => {
  // JSON-RPC 2.0 handling
  const { method, params, id } = req.body;
  // Route to appropriate agent
});
```

### Phase 3: Implement Task Object

Replace custom `RequestTracking` with A2A Task Objects:

```typescript
interface A2ATask {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  messages: A2AMessage[];
  artifacts?: A2AArtifact[];
}
```

### Estimated Effort

| Phase | Effort | Complexity |
|-------|--------|------------|
| Agent Cards | 1-2 days | Low |
| HTTP Endpoints | 1 week | Medium |
| Task Migration | 2-3 weeks | High |
| Testing | 1-2 weeks | Medium |
| **Total** | **5-8 weeks** | **Medium-High** |

---

## Conclusion

**Status:** ❌ Not using A2A  
**Recommendation:** ⏸️ Not needed now, but design for future adoption  
**Action Items:**
1. Keep current SQS architecture for internal agents
2. Monitor A2A ecosystem maturity
3. Consider A2A when expanding to external agent integrations

---

## References

- [A2A Protocol Specification](https://a2aprotocol.ai)
- [Google A2A Announcement](https://developers.google.com/a2a)
- [A2A GitHub Repository](https://github.com/google/a2a-protocol)
- [Current V2 Multi-Agent Architecture](file:///Users/sayantanpal100/Desktop/Questionify.ai/docs/V2_MULTI_AGENT.md)
