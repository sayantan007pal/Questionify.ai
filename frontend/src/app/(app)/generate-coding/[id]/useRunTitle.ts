import { useEffect, useState } from 'react';
import { generationsAPI } from '@/lib/api';
import { generationTitle } from '../../dashboard/generationSummary';

/** "Role — Company" as the dashboard shows it. The coding status endpoint leaves the JD out, so read the run once. */
export function useRunTitle(id: string): string | undefined {
  const [title, setTitle] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let live = true;
    setTitle(undefined);
    generationsAPI
      .getById(id)
      .then((r) => {
        const generation = r.data?.data?.generation;
        if (live && generation) setTitle(generationTitle(generation, 'coding'));
      })
      .catch(() => undefined); // the title falls back to a generic one
    return () => {
      live = false;
    };
  }, [id]);
  return title;
}
