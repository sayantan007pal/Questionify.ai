'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { PageBody } from '@/design-system/patterns/AppShell';
import { useAppDispatch } from '@/store/hooks';
import { fetchCodingGenerationStatus } from '@/store/slices/codingGenerationSlice';
import { codingRunPath } from './coding';
import { RunNotFound } from './RunNotFound';

/** Sends /generate-coding/[id] on to results (once problems exist or the run ended) or to progress. */
export default function CodingGenerationDetailPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const id = useParams().id as string;
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    dispatch(fetchCodingGenerationStatus(id))
      .unwrap()
      .then((data) => router.replace(codingRunPath(id, data?.status)))
      .catch(() => setNotFound(true));
  }, [id, dispatch, router]);

  return (
    <AppFrame active="coding" mobileTitle="Coding generation" mobileBackHref="/generations">
      <PageBody width="narrow">
        {notFound ? (
          <RunNotFound />
        ) : (
          <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-fg-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Loading…
          </p>
        )}
      </PageBody>
    </AppFrame>
  );
}
