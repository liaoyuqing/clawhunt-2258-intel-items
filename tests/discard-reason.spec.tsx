import { describe, expect, it } from 'vitest';
import { discardReasonLabel } from '@/lib/status';
import { itemsByStatus, renderPage, rowText, tableText } from './helpers';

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

  it('未知丢弃原因显示「其他原因」而不是英文原码', () => {
    renderPage(BASE);
    const unknown = itemsByStatus('discarded').find((item) => item.discardReason === 'layout_changed')!;
    expect(unknown).toBeTruthy();
    expect(discardReasonLabel('layout_changed')).toBe('其他原因');
    const text = rowText(unknown.id);
    expect(text).toContain('其他原因');
    expect(text.includes('layout_changed')).toBe(false);
  });

  it('整张已丢弃列表正文里没有形如英文枚举的下划线长串', () => {
    renderPage(BASE);
    const text = tableText();
    expect(text.length).toBeGreaterThan(0);
    expect(/[a-z_]{6,}/.test(text)).toBe(false);
  });
});
