import { describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { screen, waitFor } from '@testing-library/react';
import { STATUS_LABEL, STATUS_ORDER } from '@/lib/status';
import { PAGE_SIZE } from '@/pages/workbench/intel/items/urlState';
import { MOCK_COUNTS, MOCK_ITEMS, badge, bodyRows, clickTab, currentSearch, renderPage } from './helpers';

describe('AC1 七个状态分栏与数量', () => {
  it('渲染 7 个分栏，中文标签顺序固定', () => {
    renderPage();
    expect(STATUS_ORDER).toHaveLength(7);
    expect(screen.getAllByText('待核对').length).toBeGreaterThan(0);
    for (const status of STATUS_ORDER) {
      expect(screen.getByTestId(`tab-badge-${status}`)).toBeInTheDocument();
      const label = screen.getByTestId(`tab-${status}`).textContent ?? '';
      expect(label).toContain(STATUS_LABEL[status]);
    }
  });

  it('每栏 badge 数量等于 mock 中该状态的条目数', () => {
    renderPage();
    for (const status of STATUS_ORDER) {
      expect({ status, badge: badge(status) }).toEqual({ status, badge: MOCK_COUNTS[status] });
    }
  });

  it('7 栏 badge 合计等于 mock 总数 57', () => {
    renderPage();
    const total = STATUS_ORDER.reduce((sum, status) => sum + badge(status), 0);
    expect(total).toBe(MOCK_ITEMS.length);
    expect(MOCK_ITEMS).toHaveLength(57);
  });

  it('逐栏切换后列表行数等于该栏数量（单页上限 20）', async () => {
    const user = userEvent.setup();
    renderPage();
    for (const status of STATUS_ORDER) {
      await clickTab(user, status);
      expect(currentSearch()).toContain(`status=${status}`);
      expect(bodyRows()).toHaveLength(Math.min(MOCK_COUNTS[status], PAGE_SIZE));
      expect(badge(status)).toBe(MOCK_COUNTS[status]);
    }
  });

  it('默认进入待核对栏，当前栏数量写在页头摘要里', async () => {
    renderPage();
    await waitFor(() => expect(currentSearch()).toContain('status=pending_check'));
    const summary = screen.getByTestId('page-summary').textContent ?? '';
    expect(summary).toContain(`待核对 ${MOCK_COUNTS.pending_check} 条`);
    expect(bodyRows()).toHaveLength(MOCK_COUNTS.pending_check);
  });
});
