import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Edit2, Eye, Plus, Power, RefreshCw, Search, Trash2 } from 'lucide-react';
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
import { Input, NativeSelect } from '../components/ui/input';
import { VendorFormModal, VendorProfileModal } from '../components/vendors/VendorModals';
import { useAppStore } from '../hooks/useAppStore';
import { Vendor, VendorStatus } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

export const Vendors: React.FC = () => {
  const {
    vendors,
    loans,
    repayments,
    settings,
    t,
    loading,
    error,
    refreshData,
    addVendor,
    updateVendor,
    toggleVendorStatus,
    deleteVendor,
  } = useAppStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | VendorStatus>('All');
  const [sortField, setSortField] = useState<'id' | 'businessName' | 'registrationDate'>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [viewingVendor, setViewingVendor] = useState<Vendor | null>(null);
  const [deletingVendor, setDeletingVendor] = useState<Vendor | null>(null);
  const [busyVendorId, setBusyVendorId] = useState<string | null>(null);

  const businessTypes = useMemo(() => {
    const types = Array.from(new Set(vendors.map((v) => v.businessType)));
    return ['All', ...types];
  }, [vendors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors
      .filter((v) => {
        const matchesType = typeFilter === 'All' || v.businessType === typeFilter;
        const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
        const matchesQuery =
          !q ||
          v.id.toLowerCase().includes(q) ||
          (v.vendorCode ?? '').toLowerCase().includes(q) ||
          v.fullName.toLowerCase().includes(q) ||
          v.businessName.toLowerCase().includes(q) ||
          v.phone.toLowerCase().includes(q) ||
          v.email.toLowerCase().includes(q);
        return matchesType && matchesStatus && matchesQuery;
      })
      .sort((a, b) => {
        const valA = sortField === 'id' ? (a.vendorCode ?? a.id) : a[sortField];
        const valB = sortField === 'id' ? (b.vendorCode ?? b.id) : b[sortField];
        const cmp = valA.localeCompare(valB);
        return sortAsc ? cmp : -cmp;
      });
  }, [vendors, search, typeFilter, statusFilter, sortField, sortAsc]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleSort = (field: 'id' | 'businessName' | 'registrationDate') => {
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
            {t.terms.totalVendors.subtitle}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173B35] text-balance dark:text-[#EAE4D7] sm:text-3xl">
            {t.nav.vendors}
          </h2>
          <p className="mt-1 text-sm text-[#5C615A] dark:text-[#A39E93]">
            Manage small shop owners, produce sellers, beverage kiosks, and registered market
            traders.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditingVendor(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Vendor
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
          <Input
            placeholder="Search by vendor name, business, phone, or ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#B69A68]/30 bg-[#EFE8D9] p-1 dark:border-[#354C46] dark:bg-[#18312C]">
            {(['All', 'Active', 'Inactive'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-white text-[#173B35] shadow-xs dark:bg-[#10221E] dark:text-[#D49B4B]'
                    : 'text-[#5C615A] hover:text-[#173B35] dark:text-[#A39E93] dark:hover:text-[#EAE4D7]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <NativeSelect
            aria-label="Filter by business category"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="w-52"
          >
            {businessTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'All' ? 'All Business Categories' : type}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading && vendors.length === 0 ? (
          <div className="p-2">
            <TableSkeleton rows={5} columns={8} />
          </div>
        ) : error && vendors.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load vendors"
              description={error}
              actionLabel="Retry Sync"
              onAction={() => void refreshData()}
            />
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={vendors.length === 0 ? 'No vendors registered yet' : 'No matching vendors found'}
              description={
                vendors.length === 0
                  ? 'Register your first small shop owner or market trader in Supabase to begin issuing microloans.'
                  : 'Adjust your search query or register a new merchant to get started.'
              }
              actionLabel="Add Vendor"
              onAction={() => {
                setEditingVendor(null);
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
                        Vendor ID
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort('businessName')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Vendor &amp; Business
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5 text-right">Outstanding</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort('registrationDate')}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-[#173B35] dark:hover:text-white"
                      >
                        Registered
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {paginated.map((v) => {
                    const vendorOutstanding = loans
                      .filter((l) => l.vendorId === v.id)
                      .reduce((sum, l) => sum + l.outstandingBalance, 0);
                    const isBusy = busyVendorId === v.id;
                    return (
                      <tr
                        key={v.id}
                        className="transition-colors hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]"
                      >
                        <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                          {v.vendorCode ?? v.id}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {v.avatarUrl ? (
                              <img
                                src={v.avatarUrl}
                                alt={v.fullName}
                                className="h-9 w-9 shrink-0 rounded-lg border border-[#B69A68]/40 object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B69A68]/40 bg-[#173B35] font-display text-xs font-bold text-[#F6F0E5]">
                                {v.fullName
                                  .split(' ')
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join('')}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                                {v.businessName}
                              </p>
                              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                                {v.fullName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#292B28] dark:text-[#EAE4D7]">
                          {v.businessType}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono-num text-xs text-[#292B28] dark:text-[#EAE4D7]">
                            {v.phone}
                          </p>
                          <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">{v.email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num text-xs font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                          {formatCurrency(vendorOutstanding, settings.currency)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusIndicator
                            label={v.status}
                            tone={v.status === 'Active' ? 'success' : 'neutral'}
                          />
                        </td>
                        <td className="px-4 py-3.5 font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
                          {formatDate(v.registrationDate)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`View ${v.businessName}`}
                              title="View profile & loan history"
                              onClick={() => setViewingVendor(v)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${v.businessName}`}
                              title="Edit vendor"
                              onClick={() => {
                                setEditingVendor(v);
                                setFormOpen(true);
                              }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              aria-label={`${
                                v.status === 'Active' ? 'Deactivate' : 'Reactivate'
                              } ${v.businessName}`}
                              title={
                                v.status === 'Active' ? 'Deactivate vendor' : 'Reactivate vendor'
                              }
                              onClick={async () => {
                                setBusyVendorId(v.id);
                                await toggleVendorStatus(v.id);
                                setBusyVendorId(null);
                              }}
                            >
                              {isBusy ? (
                                <RefreshCw className="h-4 w-4 animate-spin text-[#8C887E]" />
                              ) : (
                                <Power
                                  className={`h-4 w-4 ${
                                    v.status === 'Active'
                                      ? 'text-[#173B35] dark:text-[#66C7A3]'
                                      : 'text-[#8C887E]'
                                  }`}
                                />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              aria-label={`Delete ${v.businessName}`}
                              title="Delete vendor"
                              onClick={() => setDeletingVendor(v)}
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

      {/* Modals */}
      <VendorFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingVendor={editingVendor}
        onSave={async (data) => {
          if (editingVendor) {
            return updateVendor(editingVendor.id, data);
          }
          return addVendor(data);
        }}
      />

      <VendorProfileModal
        vendor={viewingVendor}
        onClose={() => setViewingVendor(null)}
        loans={loans}
        repayments={repayments}
        currency={settings.currency}
      />

      <AlertDialog
        open={Boolean(deletingVendor)}
        onOpenChange={(open) => !open && setDeletingVendor(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vendor Profile</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{' '}
              <span className="font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                {deletingVendor?.businessName}
              </span>
              ? Existing historical loans will remain in the portfolio. You can also deactivate the
              vendor instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deletingVendor) {
                  const id = deletingVendor.id;
                  setBusyVendorId(id);
                  await deleteVendor(id);
                  setBusyVendorId(null);
                  setDeletingVendor(null);
                }
              }}
            >
              Delete Vendor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
