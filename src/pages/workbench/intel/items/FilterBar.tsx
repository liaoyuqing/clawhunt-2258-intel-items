import { Button, DateRangePicker, Input, Select, Switch } from 'tdesign-react';
import type { ItemsQuery } from './urlState';

export interface FilterBarProps {
  query: ItemsQuery;
  sources: string[];
  policyTypes: string[];
  industries: string[];
  regionLevels: string[];
  onChange: (patch: Partial<ItemsQuery>) => void;
  onClear: () => void;
}

function toOptions(values: string[]) {
  return values.map((value) => ({ label: value, value }));
}

/** Every control writes straight into the URL query through onChange. */
export function FilterBar({ query, sources, policyTypes, industries, regionLevels, onChange, onClear }: FilterBarProps) {
  const dirty =
    query.source !== '' ||
    query.policyType !== '' ||
    query.industry !== '' ||
    query.regionLevel !== '' ||
    query.from !== '' ||
    query.to !== '' ||
    query.highOnly ||
    query.q !== '';

  return (
    <div className="filter-bar" data-testid="filter-bar">
      <div className="filter-field" data-testid="filter-source">
        <label className="filter-label">来源</label>
        <Select
          value={query.source}
          options={toOptions(sources)}
          placeholder="全部来源"
          clearable
          onChange={(value) => onChange({ source: typeof value === 'string' ? value : '' })}
        />
      </div>

      <div className="filter-field" data-testid="filter-policy-type">
        <label className="filter-label">政策类型</label>
        <Select
          value={query.policyType}
          options={toOptions(policyTypes)}
          placeholder="全部类型"
          clearable
          onChange={(value) => onChange({ policyType: typeof value === 'string' ? value : '' })}
        />
      </div>

      <div className="filter-field" data-testid="filter-industry">
        <label className="filter-label">行业</label>
        <Select
          value={query.industry}
          options={toOptions(industries)}
          placeholder="全部行业"
          clearable
          onChange={(value) => onChange({ industry: typeof value === 'string' ? value : '' })}
        />
      </div>

      <div className="filter-field" data-testid="filter-region">
        <label className="filter-label">地区层级</label>
        <Select
          value={query.regionLevel}
          options={toOptions(regionLevels)}
          placeholder="全部层级"
          clearable
          onChange={(value) => onChange({ regionLevel: typeof value === 'string' ? value : '' })}
        />
      </div>

      <div className="filter-field" data-testid="filter-pubdate">
        <label className="filter-label">发布日期</label>
        <DateRangePicker
          value={query.from && query.to ? [query.from, query.to] : []}
          placeholder={['开始日期', '结束日期']}
          clearable
          onChange={(value) => {
            const [start, end] = (value ?? []) as string[];
            onChange({ from: start ?? '', to: end ?? '' });
          }}
        />
      </div>

      <div className="filter-field filter-field--switch" data-testid="filter-high">
        <label className="filter-label">仅看高相关</label>
        <Switch
          value={query.highOnly}
          onChange={(value) => onChange({ highOnly: Boolean(value) })}
        />
      </div>

      <div className="filter-field filter-field--search" data-testid="filter-keyword">
        <label className="filter-label">关键词</label>
        <Input
          value={query.q}
          placeholder="检索标题与摘要"
          clearable
          onChange={(value) => onChange({ q: typeof value === 'string' ? value : '' })}
        />
      </div>

      <div className="filter-actions">
        <Button theme="default" variant="outline" disabled={!dirty} onClick={onClear} data-testid="filter-clear">
          清空筛选
        </Button>
      </div>
    </div>
  );
}
