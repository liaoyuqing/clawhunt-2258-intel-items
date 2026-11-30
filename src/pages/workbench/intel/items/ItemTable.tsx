import { Button, Table, Tag } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import { formatMembers } from '@/lib/format';
import { STATUS_LABEL } from '@/lib/status';
import type { IntelItem } from '@/lib/types';
import { ClaimButton } from './ClaimButton';
import { DeadlineCell } from './DeadlineCell';
import { DiscardReason } from './DiscardReason';

export interface ItemTableProps {
  rows: IntelItem[];
  pendingIds: string[];
  onClaim: (item: IntelItem) => void;
  onRerun: (item: IntelItem) => void;
}

export function ItemTable({ rows, pendingIds, onClaim, onRerun }: ItemTableProps) {
  const columns: PrimaryTableCol<IntelItem>[] = [
    {
      colKey: 'title',
      title: '标题',
      width: 300,
      cell: ({ row }) => (
        <div className="title-cell">
          <span className="title-text" data-testid={`title-${row.id}`}>
            {row.title}
          </span>
          <span className="title-summary">{row.summary}</span>
        </div>
      ),
    },
    { colKey: 'publisher', title: '发布机构', width: 130 },
    { colKey: 'pubDate', title: '发布日期', width: 105 },
    { colKey: 'policyType', title: '政策类型', width: 95 },
    {
      colKey: 'deadline',
      title: '截止日期',
      width: 120,
      cell: ({ row }) => <DeadlineCell deadline={row.deadline} />,
    },
    {
      colKey: 'matchedMembers',
      title: '匹配会员数',
      width: 100,
      cell: ({ row }) => (
        <span data-testid={`members-${row.id}`}>{formatMembers(row.matchedMembers)}</span>
      ),
    },
    {
      colKey: 'highRelevance',
      title: '高相关',
      width: 80,
      cell: ({ row }) =>
        row.highRelevance ? (
          <Tag theme="warning" variant="light" data-testid={`high-${row.id}`}>
            高相关
          </Tag>
        ) : (
          <span className="muted">—</span>
        ),
    },
    {
      colKey: 'claimedBy',
      title: '当前核对人',
      width: 105,
      cell: ({ row }) => (
        <span data-testid={`claimer-${row.id}`} className={row.claimedBy ? 'claimer' : 'muted'}>
          {row.claimedBy ? row.claimedBy.name : '—'}
        </span>
      ),
    },
    {
      colKey: 'status',
      title: '状态',
      width: 120,
      cell: ({ row }) => (
        <div className="status-cell" data-testid={`status-${row.id}`}>
          <Tag theme={statusTheme(row)} variant="light">
            {STATUS_LABEL[row.status]}
          </Tag>
          {row.status === 'discarded' ? <DiscardReason reason={row.discardReason} /> : null}
        </div>
      ),
    },
    {
      colKey: 'actions',
      title: '操作',
      width: 195,
      cell: ({ row }) => {
        if (row.status === 'failed') {
          return (
            <div className="failed-cell" data-testid={`failed-${row.id}`}>
              <span className="failed-step" data-testid={`failed-step-${row.id}`}>
                失败步骤：{row.failedStep ?? '未知'}
              </span>
              <Button
                theme="warning"
                variant="outline"
                size="small"
                loading={pendingIds.includes(row.id)}
                data-testid={`rerun-${row.id}`}
                onClick={() => onRerun(row)}
              >
                重跑
              </Button>
            </div>
          );
        }
        if (row.status === 'pending_check') {
          return (
            <ClaimButton
              item={row}
              pending={pendingIds.includes(row.id)}
              onClaim={onClaim}
            />
          );
        }
        return <span className="muted" data-testid={`no-action-${row.id}`}>—</span>;
      },
    },
  ];

  return (
    <div className="items-table" data-testid="items-table">
      <Table
        rowKey="id"
        data={rows}
        columns={columns}
        size="small"
        hover
        empty="当前筛选条件下没有条目"
        tableLayout="fixed"
      />
    </div>
  );
}

function statusTheme(item: IntelItem): 'default' | 'primary' | 'success' | 'warning' | 'danger' {
  switch (item.status) {
    case 'pending_check':
      return 'primary';
    case 'pending_approve':
      return 'warning';
    case 'approved':
      return 'success';
    case 'published':
      return 'success';
    case 'expired':
      return 'default';
    case 'failed':
      return 'danger';
    case 'discarded':
      return 'danger';
    default:
      return 'default';
  }
}