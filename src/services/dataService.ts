import { INITIAL_SETTINGS } from '../data/mockData';
import { AppSettings, Loan, PortfolioMetrics, Repayment, Vendor } from '../types';

const THEME_KEY = 'ft-theme';

export function calculateLoanSummary(
  principalAmount: number,
  interestAmount: number,
  paidAmount: number
): { totalPayable: number; outstandingBalance: number } {
  const safePrincipal = Math.max(0, Number(principalAmount) || 0);
  const safeInterest = Math.max(0, Number(interestAmount) || 0);
  const safePaid = Math.max(0, Number(paidAmount) || 0);
  const totalPayable = Number((safePrincipal + safeInterest).toFixed(2));
  const outstandingBalance = Math.max(0, Number((totalPayable - safePaid).toFixed(2)));
  return { totalPayable, outstandingBalance };
}

export function computeDashboardMetrics(
  vendors: Vendor[],
  loans: Loan[],
  repayments: Repayment[]
): PortfolioMetrics {
  const totalVendors = vendors.length;
  const activeVendors = vendors.filter((v) => v.status === 'Active').length;
  const totalLoans = loans.length;
  const activeLoansCount = loans.filter((l) => l.status === 'Active').length;
  const completedLoansCount = loans.filter((l) => l.status === 'Completed').length;
  const overdueLoansCount = loans.filter((l) => l.status === 'Overdue').length;

  const totalPrincipalDisbursed = loans.reduce((acc, l) => acc + l.principalAmount, 0);
  const totalPayablePortfolio = loans.reduce((acc, l) => acc + l.repaymentAmount, 0);
  const totalRepayments = repayments.reduce((acc, r) => acc + r.amount, 0);
  const outstandingBalance = loans.reduce((acc, l) => acc + l.outstandingBalance, 0);
  const overdueAmount = loans
    .filter((l) => l.status === 'Overdue')
    .reduce((acc, l) => acc + l.outstandingBalance, 0);

  const currentYm = new Date().toISOString().slice(0, 7);
  const monthlyCollections = repayments
    .filter((r) => r.paymentDate.startsWith(currentYm))
    .reduce((acc, r) => acc + r.amount, 0);

  return {
    totalVendors,
    activeVendors,
    totalLoans,
    activeLoansCount,
    completedLoansCount,
    overdueLoansCount,
    totalPrincipalDisbursed,
    totalPayablePortfolio,
    totalRepayments,
    outstandingBalance,
    overdueAmount,
    monthlyCollections,
  };
}

export function loadThemeSettings(): AppSettings {
  const savedTheme =
    typeof window !== 'undefined' ? window.localStorage.getItem(THEME_KEY) : null;
  return {
    ...INITIAL_SETTINGS,
    theme: savedTheme === 'dark' ? 'dark' : 'light',
    currency: 'INR',
    language: 'en',
  };
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(THEME_KEY, theme);
  }
}
