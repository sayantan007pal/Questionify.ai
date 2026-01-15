'use client';

import React from 'react';
import { AgentHealthStatus } from '@/types';

interface AgentHealthDashboardProps {
  health: AgentHealthStatus | null;
  isLoading?: boolean;
  error?: string | null;
}

/**
 * Agent status indicator
 */
function AgentStatusDot({ active }: { active: boolean }) {
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${active ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
  );
}

/**
 * Single agent card
 */
function AgentCard({ 
  name, 
  status, 
  metrics 
}: { 
  name: string; 
  status: 'active' | 'inactive';
  metrics: AgentHealthStatus['researchAgent']['metrics'];
}) {
  const isActive = status === 'active';
  
  return (
    <div className={`p-4 rounded-lg border ${isActive ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <AgentStatusDot active={isActive} />
          <span className="font-medium text-gray-900 dark:text-white">{name}</span>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${isActive ? 'bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-300' : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <p className="text-gray-500 dark:text-gray-400">Processed</p>
          <p className="font-semibold text-gray-900 dark:text-white">{metrics.messagesProcessed}</p>
        </div>
        <div>
          <p className="text-gray-500 dark:text-gray-400">Success Rate</p>
          <p className="font-semibold text-gray-900 dark:text-white">
            {metrics.messagesProcessed > 0 
              ? Math.round((metrics.successCount / metrics.messagesProcessed) * 100) 
              : 0}%
          </p>
        </div>
        <div>
          <p className="text-gray-500 dark:text-gray-400">Avg Time</p>
          <p className="font-semibold text-gray-900 dark:text-white">{metrics.averageProcessingTime}ms</p>
        </div>
        <div>
          <p className="text-gray-500 dark:text-gray-400">Failures</p>
          <p className={`font-semibold ${metrics.failureCount > 0 ? 'text-red-600' : 'text-gray-900 dark:text-white'}`}>
            {metrics.failureCount}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * AgentHealthDashboard - Display health status of all agents
 */
export function AgentHealthDashboard({ health, isLoading, error }: AgentHealthDashboardProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex items-center gap-2 text-red-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center text-gray-500">
        No health data available
      </div>
    );
  }

  const allActive = Object.values(health).every(agent => agent.status === 'active');

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Agent Health</h3>
        <div className="flex items-center gap-2">
          <AgentStatusDot active={allActive} />
          <span className={`text-sm ${allActive ? 'text-green-600' : 'text-yellow-600'}`}>
            {allActive ? 'All Systems Operational' : 'Some Agents Inactive'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AgentCard 
          name="Research Agent" 
          status={health.researchAgent.status}
          metrics={health.researchAgent.metrics}
        />
        <AgentCard 
          name="Question Generator" 
          status={health.questionGenerationAgent.status}
          metrics={health.questionGenerationAgent.metrics}
        />
        <AgentCard 
          name="Judge Agent" 
          status={health.judgeAgent.status}
          metrics={health.judgeAgent.metrics}
        />
        <AgentCard 
          name="Feedback Worker" 
          status={health.feedbackWorker.status}
          metrics={health.feedbackWorker.metrics}
        />
      </div>
    </div>
  );
}

export default AgentHealthDashboard;
