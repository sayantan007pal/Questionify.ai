// Agent Services Index
// Microservices-ready: Each agent can be extracted to its own service

export { IAgent, BaseAgent, AgentMetrics, AgentConfig, AgentProcessingResult } from './IAgent';
export { ResearchAgent, getResearchAgent } from './ResearchAgent';
export { QuestionGenerationAgent, getQuestionGenerationAgent } from './QuestionGenerationAgent';
export { JudgeAgent, getJudgeAgent } from './JudgeAgent';
// V3 Coding Agents
export { JDAnalysisAgent, getJDAnalysisAgent } from './JDAnalysisAgent';
export { CodingResearchAgent, getCodingResearchAgent } from './CodingResearchAgent';
export { CodingQuestionGenerationAgent, getCodingQuestionGenerationAgent } from './CodingQuestionGenerationAgent';
export { CodingJudgeAgent, getCodingJudgeAgent } from './CodingJudgeAgent';
