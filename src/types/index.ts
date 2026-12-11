export type LoanStatus = 'Active' | 'Completed' | 'Overdue';
export type VendorStatus = 'Active' | 'Inactive';
export type RepaymentFrequency = 'Daily' | 'Weekly' | 'Bi-Weekly' | 'Monthly';
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer';
export type CurrencyCode = 'INR';
export type LanguageCode = 'en';

export interface Vendor {
  id: string;
  vendorCode?: string;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  businessType: string;
  address: string;
  registrationDate: string;
  status: VendorStatus;
  avatarUrl?: string;
}

export interface Loan {
  id: string;
  loanCode?: string;
  vendorId: string;
  vendorName: string;
  principalAmount: number;
  interestAmount: number;
  repaymentAmount: number;
  repaymentFrequency: RepaymentFrequency;
  paidAmount: number;
  outstandingBalance: number;
  loanDate: string;
  repaymentStartDate: string;
  dueDate: string;
  status: LoanStatus;
  purpose?: string;
  notes?: string;
}

export interface Repayment {
  id: string;
  vendorId: string;
  vendorName: string;
  loanId: string;
  loanCode?: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes: string;
  receiptNumber: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'warning' | 'success' | 'info' | 'alert';
  read: boolean;
  route?: string;
}

export interface AppSettings {
  organizationName: string;
  defaultRepaymentFrequency: RepaymentFrequency;
  currency: CurrencyCode;
  language: LanguageCode;
  theme: 'light' | 'dark';
  compactTables: boolean;
  receiptFooter: string;
  notifications: {
    overdueAlerts: boolean;
    repaymentReminders: boolean;
  };
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  organization: string;
  location: string;
  avatarUrl: string;
}

export interface PortfolioMetrics {
  totalVendors: number;
  activeVendors: number;
  totalLoans: number;
  activeLoansCount: number;
  completedLoansCount: number;
  overdueLoansCount: number;
  totalPrincipalDisbursed: number;
  totalPayablePortfolio: number;
  totalRepayments: number;
  outstandingBalance: number;
  overdueAmount: number;
  monthlyCollections: number;
}
