import React, { useEffect, useState } from 'react';
import { Building2, Calendar, Mail, MapPin, Phone, Receipt, User } from 'lucide-react';
import { CurrencyCode, Loan, Repayment, Vendor, VendorStatus } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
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

const BUSINESS_TYPES = [
  'Grocery Store',
  'Produce & Floral Vendor',
  'Fruit Seller',
  'Tea & Beverage Kiosk',
  'Dairy Shop',
  'Floral Vendor',
  'Small Retail Business',
  'Spices & Dry Goods',
  'Street Food & Tiffin',
];

interface VendorFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingVendor: Vendor | null;
  onSave: (data: Omit<Vendor, 'id'>) => Promise<{ ok: boolean; error?: string }>;
}

export const VendorFormModal: React.FC<VendorFormModalProps> = ({
  open,
  onOpenChange,
  editingVendor,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [address, setAddress] = useState('');
  const [registrationDate, setRegistrationDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<VendorStatus>('Active');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingVendor) {
      setFullName(editingVendor.fullName);
      setPhone(editingVendor.phone);
      setEmail(editingVendor.email);
      setBusinessName(editingVendor.businessName);
      setBusinessType(
        BUSINESS_TYPES.includes(editingVendor.businessType)
          ? editingVendor.businessType
          : BUSINESS_TYPES[0]
      );
      setAddress(editingVendor.address);
      setRegistrationDate(editingVendor.registrationDate);
      setStatus(editingVendor.status);
    } else {
      setFullName('');
      setPhone('');
      setEmail('');
      setBusinessName('');
      setBusinessType(BUSINESS_TYPES[0]);
      setAddress('');
      setRegistrationDate(new Date().toISOString().slice(0, 10));
      setStatus('Active');
    }
    setErrors({});
    setSubmitError('');
    setIsSubmitting(false);
  }, [editingVendor, open]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (phone.trim().length < 7) next.phone = 'Enter a valid phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (businessName.trim().length < 2) next.businessName = 'Business name is required.';
    if (address.trim().length < 4) next.address = 'Business address is required.';
    if (!registrationDate) next.registrationDate = 'Registration date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;
    setSubmitError('');
    setIsSubmitting(true);
    const result = await onSave({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      businessName: businessName.trim(),
      businessType,
      address: address.trim(),
      registrationDate,
      status,
      avatarUrl: editingVendor?.avatarUrl,
    });
    setIsSubmitting(false);
    if (result.ok) {
      onOpenChange(false);
    } else {
      setSubmitError(result.error ?? 'Unable to save vendor record.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editingVendor ? 'Edit Vendor Details' : 'Register New Vendor'}</DialogTitle>
          <DialogDescription>
            {editingVendor
              ? `Updating vendor profile for ${editingVendor.vendorCode ?? editingVendor.id}.`
              : 'Add a small shop owner, retail merchant, or market trader to your lending directory.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vendor-fullname">Full Name</Label>
              <Input
                id="vendor-fullname"
                placeholder="e.g. Ramesh Kumar"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName && (
                <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{errors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-phone">Phone Number</Label>
              <Input
                id="vendor-phone"
                placeholder="+91 98450 11234"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {errors.phone && (
                <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{errors.phone}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-email">Email Address</Label>
              <Input
                id="vendor-email"
                type="email"
                placeholder="owner@shop.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-date">Registration Date</Label>
              <Input
                id="vendor-date"
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
              />
              {errors.registrationDate && (
                <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">
                  {errors.registrationDate}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-biz">Business Name</Label>
              <Input
                id="vendor-biz"
                placeholder="e.g. Ramesh General Stores"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
              {errors.businessName && (
                <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{errors.businessName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vendor-type">Business Category</Label>
              <NativeSelect
                id="vendor-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
              >
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="vendor-status">Vendor Status</Label>
              <NativeSelect
                id="vendor-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as VendorStatus)}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vendor-address">Market / Shop Address</Label>
            <Textarea
              id="vendor-address"
              placeholder="Shop number, market lane, locality, and city"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
            />
            {errors.address && (
              <p className="text-xs text-[#A64F3C] dark:text-[#E08772]">{errors.address}</p>
            )}
          </div>

          {submitError && (
            <p className="text-xs font-medium text-[#A64F3C] dark:text-[#E08772]">{submitError}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : editingVendor
                ? 'Save Changes'
                : 'Register Vendor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface VendorProfileModalProps {
  vendor: Vendor | null;
  onClose: () => void;
  loans: Loan[];
  repayments: Repayment[];
  currency: CurrencyCode;
}

export const VendorProfileModal: React.FC<VendorProfileModalProps> = ({
  vendor,
  onClose,
  loans,
  repayments,
  currency,
}) => {
  if (!vendor) return null;

  const vendorLoans = loans.filter((l) => l.vendorId === vendor.id);
  const vendorRepayments = repayments.filter((r) => r.vendorId === vendor.id);
  const totalPrincipal = vendorLoans.reduce((a, b) => a + b.principalAmount, 0);
  const totalPayable = vendorLoans.reduce((a, b) => a + b.repaymentAmount, 0);
  const totalOutstanding = vendorLoans.reduce((a, b) => a + b.outstandingBalance, 0);
  const totalPaid = vendorRepayments.reduce((a, b) => a + b.amount, 0);

  return (
    <Dialog open={Boolean(vendor)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-3.5">
              {vendor.avatarUrl ? (
                <img
                  src={vendor.avatarUrl}
                  alt={vendor.fullName}
                  className="h-12 w-12 rounded-xl border border-[#B69A68]/50 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#B69A68]/50 bg-[#173B35] font-display text-base font-bold text-[#F6F0E5]">
                  {vendor.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </div>
              )}
              <div>
                <DialogTitle>{vendor.businessName}</DialogTitle>
                <DialogDescription>
                  Vendor ID{' '}
                  <span className="font-mono-num">{vendor.vendorCode ?? vendor.id}</span> ·{' '}
                  {vendor.businessType}
                </DialogDescription>
              </div>
            </div>
            <StatusIndicator
              label={vendor.status}
              tone={vendor.status === 'Active' ? 'success' : 'neutral'}
            />
          </div>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid gap-3.5 rounded-xl border border-[#B69A68]/35 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#17302B] sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-sm text-[#292B28] dark:text-[#EAE4D7]">
              <User className="h-4 w-4 text-[#B69A68]" />
              <span>{vendor.fullName}</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#292B28] dark:text-[#EAE4D7]">
              <Phone className="h-4 w-4 text-[#B69A68]" />
              <span className="font-mono-num">{vendor.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#292B28] dark:text-[#EAE4D7]">
              <Mail className="h-4 w-4 text-[#B69A68]" />
              <span className="truncate">{vendor.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#292B28] dark:text-[#EAE4D7]">
              <Calendar className="h-4 w-4 text-[#B69A68]" />
              <span>Joined {formatDate(vendor.registrationDate)}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-[#292B28] dark:text-[#EAE4D7] sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B69A68]" />
              <span>{vendor.address}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3.5 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Principal Issued</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#292B28] dark:text-[#EAE4D7]">
                {formatCurrency(totalPrincipal, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3.5 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Total Payable</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#292B28] dark:text-[#EAE4D7]">
                {formatCurrency(totalPayable, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3.5 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Total Repaid</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#173B35] dark:text-[#66C7A3]">
                {formatCurrency(totalPaid, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#B69A68]/30 bg-white p-3.5 dark:border-[#354C46] dark:bg-[#10221E]">
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">Outstanding</p>
              <p className="mt-1 font-mono-num text-sm font-bold text-[#A64F3C] dark:text-[#E08772]">
                {formatCurrency(totalOutstanding, currency)}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#173B35] dark:text-[#EAE4D7]">
              <Building2 className="h-4 w-4 text-[#D18A36]" />
              Vendor Loan History ({vendorLoans.length})
            </h4>
            {vendorLoans.length === 0 ? (
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                No loans issued to this vendor yet.
              </p>
            ) : (
              <div className="divide-y divide-[#B69A68]/20 rounded-xl border border-[#B69A68]/30 bg-[#FCF9F2] dark:divide-[#2A423C] dark:border-[#354C46] dark:bg-[#10221E]">
                {vendorLoans.map((l) => (
                  <div key={l.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#EAE4D7]">
                        {l.loanCode ?? l.id} · Principal{' '}
                        {formatCurrency(l.principalAmount, currency)} + Interest{' '}
                        {formatCurrency(l.interestAmount, currency)}
                      </p>
                      <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                        {l.repaymentFrequency} · Disbursed {formatDate(l.loanDate)} · Due{' '}
                        {formatDate(l.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-num text-xs font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {formatCurrency(l.outstandingBalance, currency)} left
                      </p>
                      <StatusIndicator
                        label={l.status}
                        tone={
                          l.status === 'Completed'
                            ? 'success'
                            : l.status === 'Overdue'
                            ? 'danger'
                            : 'info'
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#173B35] dark:text-[#EAE4D7]">
              <Receipt className="h-4 w-4 text-[#173B35] dark:text-[#66C7A3]" />
              Recent Repayments ({vendorRepayments.length})
            </h4>
            {vendorRepayments.length === 0 ? (
              <p className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                No repayments recorded for this vendor yet.
              </p>
            ) : (
              <div className="max-h-40 divide-y divide-[#B69A68]/20 overflow-y-auto rounded-xl border border-[#B69A68]/30 bg-[#FCF9F2] dark:divide-[#2A423C] dark:border-[#354C46] dark:bg-[#10221E]">
                {vendorRepayments.map((r) => (
                  <div key={r.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-mono-num font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {r.receiptNumber}
                      </span>{' '}
                      <span className="text-[#5C615A] dark:text-[#A39E93]">
                        · {r.loanCode ?? r.loanId} · {formatDate(r.paymentDate)} ({r.paymentMethod})
                      </span>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
