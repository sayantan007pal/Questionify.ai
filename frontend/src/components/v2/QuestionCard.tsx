'use client';

import React, { useState } from 'react';
import { V2Question, V2QuestionStatus } from '@/types';
import { requestsAPI } from '@/lib/api';

interface QuestionCardProps {
  question: V2Question;
  onEdit?: (question: V2Question) => void;
  onRegenerate?: (questionId: string) => void;
  isSelected?: boolean;
  onSelect?: (questionId: string, selected: boolean) => void;
}

/**
 * Status badge component
 */
function StatusBadge({ status }: { status: V2QuestionStatus }) {
  const statusConfig: Record<V2QuestionStatus, { bg: string; text: string; label: string }> = {
    pending: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-300', label: 'Pending' },
    generating: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400', label: 'Generating' },
    reviewing: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-600 dark:text-yellow-400', label: 'In Review' },
    approved: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-600 dark:text-green-400', label: 'Approved' },
    rejected: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-600 dark:text-red-400', label: 'Rejected' },
    user_editing: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-600 dark:text-purple-400', label: 'Editing' },
    regenerating: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400', label: 'Regenerating' },
  };

  const config = statusConfig[status];
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}

/**
 * Quality score display
 */
function QualityScore({ score }: { score: number }) {
  const getColor = () => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="flex items-center gap-1">
      <svg className={`w-4 h-4 ${getColor()}`} fill="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      <span className={`text-sm font-medium ${getColor()}`}>{score}</span>
    </div>
  );
}

/**
 * QuestionCard - Display a single V2 question with status and actions
 */
export function QuestionCard({
  question,
  onEdit,
  onRegenerate,
  isSelected = false,
  onSelect,
}: QuestionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const latestEvaluation = question.evaluationHistory[question.evaluationHistory.length - 1];

  const handleRegenerate = async () => {
    if (!onRegenerate) return;
    setIsRegenerating(true);
    try {
      await onRegenerate(question.questionId);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow border-2 transition-all ${
      isSelected ? 'border-blue-500' : 'border-transparent'
    } ${question.status === 'approved' ? 'ring-1 ring-green-200 dark:ring-green-800' : ''}`}>
      
      {/* Header */}
      <div className="p-4 border-b dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            {onSelect && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={(e) => onSelect(question.questionId, e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            )}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <StatusBadge status={question.status} />
                <span className="text-xs text-gray-500">v{question.currentVersion}</span>
                {latestEvaluation && (
                  <QualityScore score={latestEvaluation.qualityScore.overallScore} />
                )}
              </div>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {question.type.toUpperCase()} • {question.difficulty}
              </span>
            </div>
          </div>
          
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-gray-900 dark:text-white font-medium">{question.content}</p>
        
        {/* Options for MCQ */}
        {question.options && question.options.length > 0 && (
          <div className="mt-3 space-y-2">
            {question.options.map((opt, idx) => (
              <div 
                key={idx}
                className={`p-2 rounded text-sm ${
                  opt.isCorrect 
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' 
                    : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                {String.fromCharCode(65 + idx)}. {opt.text}
                {opt.isCorrect && <span className="ml-2 text-xs">(Correct)</span>}
              </div>
            ))}
          </div>
        )}

        {/* Explanation */}
        {isExpanded && question.explanation && (
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-400">
              <strong>Explanation:</strong> {question.explanation}
            </p>
          </div>
        )}

        {/* Evaluation feedback */}
        {isExpanded && latestEvaluation?.feedback && (
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400 mb-2">
              Judge Feedback:
            </p>
            {latestEvaluation.feedback.issues.map((issue, idx) => (
              <p key={idx} className="text-sm text-yellow-600 dark:text-yellow-500">
                • [{issue.severity}] {issue.description}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50 rounded-b-lg flex justify-end gap-2">
        {onEdit && (
          <button
            onClick={() => onEdit(question)}
            className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
          >
            Edit
          </button>
        )}
        {onRegenerate && question.status !== 'approved' && (
          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isRegenerating ? 'Regenerating...' : 'Regenerate'}
          </button>
        )}
      </div>
    </div>
  );
}

export default QuestionCard;
