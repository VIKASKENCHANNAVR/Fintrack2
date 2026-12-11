import { LanguageCode } from '../types';

export interface TermLabel {
  primary: string;
  subtitle: string;
}

interface Dictionary {
  brandName: string;
  projectTitle: string;
  tagline: string;
  dashboardTitle: string;
  dashboardSubtitle: string;
  nav: {
    dashboard: string;
    vendors: string;
    loans: string;
    repayments: string;
    reports: string;
  };
  terms: {
    totalVendors: TermLabel;
    totalLoans: TermLabel;
    activeLoans: TermLabel;
    completedLoans: TermLabel;
    totalDisbursed: TermLabel;
    collections: TermLabel;
    outstandingBalance: TermLabel;
    overdueLoans: TermLabel;
  };
}

const ENGLISH_DICTIONARY: Dictionary = {
  brandName: 'FinTrack',
  projectTitle: 'Microloan Management System for Small Vendors',
  tagline: 'Making Loan Management Simple and Transparent.',
  dashboardTitle: 'Dashboard',
  dashboardSubtitle:
    'Monitor registered vendors, fixed-interest microloans, repayments, and outstanding balances in INR.',
  nav: {
    dashboard: 'Dashboard',
    vendors: 'Vendor Management',
    loans: 'Loan Management',
    repayments: 'Repayment Management',
    reports: 'Reports and Analytics',
  },
  terms: {
    totalVendors: { primary: 'Total Vendors', subtitle: 'Registered Merchants' },
    totalLoans: { primary: 'Total Loans', subtitle: 'Portfolio Accounts' },
    activeLoans: { primary: 'Active Loans', subtitle: 'Open Accounts' },
    completedLoans: { primary: 'Completed Loans', subtitle: 'Settled in Full' },
    totalDisbursed: { primary: 'Total Amount Disbursed', subtitle: 'Principal Issued' },
    collections: { primary: 'Total Repayments Collected', subtitle: 'Verified Receipts' },
    outstandingBalance: { primary: 'Outstanding Balance', subtitle: 'Remaining Receivables' },
    overdueLoans: { primary: 'Overdue Loans', subtitle: 'Attention Required' },
  },
};

export function getDictionary(_lang: LanguageCode = 'en'): Dictionary {
  return ENGLISH_DICTIONARY;
}
