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
  itemsByStatus,
  keywordInput,
  pickOption,
  renderPage,
  resultMeta,
  searchParams,
  selectValue,
} from './helpers';

const BASE = '/workbench/intel/items?status=pending_check';

beforeEach(() => {
  resetIntelStore();
});

/**
 * Pick a keyword that occurs in one pending_check summary but in no title at all.
 * Derived from the fixture instead of hard-coded so the case stays honest if mock data changes.
 */
function findSummaryOnlyNeedle(): { item: (typeof MOCK_ITEMS)[number]; needle: string } {
  const titles = MOCK_ITEMS.map((item) => item.title.toLowerCase());
  for (const item of itemsByStatus('pending_check')) {
    const segments = item.summary
      .split(/[，。；：、（）()【】「」\s/]+/)
      .map((segment) => segment.trim())
      .filter((segment) => segment.length >= 4);
    for (const segment of segments) {
      const needle = segment.toLowerCase();
      if (!titles.some((title) => title.includes(needle))) return { item, needle: segment };
    }
  }
  throw new Error('mock data has no summary-only keyword candidate');
}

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

  it('关键词只出现在摘要中时同样命中，且没有任何标题含该词', async () => {
    const user = userEvent.setup();
    const { item, needle } = findSummaryOnlyNeedle();
    renderPage(BASE);

    await user.type(keywordInput(), needle);
    await waitFor(() => expect(searchParams().get('q')).toBe(needle));

    const meta = resultMeta().textContent ?? '';
    const matched = Number(/命中 (\d+) 条/.exec(meta)?.[1] ?? '0');
    expect(matched).toBeGreaterThan(0);

    const rows = bodyRows();
    const titles = rows.map((row) =>
      (row.querySelector('[data-testid^="title-"]')?.textContent ?? '').trim(),
    );
    // 命中的这一条确实在结果里
    expect(titles).toContain(item.title);
    // 关键断言：没有任何一行的标题包含关键词，命中只能来自摘要
    for (const title of titles) {
      expect(title.toLowerCase().includes(needle.toLowerCase())).toBe(false);
    }
    // 反向对照：该条摘要本身包含关键词
    expect(item.summary.toLowerCase()).toContain(needle.toLowerCase());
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
