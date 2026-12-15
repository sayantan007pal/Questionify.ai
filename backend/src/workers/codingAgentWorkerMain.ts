import logger from '../config/logger';
import { database } from '../config/database';
import { AgentWorker } from './AgentWorker';
import { startMaintenance } from './sweeper';
import {
  getJDAnalysisAgent,
  getCodingResearchAgent,
  getCodingQuestionGenerationAgent,
  getCodingJudgeAgent,
} from '../services/agents';
import config from '../config';

/**
 * V3 Coding Agent Worker Main
 *
 * Starts all V3 coding pipeline agents:
 * - JD Analysis Worker
 * - Coding Research Worker
 * - Coding Question Generation Worker
 * - Coding Judge Worker
 * - Coding Feedback Worker (regeneration)
 *
 * Run with: npm run worker:coding-agents
 */

let isShuttingDown = false;

async function startCodingAgentWorkers(): Promise<void> {
  logger.info('Starting Questionify V3 Coding Agent Workers...');

  await database.connect();

  const { codingQueue } = config;

  const workers = [
    new AgentWorker(
      getJDAnalysisAgent(),
      codingQueue.jdAnalysisQueueUrl || ''
    ),
    new AgentWorker(
      getCodingResearchAgent(),
      codingQueue.codingResearchQueueUrl || ''
    ),
    new AgentWorker(
      getCodingQuestionGenerationAgent(),
      codingQueue.codingQuestionGenQueueUrl || ''
    ),
    new AgentWorker(
      getCodingJudgeAgent(),
      codingQueue.codingJudgeQueueUrl || ''
    ),
    // Coding feedback queue also goes to the generation agent (for regeneration)
    new AgentWorker(
      getCodingQuestionGenerationAgent(),
      codingQueue.codingFeedbackQueueUrl || ''
    ),
  ];

  const workerNames = [
    'JD Analysis',
    'Coding Research',
    'Coding Question Generation',
    'Coding Judge',
    'Coding Feedback (Regeneration)',
  ];

  logger.info('All V3 coding agent workers started');
  workerNames.forEach(name => logger.info(`  - ${name} Worker`));

  // The agents worker fails stuck requests; this one only reports dead messages and pings its health check
  const stopMaintenance = startMaintenance({ sweep: false });

  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    stopMaintenance();

    logger.info('Shutting down V3 coding agent workers...');
    await Promise.all(workers.map(w => w.stop()));
    await database.disconnect();
    logger.info('All V3 coding agent workers stopped');
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  // Start all workers
  const workerPromises = workers.map(w => w.start());
  await Promise.race(workerPromises);
}

export { startCodingAgentWorkers };

if (require.main === module) {
  startCodingAgentWorkers().catch(error => {
    logger.error('V3 coding agent workers failed:', error);
    process.exit(1);
  });
}
