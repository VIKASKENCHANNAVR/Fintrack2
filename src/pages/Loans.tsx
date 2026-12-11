import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Edit2, Eye, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { LoanDetailsModal, LoanFormModal } from '../components/loans/LoanModals';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import {
  DataPagination,
  EmptyState,
  StatusIndicator,
  TableSkeleton,
} from '../components/ui/data-helpers';
import { Input } from '../components/ui/input';
import { useAppStore } from '../hooks/useAppStore';
import { Loan, LoanStatus } from '../types';
import { calculateLoanProgress, formatCurrency, formatDate } from '../utils/formatters';

export const Loans: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    loans,
    vendors,
    repayments,
    settings,
    t,
    loading,
    error,
    refreshData,
    addLoan,
    updateLoan,
    deleteLoan,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LoanStatus>('All');
  const [sortField, setSortField] = useState<
    'id' | 'principalAmount' | 'outstandingBalance' | 'loanDate'
  >('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [formOpen, setFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [viewingLoan, setViewingLoan] = useState<Loan | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<Loan | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingLoan(null);
      setFormOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans
      .filter((l) => {
        const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
        const matchesQuery =
          !q ||
          l.id.toLowerCase().includes(q) ||
          (l.loanCode ?? '').toLowerCase().includes(q) ||
          l.vendorName.toLowerCase().includes(q) ||
          l.repaymentFrequency.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => {
        const valA = sortField === 'id' ? (a.loanCode ?? a.id) : a[sortField];
        const valB = sortField === 'id' ? (b.loanCode ?? b.id) : b[sortField];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortAsc ? valA - valB : valB - valA;
        }
        const cmp = String(valA).localeCompare(String(valB));
        return sortAsc ? cmp : -cmp;
      });
  }, [loans, search, statusFilter, sortField, sortAsc]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#B69A68]/30 pb-5 dark:border-[#354C46] sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D18A36]">
            {t.terms.activeLoans.subtitle} · Fixed Interest
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173B35] text-balance dark:text-[#EAE4D7] sm:text-3xl">
            {t.nav.loans}
          </h2>
          <p className="mt-1 text-sm text-[#5C615A] dark:text-[#A39E93]">
            Issue fixed-interest microloans, track repayment progress, and monitor overdue accounts.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditingLoan(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add New Loan
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
          <Input
            placeholder="Search by loan ID or vendor..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#B69A68]/30 bg-[#EFE8D9] p-1 dark:border-[#354C46] dark:bg-[#18312C]">
          {(['All', 'Active', 'Completed', 'Overdue'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-white text-[#173B35] shadow-xs dark:bg-[#10221E] dark:text-[#D49B4B]'
                  : 'text-[#5C615A] hover:text-[#173B35] dark:text-[#A39E93] dark:hover:text-[#EAE4D7]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading && loans.length === 0 ? (
          <div className="p-2">
            <TableSkeleton rows={5} columns={9} />
          </div>
        ) : error && loans.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load loans"
              description={error}
              actionLabel="Retry Sync"
              onAction={() => void refreshData()}
            />
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={loans.length === 0 ? 'No loans issued yet' : 'No loans match this filter'}
              description={
                loans.length === 0
                  ? 'Issue your first fixed-interest vendor microloan to start tracking repayments.'
                  : 'Try switching status tabs or issue a new microloan.'
              }
              actionLabel="Add New Loan"
              onAction={() => {
                setEditingLoan(null);
                setFormOpen(true);
              }}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort('id')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Loan ID
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('principalAmount')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Principal
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">Interest</th>
                    <th className="px-4 py-3.5 text-right">Total Payable</th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('outstandingBalance')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Outstanding
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Progress</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {paginated.map((loan) => {
                    const pct = calculateLoanProgress(loan);
                    const displayCode = loan.loanCode ?? loan.id;
                    return (
                      <tr
                        key={loan.id}
                        className="transition-colors hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]"
                      >
                        <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                          <div>{displayCode}</div>
                          <div className="text-[11px] font-normal text-[#8C887E]">
                            {formatDate(loan.loanDate)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                            {loan.vendorName}
                          </div>
                          <div className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                            {loan.repaymentFrequency} · Due {formatDate(loan.dueDate)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num text-[#292B28] dark:text-[#EAE4D7]">
                          {formatCurrency(loan.principalAmount, settings.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num text-xs text-[#D18A36] dark:text-[#D49B4B]">
                          {formatCurrency(loan.interestAmount, settings.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num text-[#5C615A] dark:text-[#A39E93]">
                          {formatCurrency(loan.repaymentAmount, settings.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                          {formatCurrency(loan.outstandingBalance, settings.currency)}
                        </td>
                        <td className="min-w-[125px] px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFE8D9] dark:bg-[#1A3530]">
                              <div
                                className={`h-full ${
                                  loan.status === 'Overdue'
                                    ? 'bg-[#A64F3C]'
                                    : loan.status === 'Completed'
                                    ? 'bg-[#173B35] dark:bg-[#3BA786]'
                                    : 'bg-[#D18A36]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-10 text-right font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
                              {Math.round(pct)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusIndicator
                            label={loan.status}
                            tone={
                              loan.status === 'Completed'
                                ? 'success'
                                : loan.status === 'Overdue'
                                ? 'danger'
                                : 'info'
                            }
                          />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            {loan.outstandingBalance > 0 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Record repayment for ${displayCode}`}
                                title="Collect repayment"
                                onClick={() => navigate(`/repayments?loanId=${loan.id}`)}
                              >
                                <Receipt className="h-4 w-4 text-[#173B35] dark:text-[#66C7A3]" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`View ${displayCode}`}
                              title="View loan details"
                              onClick={() => setViewingLoan(loan)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${displayCode}`}
                              title="Edit loan"
                              onClick={() => {
                                setEditingLoan(loan);
                                setFormOpen(true);
                              }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${displayCode}`}
                              title="Delete loan"
                              onClick={() => setDeletingLoan(loan)}
                              className="text-[#A64F3C] hover:bg-[#A64F3C]/10 hover:text-[#8E4030] dark:text-[#E08772] dark:hover:bg-[#A64F3C]/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      <LoanFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingLoan={editingLoan}
        vendors={vendors}
        defaultFrequency={settings.defaultRepaymentFrequency}
        onSave={async (data) => {
          if (editingLoan) {
            return updateLoan(editingLoan.id, data);
          }
          return addLoan(data);
        }}
      />

      <LoanDetailsModal
        loan={viewingLoan}
        onClose={() => setViewingLoan(null)}
        repayments={repayments}
        currency={settings.currency}
        onRecordPayment={(loanId) => navigate(`/repayments?loanId=${loanId}`)}
      />

      <AlertDialog
        open={Boolean(deletingLoan)}
        onOpenChange={(open) => !open && setDeletingLoan(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Loan Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete loan{' '}
              <span className="font-mono-num font-semibold">
                {deletingLoan?.loanCode ?? deletingLoan?.id}
              </span>{' '}
              for {deletingLoan?.vendorName}? Linked repayment entries for this loan will also be
              removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deletingLoan) {
                  await deleteLoan(deletingLoan.id);
                  setDeletingLoan(null);
                }
              }}
            >
              Delete Loan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
