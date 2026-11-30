import { beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { screen, waitFor } from '@testing-library/react';
import { resetIntelStore } from '@/api/intelApi';
import {
  MOCK_ITEMS,
  bodyRows,
  clickPage,
  clickTab,
  currentSearch,
  filterItemsByUrl,
  keywordInput,
  pickOption,
  renderPage,
  searchParams,
  selectValue,
} from './helpers';

const BASE = '/workbench/intel/items?status=pending_check';

beforeEach(() => {
  resetIntelStore();
});

describe('AC3 筛选条件写入 URL 并在刷新后保持', () => {
  it('4 个筛选控件写入 URL，参数名与值精确', async () => {
    const user = userEvent.setup();
    renderPage(BASE);

    await pickOption(user, 'filter-source', '行业协会');
    await pickOption(user, 'filter-policy-type', '产业扶持');
    await pickOption(user, 'filter-industry', '智能制造');
    const highSwitch = screen.getByTestId('filter-high').querySelector('.t-switch') as HTMLElement;
    await user.click(highSwitch);

    const params = searchParams();
    expect(params.get('source')).toBe('行业协会');
    expect(params.get('policyType')).toBe('产业扶持');
    expect(params.get('industry')).toBe('智能制造');
    expect(params.get('high')).toBe('1');
    expect(params.get('status')).toBe('pending_check');
    expect(currentSearch()).toBe(
      '?status=pending_check&source=' +
        encodeURIComponent('行业协会') +
        '&policyType=' +
        encodeURIComponent('产业扶持') +
        '&industry=' +
        encodeURIComponent('智能制造') +
        '&high=1',
    );
  });

  it('刷新（重新挂载同一 URL）后筛选控件与结果一致', async () => {
    const user = userEvent.setup();
    const first = renderPage(BASE);
    await pickOption(user, 'filter-source', '行业协会');
    await pickOption(user, 'filter-policy-type', '产业扶持');
    const url = currentSearch();
    const params = new URLSearchParams(url);
    const expected = filterItemsByUrl(MOCK_ITEMS, params);

    first.unmount();
    renderPage('/workbench/intel/items' + url);

    expect(keywordInput().value).toBe('');
    expect(selectValue('filter-source')).toBe('行业协会');
    expect(selectValue('filter-policy-type')).toBe('产业扶持');
    expect(searchParams().get('source')).toBe('行业协会');
    expect(searchParams().get('policyType')).toBe('产业扶持');
    expect(bodyRows()).toHaveLength(Math.min(expected.length, 20));
    expect(screen.getByTestId('result-meta').textContent).toContain(`命中 ${expected.length} 条`);
  });

  it('关键词检索标题与摘要，并写入 q 参数', async () => {
    const user = userEvent.setup();
    renderPage(BASE);
    await user.type(keywordInput(), '智能制造');
    await waitFor(() => expect(searchParams().get('q')).toBe('智能制造'));

    const expected = filterItemsByUrl(MOCK_ITEMS, searchParams());
    expect(bodyRows()).toHaveLength(Math.min(expected.length, 20));
    for (const row of bodyRows()) {
      expect((row.textContent ?? '').includes('智能制造')).toBe(true);
    }
  });

  it('切换分栏时 URL 的 status 同步变化，页码回到 1', async () => {
    const user = userEvent.setup();
    renderPage('/workbench/intel/items?status=published&page=2');
    expect(bodyRows()).toHaveLength(6);
    await clickTab(user, 'approved');
    expect(searchParams().get('status')).toBe('approved');
    expect(searchParams().get('page')).toBeNull();
  });

  it('清空筛选后 URL 只剩状态参数', async () => {
    const user = userEvent.setup();
    renderPage(
      '/workbench/intel/items?status=pending_check&source=' +
        encodeURIComponent('行业协会') +
        '&q=' +
        encodeURIComponent('产业') +
        '&high=1',
    );
    expect(searchParams().get('source')).toBe('行业协会');
    const clear = screen.getByTestId('filter-clear');
    await user.click(clear);
    expect(currentSearch()).toBe('?status=pending_check');
  });

  it('非法 URL 参数被安全忽略并规范化地址栏', async () => {
    renderPage('/workbench/intel/items?status=not-a-status&page=-3&from=bad-date&high=maybe');
    await waitFor(() => expect(searchParams().get('status')).toBe('pending_check'));
    expect(searchParams().get('page')).toBeNull();
    expect(searchParams().get('from')).toBeNull();
    expect(searchParams().get('high')).toBeNull();
    expect(bodyRows().length).toBeGreaterThan(0);
    expect(keywordInput().value).toBe('');
  });

  it('分页 20 条：已发布 26 条分两页，第二页 6 条', async () => {
    const user = userEvent.setup();
    renderPage('/workbench/intel/items?status=published');
    expect(bodyRows()).toHaveLength(20);
    await clickPage(user, 2);
    expect(searchParams().get('page')).toBe('2');
    expect(bodyRows()).toHaveLength(6);
  });
});
