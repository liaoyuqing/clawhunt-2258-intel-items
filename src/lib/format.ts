import type { IntelItem } from './types';

/** 1240 -> 1,240 ; keeps zero as 0. */
export function formatMembers(value: number): string {
  const safe = Number.isFinite(value) ? Math.trunc(value) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** High relevance first, then newest publish date, then id for a stable order. */
export function sortItems(items: IntelItem[]): IntelItem[] {
  return [...items].sort((a, b) => {
    if (a.highRelevance !== b.highRelevance) return a.highRelevance ? -1 : 1;
    if (a.pubDate !== b.pubDate) return a.pubDate < b.pubDate ? 1 : -1;
    return a.id < b.id ? -1 : 1;
  });
}
