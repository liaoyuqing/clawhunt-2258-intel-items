import type { IntelStatus } from './types';

/** Tab order is fixed: it is the single source for the tab strip and for counts. */
export const STATUS_ORDER: IntelStatus[] = [
  'pending_check',
  'pending_approve',
  'approved',
  'published',
  'expired',
  'failed',
  'discarded',
];

export const STATUS_LABEL: Record<IntelStatus, string> = {
  pending_check: '待核对',
  pending_approve: '待审批',
  approved: '已通过',
  published: '已发布',
  expired: '已过期',
  failed: '加工失败',
  discarded: '已丢弃',
};

/** English enum -> Chinese label shown in the UI. Unknown values fall back. */
export const DISCARD_REASON_LABEL: Record<string, string> = {
  no_original_link: '无原文链接',
  host_mismatch: '主机不符',
  not_article: '非文章页',
  paywalled: '全文需登录或付费',
  source_rotated: '来源页已改版（待人工判定）',
};

export const FALLBACK_DISCARD_LABEL = '其他原因';

export function discardReasonLabel(reason: string | null | undefined): string {
  if (!reason) return FALLBACK_DISCARD_LABEL;
  return DISCARD_REASON_LABEL[reason] ?? FALLBACK_DISCARD_LABEL;
}

/** Tab badge label for a status, keeping the English key out of the visible UI. */
export function statusLabel(status: IntelStatus): string {
  return STATUS_LABEL[status] ?? '未知状态';
}
