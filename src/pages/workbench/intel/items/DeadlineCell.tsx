import { countdown, todayKey } from '@/lib/clock';

export interface DeadlineCellProps {
  deadline: string;
  today?: string;
}

/** Date + countdown; an orange badge marks deadlines within 7 days. */
export function DeadlineCell({ deadline, today = todayKey() }: DeadlineCellProps) {
  const state = countdown(deadline, today);
  const className = state.urgent
    ? 'deadline deadline--urgent'
    : state.expired
      ? 'deadline deadline--expired'
      : 'deadline';
  return (
    <span
      className={className}
      data-testid="deadline"
      data-days={String(state.days)}
      data-urgent={state.urgent ? '1' : '0'}
    >
      <span className="deadline__date">{deadline}</span>
      <span className="deadline__count">{state.label}</span>
    </span>
  );
}
