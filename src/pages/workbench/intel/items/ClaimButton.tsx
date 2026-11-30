import { Button } from 'tdesign-react';
import { CURRENT_USER } from '@/api/intelApi';
import type { IntelItem } from '@/lib/types';

export interface ClaimButtonProps {
  item: IntelItem;
  pending: boolean;
  onClaim: (item: IntelItem) => void;
}

/**
 * Claim-lock button with three states:
 *  - free            -> enabled 领取核对
 *  - claimed by me   -> 你正在核对 + enabled 进入核对
 *  - claimed by other-> disabled 领取核对 and the claimer name is shown
 */
export function ClaimButton({ item, pending, onClaim }: ClaimButtonProps) {
  const claimer = item.claimedBy;
  const mine = claimer !== null && claimer.id === CURRENT_USER.id;
  const others = claimer !== null && claimer.id !== CURRENT_USER.id;

  if (others) {
    return (
      <div className="claim-cell" data-testid={`claim-cell-${item.id}`}>
        <Button
          tag="button"
          theme="default"
          variant="outline"
          disabled
          data-testid={`claim-button-${item.id}`}
          title={`已被${claimer.name}领取`}
        >
          领取核对
        </Button>
        <span className="claim-owner" data-testid={`claim-owner-${item.id}`}>
          已被 {claimer.name} 领取
        </span>
      </div>
    );
  }

  if (mine) {
    return (
      <div className="claim-cell" data-testid={`claim-cell-${item.id}`}>
        <Button
          tag="button"
          theme="primary"
          variant="outline"
          data-testid={`claim-button-${item.id}`}
        >
          进入核对
        </Button>
        <span className="claim-self" data-testid={`claim-owner-${item.id}`}>你正在核对</span>
      </div>
    );
  }

  return (
    <div className="claim-cell" data-testid={`claim-cell-${item.id}`}>
      <Button
        tag="button"
        theme="primary"
        loading={pending}
        data-testid={`claim-button-${item.id}`}
        onClick={() => onClaim(item)}
      >
        领取核对
      </Button>
    </div>
  );
}
