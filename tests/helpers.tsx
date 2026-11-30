import { render, screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import IntelItemsPage from '@/pages/workbench/intel/items';
import type { IntelItem, IntelStatus } from '@/lib/types';
import rawItems from '../mock/items.json';

export const MOCK_ITEMS = rawItems as IntelItem[];

export const MOCK_COUNTS: Record<IntelStatus, number> = {
  pending_check: 0,
  pending_approve: 0,
  approved: 0,
  published: 0,
  expired: 0,
  failed: 0,
  discarded: 0,
};
for (const item of MOCK_ITEMS) MOCK_COUNTS[item.status] += 1;

export function itemsByStatus(status: IntelStatus): IntelItem[] {
  return MOCK_ITEMS.filter((item) => item.status === status);
}

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="loc-search">{location.search}</span>;
}

/** Mount the page on a memory router; returns the current search string. */
export function renderPage(initialEntry = '/workbench/intel/items') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <IntelItemsPage />
    </MemoryRouter>,
  );
}

export function currentSearch(): string {
  return screen.getByTestId('loc-search').textContent ?? '';
}

export function searchParams(): URLSearchParams {
  return new URLSearchParams(currentSearch());
}

/**
 * Data rows only. TDesign renders a single placeholder <tr class="t-table__empty-row">
 * when a filter matches nothing, which must not be counted as a result row.
 */
export function bodyRows(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-testid="items-table"] tbody tr'),
  ).filter((row) => !row.classList.contains('t-table__empty-row'));
}

export function badge(status: IntelStatus): number {
  return Number(screen.getByTestId(`tab-badge-${status}`).textContent);
}

export async function clickTab(user: UserEvent, status: IntelStatus): Promise<void> {
  const label = screen.getByTestId(`tab-${status}`);
  const navItem = label.closest('.t-tabs__nav-item') as HTMLElement | null;
  if (!navItem) throw new Error('tab nav item not found for ' + status);
  await user.click(navItem);
}

/** Open a TDesign Select and click the option with the exact label. */
export async function pickOption(user: UserEvent, fieldTestId: string, label: string): Promise<void> {
  const field = screen.getByTestId(fieldTestId);
  const input = field.querySelector('.t-input__inner') as HTMLElement | null;
  if (!input) throw new Error('select input not found in ' + fieldTestId);
  await user.click(input);
  const dropdowns = Array.from(document.querySelectorAll('.t-select__dropdown'));
  const dropdown = dropdowns[dropdowns.length - 1];
  if (!dropdown) throw new Error('select dropdown did not open for ' + fieldTestId);
  const options = Array.from(dropdown.querySelectorAll('.t-select-option'));
  const option = options.find((node) => (node.textContent ?? '').trim() === label);
  if (!option) throw new Error('option not found: ' + label);
  await user.click(option as HTMLElement);
}

export async function clickPage(user: UserEvent, page: number): Promise<void> {
  const pagination = screen.getByTestId('pagination');
  const numbers = Array.from(pagination.querySelectorAll('.t-pagination__number'));
  const target = numbers.find((node) => (node.textContent ?? '').trim() === String(page));
  if (!target) throw new Error('pagination page button not found: ' + page);
  await user.click(target as HTMLElement);
}

/** The visible label of a TDesign Select lives in the input's value, not in textContent. */
export function selectValue(fieldTestId: string): string {
  const field = screen.getByTestId(fieldTestId);
  const input = field.querySelector('.t-input__inner') as HTMLInputElement | null;
  if (!input) throw new Error('select input not found in ' + fieldTestId);
  return input.value;
}

export function keywordInput(): HTMLInputElement {
  const field = screen.getByTestId('filter-keyword');
  const input = field.querySelector('input') as HTMLInputElement | null;
  if (!input) throw new Error('keyword input not found');
  return input;
}

export function rowByItemId(itemId: string): HTMLElement {
  const title = screen.getByTestId(`title-${itemId}`);
  const row = title.closest('tr');
  if (!row) throw new Error('row not found for ' + itemId);
  return row as HTMLElement;
}

export function rowText(itemId: string): string {
  return rowByItemId(itemId).textContent ?? '';
}

export function resultMeta(): HTMLElement {
  return screen.getByTestId('result-meta');
}

export function tableText(): string {
  return within(screen.getByTestId('items-table')).queryByRole('table')?.textContent ?? '';
}

export function filterItemsByUrl(items: IntelItem[], params: URLSearchParams): IntelItem[] {
  const status = params.get('status');
  const source = params.get('source');
  const policyType = params.get('policyType');
  const industry = params.get('industry');
  const region = params.get('region');
  const from = params.get('from');
  const to = params.get('to');
  const high = params.get('high') === '1';
  const q = (params.get('q') ?? '').trim().toLowerCase();
  return items.filter((item) => {
    if (status && item.status !== status) return false;
    if (source && item.source !== source) return false;
    if (policyType && item.policyType !== policyType) return false;
    if (industry && item.industry !== industry) return false;
    if (region && item.regionLevel !== region) return false;
    if (from && item.pubDate < from) return false;
    if (to && item.pubDate > to) return false;
    if (high && !item.highRelevance) return false;
    if (q && !(item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q))) return false;
    return true;
  });
}
