import { describe, expect, it } from 'vitest';
import { daysBetween, countdown, DEMO_TODAY } from '@/lib/clock';
import { formatMembers, sortItems } from '@/lib/format';
import { buildSearchParams, countsByStatus, DEFAULT_QUERY, parseQuery } from '@/pages/workbench/intel/items/urlState';
import { STATUS_ORDER } from '@/lib/status';
import { MOCK_ITEMS } from './helpers';

/** 纯逻辑单元测试（不渲染 DOM）：URL 解析/序列化、倒计时、计数与排序。 */
describe('URL 查询参数解析与序列化（纯逻辑）', () => {
  it('parseQuery 丢弃非法 status 与非正整数页码', () => {
    const q = parseQuery(new URLSearchParams('status=nope&page=0&high=1&q=abc'));
    expect(q.status).toBe(DEFAULT_QUERY.status);
    expect(q.page).toBe(1);
    expect(q.highOnly).toBe(true);
    expect(q.q).toBe('abc');
  });

  it('parseQuery 清空不合规日期串，保留合规日期', () => {
    const bad = parseQuery(new URLSearchParams('from=2026/01/01&to=2026-02-30'));
    expect(bad.from).toBe('');
    expect(bad.to).toBe('2026-02-30'); // 形状合规即保留，业务合理性由日期控件保证
    const good = parseQuery(new URLSearchParams('from=2026-01-01&to=2026-01-31'));
    expect(good.from).toBe('2026-01-01');
    expect(good.to).toBe('2026-01-31');
  });

  it('buildSearchParams 省略空值与第 1 页，仅看高相关写成 high=1', () => {
    const params = buildSearchParams({ ...DEFAULT_QUERY, highOnly: true, page: 1 });
    expect(params.toString()).toBe('status=pending_check&high=1');
    const p2 = buildSearchParams({ ...DEFAULT_QUERY, page: 3, q: '会员' });
    expect(p2.get('page')).toBe('3');
    expect(p2.get('q')).toBe('会员');
    expect(p2.get('source')).toBeNull();
  });

  it('parseQuery 与 buildSearchParams 往返一致', () => {
    const base = { ...DEFAULT_QUERY, status: 'published' as const, industry: '制造业', highOnly: true, page: 2 };
    expect(parseQuery(buildSearchParams(base))).toEqual(base);
  });
});

describe('倒计时与日期差（纯逻辑）', () => {
  it('daysBetween 按自然日计算，忽略时分秒', () => {
    expect(daysBetween('2026-12-03', '2026-12-01')).toBe(2);
    expect(daysBetween('2026-12-01T23:59:59', '2026-12-01T00:00:00')).toBe(0);
    expect(Number.isNaN(daysBetween('not-a-date', DEMO_TODAY))).toBe(true);
  });

  it('countdown 在 7 天内标橙、过期标记生效', () => {
    expect(countdown('2026-12-08', '2026-12-01').urgent).toBe(true);
    expect(countdown('2026-12-09', '2026-12-01').urgent).toBe(false);
    expect(countdown('2026-11-30', '2026-12-01').expired).toBe(true);
  });
});

describe('计数与排序（纯逻辑）', () => {
  it('countsByStatus 的总数等于 mock 条目数，且覆盖 7 个状态', () => {
    const counts = countsByStatus(MOCK_ITEMS);
    const total = STATUS_ORDER.reduce((sum, s) => sum + counts[s], 0);
    expect(total).toBe(MOCK_ITEMS.length);
    expect(Object.keys(counts)).toHaveLength(7);
  });

  it('sortItems 高相关优先、同优先级按发布日期倒序、再按 id 稳定', () => {
    const items = [
      { ...MOCK_ITEMS[0], id: 'a', highRelevance: false, pubDate: '2026-11-30' },
      { ...MOCK_ITEMS[0], id: 'b', highRelevance: true, pubDate: '2026-11-01' },
      { ...MOCK_ITEMS[0], id: 'c', highRelevance: false, pubDate: '2026-11-29' },
    ];
    // 高相关 b 最先；其余按发布日期从新到旧：a(11-30) 先于 c(11-29)
    expect(sortItems(items).map((i) => i.id)).toEqual(['b', 'a', 'c']);
  });

  it('formatMembers 千分位分组，非法值兜底为 0', () => {
    expect(formatMembers(1240)).toBe('1,240');
    expect(formatMembers(0)).toBe('0');
    expect(formatMembers(Number.NaN)).toBe('0');
  });
});
