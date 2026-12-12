'use client';
import { ago, type AgoLabels } from '@/lib/i18n';
import { useNow } from '@/lib/useNow';

/** Relative time, computed in the browser so static pages stay correct. */
export function Ago({ iso, t }: { iso: string; t: AgoLabels }) {
  const now = useNow();
  return <time dateTime={iso} suppressHydrationWarning>{now == null ? '' : ago(iso, t, now)}</time>;
}
