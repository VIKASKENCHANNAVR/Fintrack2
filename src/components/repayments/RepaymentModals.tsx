import React, { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { CurrencyCode, Loan, PaymentMethod, Repayment, Vendor } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { FinTrackMark } from '../shared/FinTrackMark';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input, Label, NativeSelect, Textarea } from '../ui/input';

const METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer'];

interface RecordRepaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendors: Vendor[];
  loans: Loan[];
  currency: CurrencyCode;
  preselectedLoanId?: string | null;
  onSubmitRepayment: (data: Omit<Repayment, 'id' | 'receiptNumber'>) => Promise<{
    ok: boolean;
    error?: string;
    repayment?: Repayment;
  }>;
}

export const RecordRepaymentModal: React.FC<RecordRepaymentModalProps> = ({
  open,
  onOpenChange,
  vendors,
  loans,
  currency,
  preselectedLoanId,
  onSubmitRepayment,
}) => {
  const openLoans = useMemo(() => loans.filter((l) => l.outstandingBalance > 0), [loans]);

  const [vendorId, setVendorId] = useState('');
  const [loanId, setLoanId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setIsSubmitting(false);
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setReferenceNumber('');
    setNotes('');

    if (preselectedLoanId) {
      const target = openLoans.find((l) => l.id === preselectedLoanId);
      if (target) {
        setVendorId(target.vendorId);
        setLoanId(target.id);
        setAmount(String(Math.min(5000, target.outstandingBalance)));
        return;
      }
    }
    const firstLoan = openLoans[0];
    if (firstLoan) {
      setVendorId(firstLoan.vendorId);
      setLoanId(firstLoan.id);
      setAmount(String(Math.min(5000, firstLoan.outstandingBalance)));
    } else if (vendors[0]) {
      setVendorId(vendors[0].id);
      setLoanId('');
      setAmount('');
    }
  }, [open, preselectedLoanId, openLoans, vendors]);

  const vendorOpenLoans = useMemo(
    () => openLoans.filter((l) => l.vendorId === vendorId),
    [openLoans, vendorId]
  );

  const selectedLoan = useMemo(
    () => openLoans.find((l) => l.id === loanId) ?? null,
    [openLoans, loanId]
  );

  const parsedAmount = parseFloat(amount);
  const projectedRemaining =
    selectedLoan && Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.max(0, Number((selectedLoan.outstandingBalance - parsedAmount).toFixed(2)))
      : selectedLoan?.outstandingBalance ?? 0;

  const handleVendorChange = (nextVendorId: string) => {
    setVendorId(nextVendorId);
    const firstForVendor = openLoans.find((l) => l.vendorId === nextVendorId);
    setLoanId(firstForVendor?.id ?? '');
    setAmount(firstForVendor ? String(Math.min(5000, firstForVendor.outstandingBalance)) : '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!selectedLoan) {
      setError('Select a vendor with an active outstanding loan.');
      return;
    }
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid repayment amount greater than 0.');
      return;
    }
    if (numericAmount > selectedLoan.outstandingBalance + 0.001) {
      setError(
        `Repayment cannot exceed the outstanding balance of ${formatCurrency(
          selectedLoan.outstandingBalance,
          currency
        )}.`
      );
      return;
    }
    setIsSubmitting(true);
    const result = await onSubmitRepayment({
      vendorId: selectedLoan.vendorId,
      vendorName: selectedLoan.vendorName,
      loanId: selectedLoan.id,
      amount: Number(numericAmount.toFixed(2)),
      paymentDate,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim() || 'Standard installment payment',
    });

    if (!result.ok) {
      setError(result.error ?? 'Failed to record repayment.');
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Record Loan Repayment</DialogTitle>
          <DialogDescription>
            Log an installment payment and automatically update the vendor&apos;s outstanding loan
            balance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rep-vendor">Select Vendor</Label>
            {vendors.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#B69A68]/40 px-3 py-2 text-xs text-[#5C615A] dark:border-[#354C46] dark:text-[#A39E93]">
                No registered vendors available yet.
              </p>
            ) : (
              <NativeSelect
                id="rep-vendor"
                value={vendorId}
                onChange={(e) => handleVendorChange(e.target.value)}
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName} ({v.fullName})
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rep-loan">Select Open Loan</Label>
            {vendorOpenLoans.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#B69A68]/40 px-3 py-2 text-xs text-[#5C615A] dark:border-[#354C46] dark:text-[#A39E93]">
                This vendor has no outstanding loan balances.
              </p>
            ) : (
              <NativeSelect
                id="rep-loan"
                value={loanId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setLoanId(nextId);
                  const found = openLoans.find((l) => l.id === nextId);
                  if (found) {
                    setAmount(String(Math.min(5000, found.outstandingBalance)));
                  }
                  setError('');
                }}
              >
                {vendorOpenLoans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.loanCode ?? l.id} — Balance: {formatCurrency(l.outstandingBalance, currency)}{' '}
                    ({l.status})
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>

          {selectedLoan && (
            <div className="space-y-1.5 rounded-xl border border-[#B69A68]/30 bg-[#FBF8F1] px-3.5 py-2.5 text-xs dark:border-[#354C46] dark:bg-[#17302B]">
              <div className="flex items-center justify-between">
                <span className="text-[#5C615A] dark:text-[#A39E93]">
                  Current Outstanding Balance
                </span>
                <span className="font-mono-num text-sm font-bold text-[#173B35] dark:text-[#D49B4B]">
                  {formatCurrency(selectedLoan.outstandingBalance, currency)}
                </span>
              </div>
              {Number.isFinite(parsedAmount) &&
                parsedAmount > 0 &&
                parsedAmount <= selectedLoan.outstandingBalance + 0.001 && (
                  <div className="flex items-center justify-between border-t border-[#B69A68]/25 pt-1.5">
                    <span className="text-[#5C615A] dark:text-[#A39E93]">
                      Balance After This Payment
                    </span>
                    <span className="font-mono-num font-semibold text-[#173B35] dark:text-[#66C7A3]">
                      {formatCurrency(projectedRemaining, currency)}
                      {projectedRemaining === 0 ? ' (Will mark Completed)' : ''}
                    </span>
                  </div>
                )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rep-amount">Repayment Amount (₹ INR)</Label>
              <Input
                id="rep-amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rep-date">Payment Date</Label>
              <Input
                id="rep-date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rep-method">Payment Method</Label>
              <NativeSelect
                id="rep-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rep-ref">Transaction Reference</Label>
              <Input
                id="rep-ref"
                placeholder="Optional UPI / UTR / Ref #"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rep-notes">Collection Notes</Label>
            <Textarea
              id="rep-notes"
              placeholder="Optional installment collection remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#A64F3C] dark:text-[#E08772]">{error}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!selectedLoan || isSubmitting}>
              {isSubmitting ? 'Recording...' : 'Confirm Repayment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface ReceiptModalProps {
  repayment: Repayment | null;
  onClose: () => void;
  currency: CurrencyCode;
  organizationName: string;
  receiptFooter: string;
  loans?: Loan[];
  vendors?: Vendor[];
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  repayment,
  onClose,
  currency,
  organizationName,
  receiptFooter,
  loans = [],
  vendors = [],
}) => {
  if (!repayment) return null;

  const linkedLoan = loans.find((l) => l.id === repayment.loanId);
  const linkedVendor = vendors.find((v) => v.id === repayment.vendorId);
  const remainingBalance = linkedLoan ? linkedLoan.outstandingBalance : 0;

  return (
    <Dialog open={Boolean(repayment)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="no-print">
          <DialogTitle>Official Payment Receipt</DialogTitle>
          <DialogDescription>
            FinTrack vendor payment receipt ready for printing or PDF export.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border-2 border-[#B69A68]/60 bg-[#FCF9F2] p-6 text-[#292B28] shadow-sm dark:border-[#B69A68]/45 dark:bg-[#10221E] dark:text-[#EAE4D7]">
          <div className="flex flex-col items-center border-b border-dashed border-[#B69A68]/60 pb-4 text-center">
            <div className="flex items-center gap-2.5">
              <FinTrackMark className="h-9 w-9" />
              <div className="text-left">
                <p className="font-display text-lg font-bold leading-tight text-[#173B35] dark:text-[#D49B4B]">
                  {organizationName}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B69A68]">
                  Making Loan Management Simple and Transparent
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#173B35] dark:text-[#EAE4D7]">
              Official Repayment Receipt
            </p>
            <div className="mt-2 flex items-center gap-3 font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
              <span>Receipt: {repayment.receiptNumber}</span>
              <span>·</span>
              <span>Date: {formatDate(repayment.paymentDate)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-b border-[#B69A68]/25 py-4 text-xs">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B69A68]">
                Issued By
              </p>
              <p className="mt-1 font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                {organizationName}
              </p>
              <p className="text-[#5C615A] dark:text-[#A39E93]">Microloan Administration Desk</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B69A68]">
                Received From
              </p>
              <p className="mt-1 font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                {repayment.vendorName}
              </p>
              {linkedVendor && (
                <p className="font-mono-num text-[#5C615A] dark:text-[#A39E93]">
                  {linkedVendor.fullName} · {linkedVendor.phone}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C615A] dark:text-[#A39E93]">Loan Reference</span>
              <span className="font-mono-num font-semibold text-[#173B35] dark:text-[#D49B4B]">
                {repayment.loanCode ?? repayment.loanId}
              </span>
            </div>
            {linkedLoan && (
              <div className="flex justify-between text-xs">
                <span className="text-[#5C615A] dark:text-[#A39E93]">Loan Agreement</span>
                <span className="font-mono-num text-[#292B28] dark:text-[#EAE4D7]">
                  {formatCurrency(linkedLoan.principalAmount, currency)} +{' '}
                  {formatCurrency(linkedLoan.interestAmount, currency)} ={' '}
                  {formatCurrency(linkedLoan.repaymentAmount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5C615A] dark:text-[#A39E93]">Payment Mode</span>
              <span className="font-medium">{repayment.paymentMethod}</span>
            </div>
            {repayment.referenceNumber && (
              <div className="flex justify-between">
                <span className="text-[#5C615A] dark:text-[#A39E93]">Transaction Ref</span>
                <span className="font-mono-num text-xs font-medium">
                  {repayment.referenceNumber}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-[#5C615A] dark:text-[#A39E93]">Particulars</span>
              <span className="max-w-[220px] text-right text-xs text-[#292B28] dark:text-[#EAE4D7]">
                {repayment.notes}
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-[#B69A68]/40 bg-[#F6F0E5]/70 p-3.5 dark:border-[#354C46] dark:bg-[#17302B]/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                Amount Received
              </span>
              <span className="font-mono-num text-xl font-bold text-[#173B35] dark:text-[#66C7A3]">
                {formatCurrency(repayment.amount, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#B69A68]/30 pt-2 text-xs">
              <span className="font-medium text-[#5C615A] dark:text-[#A39E93]">
                Remaining Loan Balance
              </span>
              <span className="font-mono-num text-sm font-bold text-[#A64F3C] dark:text-[#E08772]">
                {formatCurrency(remainingBalance, currency)}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-end justify-between border-t border-dashed border-[#B69A68]/50 pt-4 text-xs">
            <div className="max-w-[230px]">
              <p className="text-[11px] leading-relaxed text-[#5C615A] dark:text-[#A39E93]">
                {receiptFooter}
              </p>
            </div>
            <div className="text-right">
              <div className="mb-1 ml-auto h-7 w-28 border-b border-[#B69A68]/70" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#173B35] dark:text-[#D49B4B]">
                Authorized Signature
              </p>
              <p className="text-[10px] text-[#5C615A] dark:text-[#A39E93]">
                Verified Collection Desk
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="no-print">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
