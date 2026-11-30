import { beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { screen, waitFor } from '@testing-library/react';
import { apiCallLog, resetIntelStore } from '@/api/intelApi';
import { badge, bodyRows, itemsByStatus, renderPage } from './helpers';

const BASE = '/workbench/intel/items?status=failed';

beforeEach(() => {
  resetIntelStore();
});

describe('加工失败栏与重跑', () => {
  it('失败栏每条显示失败步骤与「重跑」按钮', () => {
    renderPage(BASE);
    const failed = itemsByStatus('failed');
    expect(failed).toHaveLength(4);
    for (const item of failed) {
      expect(screen.getByTestId(`failed-step-${item.id}`).textContent).toContain(item.failedStep!);
      expect(screen.getByTestId(`rerun-${item.id}`)).toBeInTheDocument();
    }
  });

  it('点击重跑只调用一次，成功后该条离开失败栏，跨栏数量同步', async () => {
    const user = userEvent.setup();
    renderPage(BASE);
    const target = itemsByStatus('failed')[0];
    const failedBefore = badge('failed');
    const pendingBefore = badge('pending_check');

    await user.click(screen.getByTestId(`rerun-${target.id}`));
    await waitFor(() => {
      expect(badge('failed')).toBe(failedBefore - 1);
    });
    expect(badge('pending_check')).toBe(pendingBefore + 1);
    expect(screen.queryByTestId(`failed-step-${target.id}`)).toBeNull();
    expect(apiCallLog.filter((entry) => entry === `rerun:${target.id}`)).toHaveLength(1);
    expect(bodyRows()).toHaveLength(failedBefore - 1);
  });

  it('重跑按钮加载中不可重复提交', async () => {
    const user = userEvent.setup();
    renderPage(BASE);
    const target = itemsByStatus('failed')[1];
    const button = screen.getByTestId(`rerun-${target.id}`);
    await user.click(button);
    await user.click(button);
    await waitFor(() => {
      expect(badge('failed')).toBe(3);
    });
    expect(apiCallLog.filter((entry) => entry === `rerun:${target.id}`)).toHaveLength(1);
  });
});
