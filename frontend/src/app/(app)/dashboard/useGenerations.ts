'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { GenerationKind } from '@/design-system/patterns/Generation';
import { codingGenerationsAPI, generationsAPI } from '@/lib/api';
import { useAppDispatch } from '@/store/hooks';
import { startGeneration } from '@/store/slices/generationSlice';
import type { Pagination } from '@/types';
import { isRunning, kindOf, toGenerationSummary, type GenerationProgress, type ListedGeneration } from './generationSummary';

const POLL_MS = 8000;

interface Entry {
  gen: ListedGeneration;
  progress?: GenerationProgress;
  /** Its progress came from a poll, after the page loaded. */
  polled?: boolean;
}

const fetchProgress = (kind: GenerationKind, id: string): Promise<GenerationProgress | undefined> =>
  (kind === 'coding' ? codingGenerationsAPI.getStatus(id) : generationsAPI.getProgress(id)).then(
    (res) => res.data.data,
    () => undefined, // the row falls back to what the list says
  );

/**
 * One page of the user's generations (GET /generations lists text and coding ones together),
 * each with its question counts and pipeline tracking. Runs still in progress are polled every 8 s.
 */
export function useGenerations(page: number, limit = 10) {
  const dispatch = useAppDispatch();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loads, setLoads] = useState(0);
  const [retrying, setRetrying] = useState<string[]>([]);

  useEffect(() => {
    let current = true;
    setEntries(null);
    setError(null);
    generationsAPI
      .getAll(page, limit)
      .then(async ({ data }) => {
        const gens: ListedGeneration[] = data.data;
        // shortcut: one progress request per row, as the list has no question counts; add them to GET /generations to drop these.
        const progress = await Promise.all(gens.map((g) => fetchProgress(kindOf(g), g.id)));
        if (!current) return;
        setEntries(gens.map((gen, i) => ({ gen, progress: progress[i] })));
        setPagination(data.pagination);
      })
      .catch((err) => current && setError(err.response?.data?.message || 'Could not load your generations.'));
    return () => {
      current = false;
    };
  }, [page, limit, loads]);

  const refresh = useCallback(async (targets: { kind: GenerationKind; id: string }[]) => {
    const results = await Promise.all(targets.map((t) => fetchProgress(t.kind, t.id)));
    setEntries((prev) =>
      prev?.map((e) => {
        const p = results[targets.findIndex((t) => t.id === e.gen.id)];
        return p ? { ...e, progress: p, polled: true } : e;
      }) ?? null,
    );
  }, []);

  const now = new Date();
  const rows =
    entries?.map((e) => {
      const summary = toGenerationSummary(e.gen, e.progress, now);
      return { ...e, summary, running: isRunning(summary.status) };
    }) ?? null;

  // The key changes when a run finishes, which restarts the timer for the rest or stops it.
  const running = (rows ?? []).filter((r) => r.running).map((r) => `${r.summary.kind}:${r.summary.id}`).join(' ');
  useEffect(() => {
    if (!running) return;
    const targets = running.split(' ').map((key) => {
      const [kind, id] = key.split(':');
      return { kind: kind as GenerationKind, id };
    });
    let busy = false; // a slow response must not land after a newer one
    const timer = setInterval(() => {
      if (busy) return;
      busy = true;
      refresh(targets).finally(() => {
        busy = false;
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, refresh]);

  /** Restarts a failed text generation (the API has no restart for coding runs). Resolves to whether it restarted. */
  const retry = async (id: string) => {
    if (retrying.includes(id)) return false;
    setRetrying((ids) => [...ids, id]);
    let restarted = false;
    try {
      await dispatch(startGeneration(id)).unwrap();
      toast.success('Generation restarted');
      restarted = true;
    } catch (message) {
      toast.error(typeof message === 'string' ? message : 'Could not restart the generation');
    }
    // Re-read the row either way: a start that timed out here may still have started on the server.
    const [doc, progress] = await Promise.all([
      generationsAPI.getById(id).then((res) => res.data.data.generation as ListedGeneration, () => undefined),
      fetchProgress('text', id),
    ]);
    setEntries((prev) => prev?.map((e) => (e.gen.id === id ? { gen: doc ? { ...e.gen, status: doc.status, errorMessage: doc.errorMessage, updatedAt: doc.updatedAt } : e.gen, progress: progress ?? e.progress } : e)) ?? null);
    setRetrying((ids) => ids.filter((x) => x !== id));
    return restarted;
  };

  return {
    /** null while loading. */
    rows,
    pagination,
    error,
    reload: () => setLoads((n) => n + 1),
    retry,
    /** Ids whose restart is in flight. */
    retrying,
    /** For a polite live region: polled runs that have finished while the page was open. */
    announcement: rows?.filter((r) => r.polled && !r.running).map((r) => `${r.summary.title}: ${r.summary.status}.`).join(' ') ?? '',
  };
}
