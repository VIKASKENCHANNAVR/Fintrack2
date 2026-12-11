import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './button';

export type SemanticTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function StatusIndicator({
  label,
  tone = 'neutral',
  className,
}: {
  label: string;
  tone?: SemanticTone;
  className?: string;
}) {
  const styles: Record<SemanticTone, string> = {
    success: 'text-[#173B35] dark:text-[#6BCB9B]',
    warning: 'text-[#B57221] dark:text-[#E5B05C]',
    danger: 'text-[#A64F3C] dark:text-[#E08772]',
    info: 'text-[#25345A] dark:text-[#90A8E8]',
    neutral: 'text-[#6B675E] dark:text-[#B3ACA0]',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'danger'
      ? AlertTriangle
      : tone === 'warning'
      ? Clock
      : CheckCircle2;

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap', styles[tone], className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function DataPagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col gap-3 border-t border-[#B69A68]/25 px-4 py-3 text-xs text-[#6B675E] dark:border-[#354C46] dark:text-[#B3ACA0] sm:flex-row sm:items-center sm:justify-between">
      <div className="tabular-nums">
        Showing <span className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">{start}</span> to{' '}
        <span className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">{end}</span> of{' '}
        <span className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">{totalItems}</span> entries
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </Button>
        <span className="px-2 tabular-nums font-medium text-[#292B28] dark:text-[#EAE4D7]">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#B69A68]/45 px-6 py-14 text-center dark:border-[#354C46]">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F6F0E5] text-[#173B35] dark:bg-[#1B3530] dark:text-[#D49B4B]">
        <Inbox className="h-5 w-5" />
      </div>
      <h4 className="font-display text-base font-semibold text-[#173B35] dark:text-[#F6F0E5]">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-[#6B675E] dark:text-[#B3ACA0]">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="divide-y divide-[#B69A68]/20 dark:divide-[#354C46]">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-4 px-4 py-3.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((__, cIdx) => (
            <div
              key={cIdx}
              className="h-4 animate-pulse rounded bg-[#E6DBC4]/70 dark:bg-[#1E3B35]"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
