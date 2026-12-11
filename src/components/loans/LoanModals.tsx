import React, { useEffect, useMemo, useState } from 'react';
import { CurrencyCode, Loan, LoanStatus, Repayment, RepaymentFrequency, Vendor } from '../../types';
import { calculateLoanProgress, formatCurrency, formatDate } from '../../utils/formatters';
import { Button } from '../ui/button';
import { StatusIndicator } from '../ui/data-helpers';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input, Label, NativeSelect, Textarea } from '../ui/input';

const FREQUENCIES: RepaymentFrequency[] = ['Daily', 'Weekly', 'Bi-Weekly', 'Monthly'];
const STATUSES: LoanStatus[] = ['Active', 'Completed', 'Overdue'];

export interface LoanFormPayload {
  vendorId: string;
  vendorName: string;
  principalAmount: number;
  interestAmount: number;
  repaymentFrequency: RepaymentFrequency;
  loanDate: string;
  repaymentStartDate: string;
  dueDate: string;
  status: LoanStatus;
  purpose: string;
  notes: string;
}

interface LoanFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLoan: Loan | null;
  vendors: Vendor[];
  defaultFrequency: RepaymentFrequency;
  onSave: (data: LoanFormPayload) => Promise<{ ok: boolean; error?: string }>;
}

function addDaysIso(baseIso: string, days: number): string {
  const dt = new Date(`${baseIso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return baseIso;
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const LoanFormModal: React.FC<LoanFormModalProps> = ({
  open,
  onOpenChange,
  editingLoan,
  vendors,
  defaultFrequency,
  onSave,
}) => {
  const selectableVendors = useMemo(() => {
    if (editingLoan) {
      return vendors.filter((v) => v.status === 'Active' || v.id === editingLoan.vendorId);
    }
    const active = vendors.filter((v) => v.status === 'Active');
    return active.length > 0 ? active : vendors;
  }, [vendors, editingLoan]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [vendorId, setVendorId] = useState(selectableVendors[0]?.id ?? '');
  const [principalAmount, setPrincipalAmount] = useState('50000');
  const [interestAmount, setInterestAmount] = useState('5000');
  const [repaymentFrequency, setRepaymentFrequency] = useState<RepaymentFrequency>(defaultFrequency);
  const [loanDate, setLoanDate] = useState(todayIso);
  const [repaymentStartDate, setRepaymentStartDate] = useState(() => addDaysIso(todayIso, 7));
  const [dueDate, setDueDate] = useState(() => addDaysIso(todayIso, 90));
  const [status, setStatus] = useState<LoanStatus>('Active');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIsSubmitting(false);
    if (editingLoan) {
      setVendorId(editingLoan.vendorId);
      setPrincipalAmount(String(editingLoan.principalAmount));
      setInterestAmount(String(editingLoan.interestAmount));
      setRepaymentFrequency(editingLoan.repaymentFrequency);
      setLoanDate(editingLoan.loanDate);
      setRepaymentStartDate(editingLoan.repaymentStartDate);
      setDueDate(editingLoan.dueDate);
      setStatus(editingLoan.status);
      setPurpose(editingLoan.purpose ?? '');
      setNotes(editingLoan.notes ?? '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setVendorId(selectableVendors[0]?.id ?? '');
      setPrincipalAmount('50000');
      setInterestAmount('5000');
      setRepaymentFrequency(defaultFrequency);
      setLoanDate(today);
      setRepaymentStartDate(addDaysIso(today, 7));
      setDueDate(addDaysIso(today, 90));
      setStatus('Active');
      setPurpose('');
      setNotes('');
    }
    setError('');
  }, [editingLoan, open, selectableVendors, defaultFrequency]);

  const numericPrincipal = Number.isFinite(parseFloat(principalAmount))
    ? Math.max(0, parseFloat(principalAmount))
    : 0;
  const numericInterest = Number.isFinite(parseFloat(interestAmount))
    ? Math.max(0, parseFloat(interestAmount))
    : 0;
  const computedTotalPayable = Number((numericPrincipal + numericInterest).toFixed(2));
  const projectedBalance = editingLoan
    ? Math.max(0, Number((computedTotalPayable - editingLoan.paidAmount).toFixed(2)))
    : computedTotalPayable;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const principal = parseFloat(principalAmount);
    const interest = parseFloat(interestAmount);

    if (!vendorId) {
      setError('Please register and select a vendor first.');
      return;
    }
    if (!Number.isFinite(principal) || principal <= 0) {
      setError('Principal amount must be greater than zero.');
      return;
    }
    if (!Number.isFinite(interest) || interest < 0) {
      setError('Fixed interest amount cannot be negative.');
      return;
    }
    if (!loanDate || !repaymentStartDate || !dueDate) {
      setError('Please specify loan date, repayment start date, and final due date.');
      return;
    }
    if (dueDate < loanDate) {
      setError('Final due date cannot be earlier than the loan disbursement date.');
      return;
    }
    const totalPayable = Number((principal + interest).toFixed(2));
    if (editingLoan && totalPayable + 0.001 < editingLoan.paidAmount) {
      setError(
        `Total payable (${formatCurrency(
          totalPayable,
          'INR'
        )}) cannot be lower than repayments already collected (${formatCurrency(
          editingLoan.paidAmount,
          'INR'
        )}).`
      );
      return;
    }

    const vendor = vendors.find((v) => v.id === vendorId);
    setError('');
    setIsSubmitting(true);
    const res = await onSave({
      vendorId,
      vendorName: vendor?.businessName ?? 'Unknown Vendor',
      principalAmount: Number(principal.toFixed(2)),
      interestAmount: Number(interest.toFixed(2)),
      repaymentFrequency,
      loanDate,
      repaymentStartDate,
      dueDate,
      status: projectedBalance === 0 ? 'Completed' : status,
      purpose: purpose.trim(),
      notes: notes.trim(),
    });
    setIsSubmitting(false);
    if (res.ok) {
      onOpenChange(false);
    } else {
      setError(res.error ?? 'Failed to save loan record.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editingLoan
              ? `Edit Loan ${editingLoan.loanCode ?? editingLoan.id}`
              : 'Issue New Fixed-Interest Loan'}
          </DialogTitle>
          <DialogDescription>
            Total Payable is automatically calculated as Principal Amount plus Fixed Interest in
            INR. Balances and statuses refresh from PostgreSQL.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="loan-vendor">Vendor</Label>
              {selectableVendors.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#B69A68]/50 px-3 py-2 text-xs text-[#A64F3C] dark:border-[#354C46] dark:text-[#E08772]">
                  No registered vendors found. Add a vendor before creating a loan.
                </p>
              ) : (
                <NativeSelect
                  id="loan-vendor"
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                >
                  {selectableVendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.businessName} ({v.fullName})
                      {v.status === 'Inactive' ? ' — Inactive' : ''}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-principal">Principal Amount (₹ INR)</Label>
              <Input
                id="loan-principal"
                type="number"
                step="0.01"
                value={principalAmount}
                onChange={(e) => {
                  setPrincipalAmount(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-interest">Fixed Interest Amount (₹ INR)</Label>
              <Input
                id="loan-interest"
                type="number"
                step="0.01"
                value={interestAmount}
                onChange={(e) => {
                  setInterestAmount(e.target.value);
                  setError('');
                }}
              />
            </div>

            {/* Live Total Payable Summary */}
            <div className="rounded-xl border border-[#B69A68]/35 bg-[#FBF8F1] p-3.5 dark:border-[#354C46] dark:bg-[#17302B] sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#5C615A] dark:text-[#A39E93]">
                  Total Payable (Principal + Fixed Interest)
                </span>
                <span className="font-mono-num text-base font-bold text-[#173B35] dark:text-[#D49B4B]">
                  {formatCurrency(computedTotalPayable, 'INR')}
                </span>
              </div>
              {editingLoan && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#B69A68]/25 pt-1.5 text-xs">
                  <span className="text-[#5C615A] dark:text-[#A39E93]">
                    Paid to Date: {formatCurrency(editingLoan.paidAmount, 'INR')}
                  </span>
                  <span className="font-mono-num font-semibold text-[#A64F3C] dark:text-[#E08772]">
                    Updated Balance: {formatCurrency(projectedBalance, 'INR')}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-freq">Repayment Frequency</Label>
              <NativeSelect
                id="loan-freq"
                value={repaymentFrequency}
                onChange={(e) => setRepaymentFrequency(e.target.value as RepaymentFrequency)}
              >
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-status">Loan Status</Label>
              <NativeSelect
                id="loan-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as LoanStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-date">Loan Date</Label>
              <Input
                id="loan-date"
                type="date"
                value={loanDate}
                onChange={(e) => setLoanDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="loan-start-date">Repayment Start Date</Label>
              <Input
                id="loan-start-date"
                type="date"
                value={repaymentStartDate}
                onChange={(e) => setRepaymentStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="loan-due">Final Due Date</Label>
              <Input
                id="loan-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="loan-purpose">Loan Purpose</Label>
              <Input
                id="loan-purpose"
                placeholder="e.g. Bulk wholesale stock or shop equipment"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="loan-notes">Notes</Label>
              <Textarea
                id="loan-notes"
                placeholder="Optional terms or installment schedule remarks"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          {error && <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{error}</p>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || selectableVendors.length === 0}
            >
              {isSubmitting
                ? 'Saving...'
                : editingLoan
                ? 'Save Loan Updates'
                : 'Create Loan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface LoanDetailsModalProps {
  loan: Loan | null;
  onClose: () => void;
  repayments: Repayment[];
  currency: CurrencyCode;
  onRecordPayment: (loanId: string) => void;
}

export const LoanDetailsModal: React.FC<LoanDetailsModalProps> = ({
  loan,
  onClose,
  repayments,
  currency,
  onRecordPayment,
}) => {
  if (!loan) return null;

  const progress = calculateLoanProgress(loan);
  const loanRepayments = repayments.filter((r) => r.loanId === loan.id);

  return (
    <Dialog open={Boolean(loan)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Loan {loan.loanCode ?? loan.id} · {loan.vendorName}
          </DialogTitle>
          <DialogDescription>
            Disbursed {formatDate(loan.loanDate)} · Starts {formatDate(loan.repaymentStartDate)} ·
            Due {formatDate(loan.dueDate)} ({loan.repaymentFrequency})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-[#B69A68]/35 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#17302B]">
            <div>
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Account Status</p>
              <div className="mt-1">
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
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Repayment Progress</p>
              <p className="mt-1 font-mono-num text-lg font-bold text-[#173B35] dark:text-[#D49B4B]">
                {progress}%
              </p>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE8D9] dark:bg-[#1A3530]">
            <div
              className={`h-full transition-all ${
                loan.status === 'Overdue'
                  ? 'bg-[#A64F3C]'
                  : loan.status === 'Completed'
                  ? 'bg-[#173B35] dark:bg-[#3BA786]'
                  : 'bg-[#D18A36]'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Principal</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#292B28] dark:text-[#EAE4D7]">
                {formatCurrency(loan.principalAmount, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Fixed Interest</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#D18A36] dark:text-[#D49B4B]">
                {formatCurrency(loan.interestAmount, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Total Payable</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#292B28] dark:text-[#EAE4D7]">
                {formatCurrency(loan.repaymentAmount, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Paid to Date</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#173B35] dark:text-[#66C7A3]">
                {formatCurrency(loan.paidAmount, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Outstanding</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#A64F3C] dark:text-[#E08772]">
                {formatCurrency(loan.outstandingBalance, currency)}
              </p>
            </div>
          </div>

          {(loan.purpose || loan.notes) && (
            <div className="space-y-1 rounded-xl border border-[#B69A68]/25 bg-[#FBF8F1] p-3 text-xs text-[#5C615A] dark:border-[#354C46] dark:bg-[#17302B] dark:text-[#A39E93]">
              {loan.purpose && (
                <p>
                  <span className="font-semibold text-[#173B35] dark:text-[#EAE4D7]">Purpose:</span>{' '}
                  {loan.purpose}
                </p>
              )}
              {loan.notes && (
                <p>
                  <span className="font-semibold text-[#173B35] dark:text-[#EAE4D7]">Notes:</span>{' '}
                  {loan.notes}
                </p>
              )}
            </div>
          )}

          <div>
            <h4 className="mb-2 text-sm font-semibold text-[#173B35] dark:text-[#EAE4D7]">
              Installment History ({loanRepayments.length})
            </h4>
            {loanRepayments.length === 0 ? (
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                No repayments logged for this loan yet.
              </p>
            ) : (
              <div className="max-h-48 divide-y divide-[#B69A68]/20 overflow-y-auto rounded-xl border border-[#B69A68]/30 bg-[#FCF9F2] dark:divide-[#2A423C] dark:border-[#354C46] dark:bg-[#10221E]">
                {loanRepayments.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-mono-num font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                        {r.receiptNumber}
                        {r.referenceNumber ? ` · ${r.referenceNumber}` : ''}
                      </p>
                      <p className="text-[#5C615A] dark:text-[#A39E93]">
                        {formatDate(r.paymentDate)} · {r.paymentMethod}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold text-[#173B35] dark:text-[#66C7A3]">
                      +{formatCurrency(r.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {loan.outstandingBalance > 0 && (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onRecordPayment(loan.id);
              }}
            >
              Record Repayment
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
