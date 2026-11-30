import { Tabs } from 'tdesign-react';
import { STATUS_LABEL, STATUS_ORDER } from '@/lib/status';
import type { IntelStatus } from '@/lib/types';

export interface StatusTabsProps {
  value: IntelStatus;
  counts: Record<IntelStatus, number>;
  onChange: (status: IntelStatus) => void;
}

/** Seven status tabs; every badge is a count over the same mock array. */
export function StatusTabs({ value, counts, onChange }: StatusTabsProps) {
  return (
    <div className="status-tabs" data-testid="status-tabs">
      <Tabs value={value} onChange={(next) => onChange(next as IntelStatus)}>
        {STATUS_ORDER.map((status) => (
          <Tabs.TabPanel
            key={status}
            value={status}
            label={
              <span className="tab-label" data-testid={`tab-${status}`}>
                <span className="tab-name">{STATUS_LABEL[status]}</span>
                <span
                  className={status === value ? 'tab-count tab-count--active' : 'tab-count'}
                  data-testid={`tab-badge-${status}`}
                >
                  {counts[status]}
                </span>
              </span>
            }
          />
        ))}
      </Tabs>
    </div>
  );
}
