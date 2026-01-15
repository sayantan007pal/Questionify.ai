'use client';

import React from 'react';
import { RequestTracking, StageStatus } from '@/types';

interface PipelineStatusProps {
  tracking: RequestTracking;
  className?: string;
}

/**
 * Stage icon based on status
 */
function StageIcon({ status }: { status: StageStatus }) {
  if (status === 'completed') {
    return (
      <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
    );
  }
  
  if (status === 'in_progress') {
    return (
      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center animate-pulse">
        <svg className="w-5 h-5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }
  
  if (status === 'failed') {
    return (
      <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center">
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
    );
  }
  
  // Pending
  return (
    <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
      <div className="w-3 h-3 rounded-full bg-gray-400 dark:bg-gray-500" />
    </div>
  );
}

/**
 * Pipeline stage component
 */
function PipelineStage({ 
  name, 
  status, 
  detail,
  isLast = false 
}: { 
  name: string; 
  status: StageStatus;
  detail?: string;
  isLast?: boolean;
}) {
  return (
    <div className="flex items-start">
      <div className="flex flex-col items-center">
        <StageIcon status={status} />
        {!isLast && (
          <div className={`w-0.5 h-12 ${status === 'completed' ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
        )}
      </div>
      <div className="ml-4 pb-8">
        <p className={`font-medium ${status === 'in_progress' ? 'text-blue-600 dark:text-blue-400' : ''}`}>
          {name}
        </p>
        {detail && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{detail}</p>
        )}
      </div>
    </div>
  );
}

/**
 * PipelineStatus - Visual representation of multi-agent pipeline progress
 */
export function PipelineStatus({ tracking, className = '' }: PipelineStatusProps) {
  const { stages, progress, totalQuestions, approvedQuestions, rejectedQuestions } = tracking;

  // Calculate stage details
  const clarificationDetail = stages.clarification.contextConfirmed 
    ? `${stages.clarification.messageCount} messages`
    : 'Waiting for context';
    
  const researchDetail = stages.research.status === 'completed'
    ? `${stages.research.sourcesFound} sources found`
    : stages.research.status === 'in_progress'
    ? 'Searching...'
    : undefined;
    
  const generationDetail = stages.generation.status !== 'pending'
    ? `${stages.generation.generated}/${stages.generation.totalExpected} questions`
    : undefined;

  // Judge phase is essentially the review stage - calculate its status
  const judgeStatus = stages.review.status;
  const judgeDetail = stages.review.status === 'in_progress'
    ? `Evaluating ${stages.review.totalReceived} questions...`
    : stages.review.status === 'completed'
    ? `${stages.review.approved + stages.review.rejected} evaluated`
    : undefined;
    
  // Approval is the final stage after judge
  const approvalStatus: StageStatus = 
    stages.review.approved > 0 && stages.review.status === 'completed'
      ? 'completed' 
      : stages.review.approved > 0 
      ? 'in_progress' 
      : 'pending';
  const approvalDetail = stages.review.approved > 0
    ? `${stages.review.approved} approved, ${stages.review.rejected} rejected`
    : undefined;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Pipeline Progress</h3>
        <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{progress}%</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full mb-6">
        <div 
          className="h-full bg-gradient-to-r from-blue-500 to-green-500 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalQuestions}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <p className="text-2xl font-bold text-green-600">{approvedQuestions}</p>
          <p className="text-xs text-green-600">Approved</p>
        </div>
        <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
          <p className="text-2xl font-bold text-orange-600">{rejectedQuestions}</p>
          <p className="text-xs text-orange-600">In Review</p>
        </div>
      </div>

      {/* Pipeline stages - now with 5 stages */}
      <div className="mt-4">
        <PipelineStage 
          name="Clarifying Requirements" 
          status={stages.clarification.status}
          detail={clarificationDetail}
        />
        <PipelineStage 
          name="Researching Content" 
          status={stages.research.status}
          detail={researchDetail}
        />
        <PipelineStage 
          name="Generating Questions" 
          status={stages.generation.status}
          detail={generationDetail}
        />
        <PipelineStage 
          name="Judge Evaluation" 
          status={judgeStatus}
          detail={judgeDetail}
        />
        <PipelineStage 
          name="Ready for Review" 
          status={approvalStatus}
          detail={approvalDetail}
          isLast
        />
      </div>
    </div>
  );
}

export default PipelineStatus;
