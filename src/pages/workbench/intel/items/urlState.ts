import { sortItems } from '@/lib/format';
import { STATUS_ORDER } from '@/lib/status';
import type { IntelItem, IntelStatus } from '@/lib/types';

export const PAGE_SIZE = 20;

export interface ItemsQuery {
  status: IntelStatus;
  source: string;
  policyType: string;
  industry: string;
  regionLevel: string;
  from: string;
  to: string;
  highOnly: boolean;
  q: string;
  page: number;
}

/** Query-parameter names. They are the contract with the browser URL. */
export const PARAM = {
  status: 'status',
  source: 'source',
  policyType: 'policyType',
  industry: 'industry',
  regionLevel: 'region',
  from: 'from',
  to: 'to',
  highOnly: 'high',
  q: 'q',
  page: 'page',
} as const;

export const DEFAULT_QUERY: ItemsQuery = {
  status: 'pending_check',
  source: '',
  policyType: '',
  industry: '',
  regionLevel: '',
  from: '',
  to: '',
  highOnly: false,
  q: '',
  page: 1,
};

function isStatus(value: string | null): value is IntelStatus {
  return value !== null && (STATUS_ORDER as string[]).includes(value);
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** URL -> state. Unknown values are dropped instead of throwing. */
export function parseQuery(params: URLSearchParams): ItemsQuery {
  const status = params.get(PARAM.status);
  const pageRaw = Number(params.get(PARAM.page));
  const from = params.get(PARAM.from) ?? '';
  const to = params.get(PARAM.to) ?? '';
  return {
    status: isStatus(status) ? status : DEFAULT_QUERY.status,
    source: params.get(PARAM.source) ?? '',
    policyType: params.get(PARAM.policyType) ?? '',
    industry: params.get(PARAM.industry) ?? '',
    regionLevel: params.get(PARAM.regionLevel) ?? '',
    from: isIsoDate(from) ? from : '',
    to: isIsoDate(to) ? to : '',
    highOnly: params.get(PARAM.highOnly) === '1' || params.get(PARAM.highOnly) === 'true',
    q: params.get(PARAM.q) ?? '',
    page: Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1,
  };
}

/** State -> URL. Empty filters are removed so a cleared filter leaves no residue. */
export function buildSearchParams(query: ItemsQuery): URLSearchParams {
  const params = new URLSearchParams();
  params.set(PARAM.status, query.status);
  if (query.source) params.set(PARAM.source, query.source);
  if (query.policyType) params.set(PARAM.policyType, query.policyType);
  if (query.industry) params.set(PARAM.industry, query.industry);
  if (query.regionLevel) params.set(PARAM.regionLevel, query.regionLevel);
  if (query.from) params.set(PARAM.from, query.from);
  if (query.to) params.set(PARAM.to, query.to);
  if (query.highOnly) params.set(PARAM.highOnly, '1');
  if (query.q) params.set(PARAM.q, query.q);
  if (query.page > 1) params.set(PARAM.page, String(query.page));
  return params;
}

export function countsByStatus(items: IntelItem[]): Record<IntelStatus, number> {
  const counts = Object.fromEntries(STATUS_ORDER.map((status) => [status, 0])) as Record<IntelStatus, number>;
  for (const item of items) {
    if (item.status in counts) counts[item.status] += 1;
  }
  return counts;
}

function matchesKeyword(item: IntelItem, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return true;
  return (
    item.title.toLowerCase().includes(needle) || item.summary.toLowerCase().includes(needle)
  );
}

/** Status + filters + keyword, sorted. Pagination is applied separately. */
export function applyFilters(items: IntelItem[], query: ItemsQuery): IntelItem[] {
  const filtered = items.filter((item) => {
    if (item.status !== query.status) return false;
    if (query.source && item.source !== query.source) return false;
    if (query.policyType && item.policyType !== query.policyType) return false;
    if (query.industry && item.industry !== query.industry) return false;
    if (query.regionLevel && item.regionLevel !== query.regionLevel) return false;
    if (query.highOnly && !item.highRelevance) return false;
    if (query.from && item.pubDate < query.from) return false;
    if (query.to && item.pubDate > query.to) return false;
    return matchesKeyword(item, query.q);
  });
  return sortItems(filtered);
}

export function totalPages(total: number, size: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

export function paginate<T>(rows: T[], page: number, size: number = PAGE_SIZE): T[] {
  const safePage = Math.min(Math.max(1, page), totalPages(rows.length, size));
  const start = (safePage - 1) * size;
  return rows.slice(start, start + size);
}
