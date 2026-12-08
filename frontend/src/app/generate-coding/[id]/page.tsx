'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { codingQuestionsAPI } from '@/lib/api';

/**
 * Coding Generation Detail Page - Redirects to appropriate sub-page based on status
 * 
 * Navigation logic:
 * - If questions exist (approved > 0 or hasGeneratedQuestions) -> results page
 * - Otherwise -> progress page
 */
export default function CodingGenerationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAndRedirect() {
      if (!id) return;

      try {
        const response = await codingQuestionsAPI.getStatus(id);
        const data = response.data?.data || response.data;
        
        const {
          status,
          hasGeneratedQuestions,
          questionStats,
        } = data;

        // If there are any generated questions, go to results page
        // This allows viewing already-generated questions while more are being generated
        const hasQuestions = 
          hasGeneratedQuestions || 
          (questionStats?.approved && questionStats.approved > 0) ||
          (questionStats?.total && questionStats.total > 0);

        if (hasQuestions) {
          // Go to results page to view generated questions
          router.replace(`/generate-coding/${id}/results`);
        } else if (status === 'completed' || status === 'failed') {
          // Completed or failed with no questions - show results (which will show appropriate message)
          router.replace(`/generate-coding/${id}/results`);
        } else {
          // Still generating with no questions yet - show progress
          router.replace(`/generate-coding/${id}/progress`);
        }
      } catch (err) {
        console.error('Failed to fetch coding generation status:', err);
        setError('Generation not found');
        setIsLoading(false);
      }
    }

    fetchAndRedirect();
  }, [id, router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Generation Not Found
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            The coding generation you&apos;re looking for doesn&apos;t exist.
          </p>
          <button
            onClick={() => router.push('/generations')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Generations
          </button>
        </div>
      </div>
    );
  }

  // Loading state while fetching and redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      </div>
    </div>
  );
}
