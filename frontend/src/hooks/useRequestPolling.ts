import { useState, useEffect, useCallback, useRef } from 'react';
import { requestsAPI } from '@/lib/api';
import { RequestTracking, V2Question } from '@/types';
import { generationLogger } from '@/lib/logger';

/**
 * Hook configuration options
 */
interface UseRequestPollingOptions {
  /** Polling interval in milliseconds (default: 3000) */
  interval?: number;
  /** Whether to start polling immediately (default: true) */
  enabled?: boolean;
  /** Callback when request completes */
  onComplete?: (data: RequestTracking) => void;
  /** Callback when request fails */
  onError?: (error: Error) => void;
  /** Stop polling when complete (default: true) */
  stopOnComplete?: boolean;
}

/**
 * Hook return value
 */
interface UseRequestPollingReturn {
  /** Current request status data */
  data: RequestTracking | null;
  /** Whether the request is still loading initially */
  isLoading: boolean;
  /** Error if any */
  error: Error | null;
  /** Whether polling is currently active */
  isPolling: boolean;
  /** Start polling manually */
  startPolling: () => void;
  /** Stop polling manually */
  stopPolling: () => void;
  /** Refetch immediately */
  refetch: () => Promise<void>;
}

/**
 * useRequestPolling - Poll for multi-agent request status
 * 
 * Automatically polls the backend for request status updates and stops
 * when the request completes or errors out.
 * 
 * @param requestId - The unique request tracking ID
 * @param options - Configuration options
 * @returns Polling state and controls
 */
export function useRequestPolling(
  requestId: string | null,
  options: UseRequestPollingOptions = {}
): UseRequestPollingReturn {
  const {
    interval = 3000,
    enabled = true,
    onComplete,
    onError,
    stopOnComplete = true,
  } = options;

  const [data, setData] = useState<RequestTracking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);

  // Update refs when callbacks change
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onComplete, onError]);

  /**
   * Fetch the current status
   */
  const fetchStatus = useCallback(async () => {
    if (!requestId) return;

    try {
      const response = await requestsAPI.getStatus(requestId);
      const statusData = response.data.data as RequestTracking;
      
      setData(statusData);
      setError(null);
      setIsLoading(false);

      generationLogger.debug(`Request ${requestId} status: ${statusData.status}`);

      // Check if complete
      if (statusData.status === 'complete' || statusData.status === 'failed' || statusData.status === 'partial') {
        generationLogger.info(`Request ${requestId} finished with status: ${statusData.status}`);
        
        if (stopOnComplete) {
          setIsPolling(false);
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }
        
        if (statusData.status === 'complete' || statusData.status === 'partial') {
          onCompleteRef.current?.(statusData);
        } else if (statusData.status === 'failed') {
          onErrorRef.current?.(new Error('Request failed'));
        }
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch status');
      generationLogger.error(`Failed to fetch status for ${requestId}:`, error.message);
      setError(error);
      setIsLoading(false);
      onErrorRef.current?.(error);
    }
  }, [requestId, stopOnComplete]);

  /**
   * Start polling
   */
  const startPolling = useCallback(() => {
    if (!requestId || intervalRef.current) return;

    generationLogger.info(`Starting polling for request: ${requestId}`);
    setIsPolling(true);
    fetchStatus(); // Fetch immediately

    intervalRef.current = setInterval(fetchStatus, interval);
  }, [requestId, interval, fetchStatus]);

  /**
   * Stop polling
   */
  const stopPolling = useCallback(() => {
    generationLogger.info(`Stopping polling for request: ${requestId || 'unknown'}`);
    setIsPolling(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [requestId]);

  /**
   * Manual refetch
   */
  const refetch = useCallback(async () => {
    await fetchStatus();
  }, [fetchStatus]);

  // Auto-start polling when enabled and requestId changes
  useEffect(() => {
    if (enabled && requestId) {
      startPolling();
    }

    return () => {
      stopPolling();
    };
  }, [enabled, requestId, startPolling, stopPolling]);

  return {
    data,
    isLoading,
    error,
    isPolling,
    startPolling,
    stopPolling,
    refetch,
  };
}

/**
 * Hook return value for questions polling
 */
interface UseQuestionsPollingReturn {
  questions: V2Question[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * useQuestionsPolling - Fetch questions for a request
 * 
 * @param requestId - The unique request tracking ID
 * @param statusFilter - 'approved' | 'all'
 * @returns Questions and loading state
 */
export function useQuestionsPolling(
  requestId: string | null,
  statusFilter: 'approved' | 'all' = 'approved'
): UseQuestionsPollingReturn {
  const [questions, setQuestions] = useState<V2Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuestions = useCallback(async () => {
    if (!requestId) return;

    try {
      setIsLoading(true);
      const response = await requestsAPI.getQuestions(requestId, statusFilter);
      setQuestions(response.data.data.questions as V2Question[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch questions'));
    } finally {
      setIsLoading(false);
    }
  }, [requestId, statusFilter]);

  useEffect(() => {
    if (requestId) {
      fetchQuestions();
    }
  }, [requestId, fetchQuestions]);

  return {
    questions,
    isLoading,
    error,
    refetch: fetchQuestions,
  };
}

export default useRequestPolling;
