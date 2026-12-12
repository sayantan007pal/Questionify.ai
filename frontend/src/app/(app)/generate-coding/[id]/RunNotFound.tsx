'use client';

import { useRouter } from 'next/navigation';
import { SearchX } from 'lucide-react';
import { Button } from '@/design-system/components/Button';
import { EmptyState } from '@/design-system/components/Misc';

/** A run id that doesn't exist or isn't the user's. */
export function RunNotFound() {
  const router = useRouter();
  return (
    <EmptyState
      icon={<SearchX className="h-5 w-5" aria-hidden />}
      title="Generation not found"
      description="The coding generation you're looking for doesn't exist."
      action={<Button onClick={() => router.push('/generations')}>Go to history</Button>}
    />
  );
}
