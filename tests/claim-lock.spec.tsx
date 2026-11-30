import { beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { screen, waitFor } from '@testing-library/react';
import { CURRENT_USER, apiCallLog, resetIntelStore, simulateConcurrentClaim } from '@/api/intelApi';
import { itemsByStatus, renderPage } from './helpers';

const BASE = '/workbench/intel/items?status=pending_check';
const pending = itemsByStatus('pending_check');
const takenByOther = pending.find((item) => item.claimedBy && item.claimedBy.id !== CURRENT_USER.id)!;
const takenByMe = pending.find((item) => item.claimedBy?.id === CURRENT_USER.id)!;
const freeItem = pending.find((item) => item.claimedBy === null)!;

beforeEach(() => {
  resetIntelStore();
});

describe('AC2 领取锁：被他人领取置灰并显示领取人', () => {
  it('已被他人领取的条目按钮置灰，并显示领取人姓名', () => {
    renderPage(BASE);
    const button = screen.getByTestId(`claim-button-${takenByOther.id}`);
    expect(button).toBeDisabled();
    expect(button.textContent).toContain('领取核对');
    const owner = screen.getByTestId(`claim-owner-${takenByOther.id}`);
    expect(owner.textContent).toContain(takenByOther.claimedBy!.name);
    expect(owner.textContent).toContain('已被');
    expect(screen.getByTestId(`claimer-${takenByOther.id}`).textContent).toBe(takenByOther.claimedBy!.name);
  });

  it('未被领取的条目按钮可用，点击后变成「你正在核对」', async () => {
    const user = userEvent.setup();
    renderPage(BASE);
    const button = screen.getByTestId(`claim-button-${freeItem.id}`);
    expect(button).not.toBeDisabled();
    await user.click(button);
    await waitFor(() => {
      expect(screen.getByTestId(`claim-owner-${freeItem.id}`).textContent).toContain('你正在核对');
    });
    expect(apiCallLog.filter((entry) => entry === `claim:${freeItem.id}`)).toHaveLength(1);
    expect(screen.getByTestId(`claimer-${freeItem.id}`).textContent).toBe(CURRENT_USER.name);
  });

  it('本人领取的条目显示「你正在核对」且按钮不是置灰的领取按钮', () => {
    renderPage(BASE);
    const owner = screen.getByTestId(`claim-owner-${takenByMe.id}`);
    expect(owner.textContent).toContain('你正在核对');
    const button = screen.getByTestId(`claim-button-${takenByMe.id}`);
    expect(button).not.toBeDisabled();
    expect(button.textContent).toContain('进入核对');
    expect(screen.getByTestId(`claimer-${takenByMe.id}`).textContent).toBe(CURRENT_USER.name);
  });

  it('非待核对状态的条目不出现领取按钮（反向对照）', () => {
    renderPage('/workbench/intel/items?status=discarded');
    for (const item of itemsByStatus('discarded')) {
      expect(screen.queryByTestId(`claim-button-${item.id}`)).toBeNull();
      expect(screen.getByTestId(`no-action-${item.id}`)).toBeInTheDocument();
    }
    renderPage('/workbench/intel/items?status=expired');
    for (const item of itemsByStatus('expired')) {
      expect(screen.queryByTestId(`claim-button-${item.id}`)).toBeNull();
    }
  });

  it('并发领取冲突（409）时提示已被他人领取并刷新领取人', async () => {
    const user = userEvent.setup();
    renderPage(BASE);
    simulateConcurrentClaim(freeItem.id, { id: 'u-9999', name: '分析员·临时' });
    await user.click(screen.getByTestId(`claim-button-${freeItem.id}`));
    await waitFor(() => {
      expect(screen.getByTestId(`claim-owner-${freeItem.id}`).textContent).toContain('分析员·临时');
    });
    expect(screen.getByTestId(`claim-button-${freeItem.id}`)).toBeDisabled();
    expect(screen.getByText('已被他人领取')).toBeInTheDocument();
  });
});
