import { discardReasonLabel } from '@/lib/status';

/** Chinese label for a discard reason; unknown codes never leak into the UI. */
export function DiscardReason({ reason }: { reason: string | null }) {
  return (
    <span className="discard-reason" data-testid="discard-reason">
      {discardReasonLabel(reason)}
    </span>
  );
}
