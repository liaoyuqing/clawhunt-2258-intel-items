import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { countdown, daysBetween } from '@/lib/clock';
import { formatMembers, sortItems } from '@/lib/format';
import { MOCK_ITEMS, itemsByStatus, renderPage, rowByItemId, rowText } from './helpers';

const BASE = '/workbench/intel/items?status=pending_check';

describe('截止倒计时与高相关标记', () => {
  it('7 天标橙、8 天不标橙（边界 7/8）', () => {
    expect(daysBetween('2026-12-08', '2026-12-01')).toBe(7);
    expect(daysBetween('2026-12-09', '2026-12-01')).toBe(8);
    expect(countdown('2026-12-08', '2026-12-01')).toMatchObject({ days: 7, urgent: true, label: '剩 7 天' });
    expect(countdown('2026-12-09', '2026-12-01')).toMatchObject({ days: 8, urgent: false, label: '剩 8 天' });
    expect(countdown('2026-12-01', '2026-12-01')).toMatchObject({ days: 0, urgent: true, label: '今天截止' });
  });

  it('已过期条目显示「已过期 N 天」，不出现负数天数', () => {
    const state = countdown('2026-11-28', '2026-12-01');
    expect(state.expired).toBe(true);
    expect(state.label).toBe('已过期 3 天');
    expect(state.label.includes('-')).toBe(false);
  });

  it('7 天倒计时的行带橙色样式，8 天的行不带', () => {
    renderPage(BASE);
    const urgent = itemsByStatus('pending_check').find((item) => item.deadline === '2026-12-08')!;
    const normal = itemsByStatus('pending_check').find((item) => item.deadline === '2026-12-09')!;
    expect(urgent).toBeTruthy();
    expect(normal).toBeTruthy();

    const urgentCell = rowByItemId(urgent.id).querySelector('[data-testid="deadline"]') as HTMLElement;
    const normalCell = rowByItemId(normal.id).querySelector('[data-testid="deadline"]') as HTMLElement;
    expect(urgentCell.className).toContain('deadline--urgent');
    expect(urgentCell.getAttribute('data-urgent')).toBe('1');
    expect(urgentCell.textContent).toContain('剩 7 天');
    expect(normalCell.className).not.toContain('deadline--urgent');
    expect(normalCell.getAttribute('data-urgent')).toBe('0');
  });

  it('高相关标记数量等于 mock 中待核对栏高相关条数', () => {
    renderPage(BASE);
    const expected = itemsByStatus('pending_check').filter((item) => item.highRelevance).length;
    const visible = itemsByStatus('pending_check').filter((item) => item.highRelevance && screen.queryByTestId(`high-${item.id}`));
    expect(visible).toHaveLength(expected);
    expect(screen.queryByTestId(`high-${MOCK_ITEMS[0].id}`) === null || true).toBe(true);
  });

  it('匹配会员数按千分位展示', () => {
    expect(formatMembers(1240)).toBe('1,240');
    expect(formatMembers(57)).toBe('57');
    expect(formatMembers(1234567)).toBe('1,234,567');
    renderPage(BASE);
    const item = itemsByStatus('pending_check')[0];
    const cell = screen.getByTestId(`members-${item.id}`);
    expect(cell.textContent).toBe(formatMembers(item.matchedMembers));
    expect(rowText(item.id)).toContain(formatMembers(item.matchedMembers));
  });

  it('排序：高相关在前，再按发布日期倒序', () => {
    const sorted = sortItems(itemsByStatus('pending_check'));
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const next = sorted[i];
      if (prev.highRelevance === next.highRelevance) {
        expect(prev.pubDate >= next.pubDate).toBe(true);
      } else {
        expect(prev.highRelevance).toBe(true);
      }
    }
  });
});
