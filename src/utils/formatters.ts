import { CurrencyCode, Loan } from '../types';

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const INR_COMPACT_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(amount: number, _currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return INR_FORMATTER.format(safe);
}

export function formatCompactCurrency(amount: number, _currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 10000000) {
    return `₹${(safe / 10000000).toFixed(1).replace(/\.0$/, '')} Cr`;
  }
  if (Math.abs(safe) >= 100000) {
    return `₹${(safe / 100000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  return INR_COMPACT_FORMATTER.format(safe);
}

export function formatDate(dateString: string): string {
  if (!dateString) return '—';
  const parsed = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function calculateLoanProgress(loan: Pick<Loan, 'repaymentAmount' | 'paidAmount'>): number {
  if (loan.repaymentAmount <= 0) return 0;
  const pct = (loan.paidAmount / loan.repaymentAmount) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}

export function generateId(prefix: string, existingIds: string[]): string {
  const nums = existingIds
    .map((id) => {
      const match = id.match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length > 0 ? Math.max(...nums) : 100) + 1;
  return `${prefix}-${next}`;
}

export function exportToCsv(
  filename: string,
  rows: Record<string, string | number | boolean | null | undefined>[]
): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => escapeCell(row[header])).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
