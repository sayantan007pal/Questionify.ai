import { useEffect, useState } from 'react';
import { generationsAPI } from '@/lib/api';

/** The run's target role, for page titles. The coding status endpoint leaves it out, so read the run once. */
export function useRunTitle(id: string): string | undefined {
  const [title, setTitle] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let live = true;
    setTitle(undefined);
    generationsAPI
      .getById(id)
      .then((r) => live && setTitle(r.data?.data?.generation?.jdRequirements?.targetRole))
      .catch(() => undefined); // the title falls back to a generic one
    return () => {
      live = false;
    };
  }, [id]);
  return title;
}
