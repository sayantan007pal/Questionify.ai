'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppFrame } from '@/components/AppFrame';
import { PageBody } from '@/design-system/patterns/AppShell';
import { useAppDispatch } from '@/store/hooks';
import { fetchGeneration } from '@/store/slices/generationSlice';
import { generationHref } from './flow';
import { GenerationNotFound, PageLoading } from './shared';

/** Sends a generation to the step it is at. */
export default function GenerationPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    // A fresh fetch: the store may hold an older status of this generation.
    dispatch(fetchGeneration(id))
      .unwrap()
      .then((g) => router.replace(generationHref(id, g.status, g.questionCategory)))
      .catch(() => setMissing(true));
  }, [dispatch, id, router]);

  return (
    <AppFrame active="history" mobileTitle="Generation" mobileBackHref="/dashboard">
      <PageBody width="narrow">{missing ? <GenerationNotFound /> : <PageLoading />}</PageBody>
    </AppFrame>
  );
}
