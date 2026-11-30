import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessagePlugin, Pagination } from 'tdesign-react';
import { ClaimConflictError, listItems, claimItem, rerunExtraction } from '@/api/intelApi';
import { STATUS_LABEL } from '@/lib/status';
import type { IntelItem } from '@/lib/types';
import { FilterBar } from './FilterBar';
import { ItemTable } from './ItemTable';
import { StatusTabs } from './StatusTabs';
import {
  applyFilters,
  buildSearchParams,
  countsByStatus,
  DEFAULT_QUERY,
  paginate,
  PAGE_SIZE,
  parseQuery,
  totalPages,
  type ItemsQuery,
} from './urlState';

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

export default function IntelItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseQuery(searchParams), [searchParams]);
  const [items, setItems] = useState<IntelItem[]>(() => listItems());
  const [pendingIds, setPendingIds] = useState<string[]>([]);

  const counts = useMemo(() => countsByStatus(items), [items]);
  const filtered = useMemo(() => applyFilters(items, query), [items, query]);
  const pages = totalPages(filtered.length, PAGE_SIZE);
  const rows = paginate(filtered, query.page, PAGE_SIZE);

  const options = useMemo(
    () => ({
      sources: unique(items.map((item) => item.source)),
      policyTypes: unique(items.map((item) => item.policyType)),
      industries: unique(items.map((item) => item.industry)),
      regionLevels: unique(items.map((item) => item.regionLevel)),
    }),
    [items],
  );

  /**
   * Keep the address bar canonical: the status is always present and unknown or
   * malformed parameters are dropped, so a copied link always reopens the same
   * view. The effect is idempotent (canonicalising a canonical URL is a no-op).
   */
  useEffect(() => {
    const canonical = buildSearchParams(parseQuery(searchParams)).toString();
    if (canonical !== searchParams.toString()) {
      setSearchParams(new URLSearchParams(canonical), { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function updateQuery(patch: Partial<ItemsQuery>) {
    const next: ItemsQuery = { ...query, ...patch };
    if (!('page' in patch)) next.page = 1;
    setSearchParams(buildSearchParams(next));
  }

  function clearFilters() {
    setSearchParams(
      buildSearchParams({
        ...DEFAULT_QUERY,
        status: query.status,
      }),
    );
  }

  function patchItem(updated: IntelItem) {
    setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function handleClaim(item: IntelItem) {
    setPendingIds((prev) => [...prev, item.id]);
    try {
      const updated = await claimItem(item.id);
      patchItem(updated);
      MessagePlugin.success('已领取，可进入核对');
    } catch (error) {
      if (error instanceof ClaimConflictError) {
        MessagePlugin.error('已被他人领取');
        setItems((prev) =>
          prev.map((row) =>
            row.id === error.itemId ? { ...row, claimedBy: error.claimer } : row,
          ),
        );
      } else {
        MessagePlugin.error(error instanceof Error ? error.message : String(error));
      }
    } finally {
      setPendingIds((prev) => prev.filter((id) => id !== item.id));
    }
  }

  async function handleRerun(item: IntelItem) {
    setPendingIds((prev) => [...prev, item.id]);
    try {
      const updated = await rerunExtraction(item.id);
      patchItem(updated);
      MessagePlugin.success('已重新排队加工');
    } catch (error) {
      MessagePlugin.error(error instanceof Error ? error.message : String(error));
    } finally {
      setPendingIds((prev) => prev.filter((id) => id !== item.id));
    }
  }

  return (
    <div className="intel-page" data-testid="intel-items-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">情报条目</h1>
          <p className="page-subtitle">
            按状态分栏核对政策情报，筛选条件写入地址栏，刷新后保持。
          </p>
        </div>
        <div className="page-summary" data-testid="page-summary">
          共 {items.length} 条 · 当前栏 {STATUS_LABEL[query.status]} {counts[query.status]} 条
        </div>
      </header>

      <StatusTabs value={query.status} counts={counts} onChange={(status) => updateQuery({ status })} />

      <FilterBar
        query={query}
        sources={options.sources}
        policyTypes={options.policyTypes}
        industries={options.industries}
        regionLevels={options.regionLevels}
        onChange={updateQuery}
        onClear={clearFilters}
      />

      <div className="table-card">
        <div className="table-meta" data-testid="result-meta">
          命中 {filtered.length} 条 · 第 {Math.min(query.page, pages)} / {pages} 页
        </div>
        <ItemTable rows={rows} pendingIds={pendingIds} onClaim={handleClaim} onRerun={handleRerun} />
        <div className="pagination-bar" data-testid="pagination">
          <Pagination
            current={Math.min(query.page, pages)}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            showJumper
            totalContent={`共 ${filtered.length} 条`}
            onChange={(pageInfo) => updateQuery({ page: pageInfo.current })}
          />
        </div>
      </div>
    </div>
  );
}
