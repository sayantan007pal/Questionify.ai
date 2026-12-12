'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { generationsAPI } from '@/lib/api';

/**
 * Generation Detail Page - Redirects to appropriate sub-page based on status
 */
export default function GenerationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAndRedirect() {
      if (!id) return;

      try {
        const response = await generationsAPI.getById(id);
        const generation = response.data.data;

        // Redirect based on status
        switch (generation.status) {
          case 'pending':
          case 'clarifying':
            // Go to review/clarification page
            router.replace(`/generate/${id}/review`);
            break;
          
          case 'researching':
          case 'generating':
            // Go to progress page
            router.replace(`/generate/${id}/progress`);
            break;
          
          case 'completed':
            // Go to results page
            router.replace(`/generate/${id}/results`);
            break;
          
          case 'failed':
            // Go to results page (will show error state)
            router.replace(`/generate/${id}/results`);
            break;
          
          default:
            // Default to progress page
            router.replace(`/generate/${id}/progress`);
        }
      } catch (err) {
        console.error('Failed to fetch generation:', err);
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
            The generation you&apos;re looking for doesn&apos;t exist.
          </p>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Loading state while redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 dark:text-gray-400">Loading generation...</p>
      </div>
    </div>
  );
}
