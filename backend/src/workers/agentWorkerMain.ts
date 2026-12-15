import logger from '../config/logger';
import { createAgentWorkers } from './AgentWorker';
import { startMaintenance } from './sweeper';
import { database } from '../config/database';

/**
 * Multi-Agent Worker Main
 * 
 * Starts all agent workers for the V2 multi-agent pipeline:
 * - Research Worker
 * - Question Generation Worker  
 * - Judge Worker
 * - Feedback Worker (also questions generation agent)
 * 
 * Run with: npm run worker:agents
 */

// Graceful shutdown
let isShuttingDown = false;

async function startAgentWorkers(): Promise<void> {
  logger.info('Starting Questionify V2 Multi-Agent Workers...');

  // Connect to Database
  await database.connect();
  
  // Create all agent workers
  const workers = createAgentWorkers();
  
  // Start all workers in parallel
  const workerPromises = [
    workers.researchWorker.start(),
    workers.questionGenWorker.start(),
    workers.judgeWorker.start(),
    workers.feedbackWorker.start(),
  ];

  logger.info('All agent workers started');
  logger.info('Workers listening on:');
  logger.info('  - Research Queue');
  logger.info('  - Question Generation Queue');
  logger.info('  - Judge Evaluation Queue');
  logger.info('  - Feedback Queue');

  // Fails stuck requests (text and coding) and pings this worker's health check
  const stopMaintenance = startMaintenance({ sweep: true });

  // Handle shutdown
  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    stopMaintenance();
    
    logger.info('Shutting down agent workers...');
    
    await Promise.all([
      workers.researchWorker.stop(),
      workers.questionGenWorker.stop(),
      workers.judgeWorker.stop(),
      workers.feedbackWorker.stop(),
    ]);

    // Disconnect DB
    await database.disconnect();

    logger.info('All agent workers stopped');
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  // Wait for all workers (they run indefinitely)
  await Promise.race(workerPromises);
}

// Export for use in main worker file
export { startAgentWorkers };
export { createAgentWorkers } from './AgentWorker';

// Direct execution
if (require.main === module) {
  startAgentWorkers().catch(error => {
    logger.error('Agent workers failed:', error);
    process.exit(1);
  });
}
