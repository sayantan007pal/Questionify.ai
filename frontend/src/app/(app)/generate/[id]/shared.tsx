'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, SearchX } from 'lucide-react';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState } from '@/design-system/components/Misc';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchGeneration } from '@/store/slices/generationSlice';

/** Loads the generation into the store; `missing` once the API says it does not exist. */
export function useGeneration(id: string) {
  const dispatch = useAppDispatch();
  const current = useAppSelector((s) => s.generation.currentGeneration);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setMissing(false);
    dispatch(fetchGeneration(id))
      .unwrap()
      .catch(() => setMissing(true));
  }, [dispatch, id]);

  // The store may still hold the generation viewed before this one.
  return { generation: current?.id === id ? current : null, missing };
}

export function PageLoading() {
  return (
    <div className="flex justify-center py-20" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-fg-muted" aria-hidden />
      <span className="sr-only">Loading generation</span>
    </div>
  );
}

export function GenerationNotFound() {
  const router = useRouter();
  return (
    <>
      {/* EmptyState's title is an h3: the page still needs its h1. */}
      <h1 className="sr-only">Generation</h1>
      <EmptyState
        icon={<SearchX className="h-5 w-5" />}
        title="Generation not found"
        description="It may have been deleted, or the link is wrong."
        action={<Button onClick={() => router.push('/dashboard')}>Go to dashboard</Button>}
      />
    </>
  );
}

export function FailedNotice({ message }: { message?: string }) {
  return (
    <Card role="alert" className="flex flex-col gap-1 border-danger bg-danger-soft">
      <p className="font-heading text-base font-semibold text-danger-fg">Generation failed</p>
      <p className="text-sm text-fg">{message || 'An error occurred during generation.'}</p>
    </Card>
  );
}
