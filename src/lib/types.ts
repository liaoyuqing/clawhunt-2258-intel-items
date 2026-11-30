export type IntelStatus =
  | 'pending_check'
  | 'pending_approve'
  | 'approved'
  | 'published'
  | 'expired'
  | 'failed'
  | 'discarded';

export type DiscardReason =
  | 'no_original_link'
  | 'host_mismatch'
  | 'not_article'
  | 'paywalled'
  | 'source_rotated';

export interface IntelUser {
  id: string;
  name: string;
}

export interface IntelItem {
  id: string;
  title: string;
  summary: string;
  publisher: string;
  source: string;
  pubDate: string;
  policyType: string;
  industry: string;
  regionLevel: string;
  regionName: string;
  deadline: string;
  matchedMembers: number;
  highRelevance: boolean;
  status: IntelStatus;
  claimedBy: IntelUser | null;
  failedStep: string | null;
  discardReason: string | null;
  rerunCount: number;
}
