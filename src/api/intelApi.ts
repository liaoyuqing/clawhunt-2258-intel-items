import rawItems from '../../mock/items.json';
import type { IntelItem, IntelUser } from '@/lib/types';

/**
 * Mock data service. Every mutation stays in memory so the page can be demoed
 * without a backend; the real workbench API replaces these four functions and
 * keeps the same Promises / error shape (see README, "integration points").
 */
export const CURRENT_USER: IntelUser = { id: 'u-1001', name: '分析员·岚' };

const SEED = rawItems as IntelItem[];
const DELAY_MS = 10;

function clone(item: IntelItem): IntelItem {
  return { ...item, claimedBy: item.claimedBy ? { ...item.claimedBy } : null };
}

let store: IntelItem[] = SEED.map(clone);

/**
 * Demo instrumentation: every claim / rerun call is appended here so the UI
 * tests can assert "called exactly once with this id" without mocking modules.
 */
export const apiCallLog: string[] = [];

export function resetIntelStore(): void {
  store = SEED.map(clone);
  apiCallLog.length = 0;
}

export function listItems(): IntelItem[] {
  return store.map(clone);
}

export class ClaimConflictError extends Error {
  readonly code = 'CLAIM_CONFLICT';
  readonly itemId: string;
  readonly claimer: IntelUser;

  constructor(itemId: string, claimer: IntelUser) {
    super('已被他人领取');
    this.name = 'ClaimConflictError';
    this.itemId = itemId;
    this.claimer = { ...claimer };
  }
}

function wait(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, DELAY_MS);
  });
}

function findItem(itemId: string): IntelItem {
  const item = store.find((row) => row.id === itemId);
  if (!item) throw new Error('条目不存在: ' + itemId);
  return item;
}

/** Claim an item. A second person claiming the same row gets a 409-shaped error. */
export async function claimItem(itemId: string, user: IntelUser = CURRENT_USER): Promise<IntelItem> {
  apiCallLog.push('claim:' + itemId);
  await wait();
  const item = findItem(itemId);
  if (item.claimedBy && item.claimedBy.id !== user.id) {
    throw new ClaimConflictError(itemId, item.claimedBy);
  }
  item.claimedBy = { ...user };
  return clone(item);
}

/** Re-run the failed pipeline step; the item goes back to 待核对. */
export async function rerunExtraction(itemId: string): Promise<IntelItem> {
  apiCallLog.push('rerun:' + itemId);
  await wait();
  const item = findItem(itemId);
  if (item.status !== 'failed') {
    throw new Error('该条目不在加工失败栏: ' + itemId);
  }
  item.status = 'pending_check';
  item.failedStep = null;
  item.rerunCount += 1;
  return clone(item);
}

/**
 * Test/demo seam: pretend someone else grabbed the row between render and click,
 * so the 409 conflict path is reachable from the UI without two browsers.
 */
export function simulateConcurrentClaim(itemId: string, user: IntelUser): void {
  const item = findItem(itemId);
  item.claimedBy = { ...user };
}
