/**
 * The demo runs on a fixed clock so screenshots, countdowns and tests are
 * reproducible. When the page is wired to a real backend, replace
 * `todayKey()` with the server date (the contract is a YYYY-MM-DD string).
 */
/** Overridable from the build environment (VITE_DEMO_TODAY), so the demo date is
 * configuration rather than a constant baked into source. */
export const DEMO_TODAY = (import.meta.env.VITE_DEMO_TODAY as string | undefined) || '2026-12-01';

export const URGENT_DAYS = 7;

export function todayKey(): string {
  return DEMO_TODAY;
}

/** Calendar-day distance between two YYYY-MM-DD strings (a - b). */
export function daysBetween(a: string, b: string): number {
  const left = Date.parse(a.slice(0, 10) + 'T00:00:00Z');
  const right = Date.parse(b.slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(left) || Number.isNaN(right)) return Number.NaN;
  return Math.round((left - right) / 86400000);
}

export interface Countdown {
  days: number;
  label: string;
  urgent: boolean;
  expired: boolean;
}

export function countdown(deadline: string, today: string = todayKey()): Countdown {
  const days = daysBetween(deadline, today);
  if (Number.isNaN(days)) {
    return { days, label: '日期待补全', urgent: false, expired: false };
  }
  if (days < 0) {
    return { days, label: `已过期 ${Math.abs(days)} 天`, urgent: false, expired: true };
  }
  if (days === 0) {
    return { days, label: '今天截止', urgent: true, expired: false };
  }
  return { days, label: `剩 ${days} 天`, urgent: days <= URGENT_DAYS, expired: false };
}
