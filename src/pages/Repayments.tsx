import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Eye, Plus, Printer, Search } from 'lucide-react';
import { ReceiptModal, RecordRepaymentModal } from '../components/repayments/RepaymentModals';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataPagination, EmptyState, TableSkeleton } from '../components/ui/data-helpers';
import { Input, NativeSelect } from '../components/ui/input';
import { useAppStore } from '../hooks/useAppStore';
import { PaymentMethod, Repayment } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

export const Repayments: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    repayments,
    vendors,
    loans,
    settings,
    metrics,
    t,
    loading,
    error,
    refreshData,
    recordRepayment,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [recordOpen, setRecordOpen] = useState(false);
  const [preselectedLoanId, setPreselectedLoanId] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<Repayment | null>(null);

  useEffect(() => {
    const loanParam = searchParams.get('loanId');
    const newParam = searchParams.get('new');
    if (loanParam) {
      setPreselectedLoanId(loanParam);
      setRecordOpen(true);
      setSearchParams({});
    } else if (newParam === '1') {
      setPreselectedLoanId(null);
      setRecordOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const todaysCollections = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return repayments
      .filter((r) => r.paymentDate === todayIso)
      .reduce((a, b) => a + b.amount, 0);
  }, [repayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repayments
      .filter((r) => {
        const matchesDate = !dateFilter || r.paymentDate === dateFilter;
        const matchesMethod = methodFilter === 'All' || r.paymentMethod === methodFilter;
        const matchesQuery =
          !q ||
          r.vendorName.toLowerCase().includes(q) ||
          r.loanId.toLowerCase().includes(q) ||
          (r.loanCode ?? '').toLowerCase().includes(q) ||
          r.receiptNumber.toLowerCase().includes(q) ||
          (r.referenceNumber ?? '').toLowerCase().includes(q) ||
          r.paymentMethod.toLowerCase().includes(q);
        return matchesDate && matchesMethod && matchesQuery;
      })
      .sort((a, b) => {
        const cmp = a.paymentDate.localeCompare(b.paymentDate);
        return sortAsc ? cmp : -cmp;
      });
  }, [repayments, search, dateFilter, methodFilter, sortAsc]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#B69A68]/30 pb-5 dark:border-[#354C46] sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D18A36]">
            {t.terms.collections.subtitle} · Official Receipts
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173B35] text-balance dark:text-[#EAE4D7] sm:text-3xl">
            {t.nav.repayments}
          </h2>
          <p className="mt-1 text-sm text-[#5C615A] dark:text-[#A39E93]">
            Collect Cash, UPI, and Bank Transfer installments, prevent overpayments, and print
            official receipts.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setPreselectedLoanId(null);
            setRecordOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Record Repayment
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C615A] dark:text-[#A39E93]">
            Total Repayments
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#173B35] dark:text-[#66C7A3]">
            {formatCurrency(metrics.totalRepayments, settings.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C615A] dark:text-[#A39E93]">
            Today&apos;s Collections
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#D18A36] dark:text-[#D49B4B]">
            {formatCurrency(todaysCollections, settings.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C615A] dark:text-[#A39E93]">
            Outstanding Receivables
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#A64F3C] dark:text-[#E08772]">
            {formatCurrency(metrics.outstandingBalance, settings.currency)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-[#5C615A] dark:text-[#A39E93]">
            Recorded Receipts
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#292B28] dark:text-[#EAE4D7]">
            {repayments.length}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
          <Input
            placeholder="Search by receipt, vendor, loan ID, or reference..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as 'All' | PaymentMethod);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="All">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </NativeSelect>
          <Input
            type="date"
            aria-label="Filter repayments by date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-44"
          />
          {dateFilter && (
            <Button variant="ghost" size="sm" onClick={() => setDateFilter('')}>
              Clear Date
            </Button>
          )}
        </div>
      </div>

      {/* History Table */}
      <Card className="overflow-hidden">
        {loading && repayments.length === 0 ? (
          <div className="p-2">
            <TableSkeleton rows={5} columns={8} />
          </div>
        ) : error && repayments.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load repayments"
              description={error}
              actionLabel="Retry Sync"
              onAction={() => void refreshData()}
            />
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={
                repayments.length === 0
                  ? 'No repayments recorded yet'
                  : 'No repayments match this search'
              }
              description={
                repayments.length === 0
                  ? 'Record your first Cash, UPI, or Bank Transfer repayment via Supabase RPC.'
                  : 'Clear your filters or record a new vendor installment.'
              }
              actionLabel="Record Repayment"
              onAction={() => setRecordOpen(true)}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Receipt</th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5">Loan ID</th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc(!sortAsc)}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Payment Date
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Reference &amp; Notes</th>
                    <th className="px-4 py-3.5 text-right">Amount (₹)</th>
                    <th className="px-4 py-3.5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {paginated.map((rep) => (
                    <tr
                      key={rep.id}
                      className="transition-colors hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]"
                    >
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {rep.receiptNumber}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {rep.vendorName}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
                        {rep.loanCode ?? rep.loanId}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
                        {formatDate(rep.paymentDate)}
                      </td>
                      <td className="px-4 py-3.5 text-[#292B28] dark:text-[#EAE4D7]">
                        {rep.paymentMethod}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3.5 text-xs text-[#5C615A] dark:text-[#A39E93]">
                        {rep.referenceNumber ? (
                          <span className="font-mono-num font-medium text-[#173B35] dark:text-[#D49B4B]">
                            {rep.referenceNumber} ·{' '}
                          </span>
                        ) : null}
                        {rep.notes}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#173B35] dark:text-[#66C7A3]">
                        {formatCurrency(rep.amount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedReceipt(rep)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Print receipt ${rep.receiptNumber}`}
                            onClick={() => setSelectedReceipt(rep)}
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataPagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <RecordRepaymentModal
        open={recordOpen}
        onOpenChange={setRecordOpen}
        vendors={vendors}
        loans={loans}
        currency={settings.currency}
        preselectedLoanId={preselectedLoanId}
        onSubmitRepayment={recordRepayment}
      />

      <ReceiptModal
        repayment={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        currency={settings.currency}
        organizationName={settings.organizationName}
        receiptFooter={settings.receiptFooter}
        loans={loans}
        vendors={vendors}
      />
    </div>
  );
};
