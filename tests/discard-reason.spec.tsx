import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { discardReasonLabel } from '@/lib/status';
import type { DiscardReason as DiscardReasonCode } from '@/lib/types';
import { DiscardReason } from '@/pages/workbench/intel/items/DiscardReason';
import { itemsByStatus, renderPage, tableText } from './helpers';

const LEGAL_REASONS: DiscardReasonCode[] = [
  'no_original_link',
  'host_mismatch',
  'not_article',
  'paywalled',
  'source_rotated',
];

const BASE = '/workbench/intel/items?status=discarded';

describe('AC4 已丢弃栏显示中文丢弃原因', () => {
  it('枚举映射为中文，未知枚举兜底为「其他原因」', () => {
    expect(discardReasonLabel('no_original_link')).toBe('无原文链接');
    expect(discardReasonLabel('host_mismatch')).toBe('主机不符');
    expect(discardReasonLabel('not_article')).toBe('非文章页');
    expect(discardReasonLabel('source_rotated')).toBe('来源页已改版（待人工判定）');
    expect(discardReasonLabel('something_new')).toBe('其他原因');
    expect(discardReasonLabel(null)).toBe('其他原因');
  });

  it('已丢弃栏每条都渲染中文原因，且不出现英文枚举原串', () => {
    renderPage(BASE);
    const discarded = itemsByStatus('discarded');
    expect(discarded).toHaveLength(6);
    for (const item of discarded) {
      const cell = document.querySelector(`[data-testid="status-${item.id}"]`) as HTMLElement;
      expect(cell).toBeTruthy();
      const reasonNode = cell.querySelector('[data-testid="discard-reason"]') as HTMLElement;
      expect(reasonNode.textContent).toBe(discardReasonLabel(item.discardReason));
      expect(reasonNode.textContent).toMatch(/[\u4e00-\u9fa5]/);
    }
  });

  it('mock 数据里 6 条已丢弃记录的原因都在合法枚举内', () => {
    const reasons = itemsByStatus('discarded').map((item) => item.discardReason);
    expect(reasons).toHaveLength(6);
    for (const reason of reasons) {
      expect(LEGAL_REASONS).toContain(reason as DiscardReasonCode);
    }
  });

  it('未知丢弃原因兜底为「其他原因」，单元格不出现英文原码', () => {
    // Constructed, not taken from the fixture: the fixture only carries legal enum values.
    const sample = itemsByStatus('discarded')[0];
    const bogus = {
      ...sample,
      discardReason: 'layout_changed' as unknown as DiscardReasonCode,
    };
    expect(LEGAL_REASONS).not.toContain(bogus.discardReason);

    expect(discardReasonLabel(bogus.discardReason)).toBe('其他原因');

    const { container } = render(<DiscardReason reason={bogus.discardReason} />);
    const cell = container.querySelector('[data-testid="discard-reason"]') as HTMLElement;
    expect(cell).toBeTruthy();
    expect(cell.textContent).toBe('其他原因');
    expect(cell.textContent?.includes('layout_changed')).toBe(false);
  });

  it('整张已丢弃列表正文里没有形如英文枚举的下划线长串', () => {
    renderPage(BASE);
    const text = tableText();
    expect(text.length).toBeGreaterThan(0);
    expect(/[a-z_]{6,}/.test(text)).toBe(false);
  });
});
