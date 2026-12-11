import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  CreditCard,
  LogIn,
  Moon,
  Receipt,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { FinTrackMark } from '../components/shared/FinTrackMark';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { StatusIndicator } from '../components/ui/data-helpers';
import { INITIAL_LOANS, INITIAL_REPAYMENTS, INITIAL_VENDORS } from '../data/mockData';
import { useAppStore } from '../hooks/useAppStore';
import { useAuth } from '../hooks/useAuth';
import { computeDashboardMetrics } from '../services/dataService';
import { formatCurrency, formatDate } from '../utils/formatters';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    metrics: liveMetrics,
    settings,
    toggleTheme,
    vendors: liveVendors,
    loans: liveLoans,
    repayments: liveRepayments,
  } = useAppStore();
  const [previewTab, setPreviewTab] = useState<'overview' | 'repayments' | 'loans'>('overview');

  const isLiveSession = Boolean(user);

  // Sample preview data is strictly isolated to unauthenticated public preview
  const displayVendors = isLiveSession ? liveVendors : INITIAL_VENDORS;
  const displayLoans = isLiveSession ? liveLoans : INITIAL_LOANS;
  const displayRepayments = isLiveSession ? liveRepayments : INITIAL_REPAYMENTS;
  const displayMetrics = useMemo(
    () =>
      isLiveSession
        ? liveMetrics
        : computeDashboardMetrics(INITIAL_VENDORS, INITIAL_LOANS, INITIAL_REPAYMENTS),
    [isLiveSession, liveMetrics]
  );

  const monthlyCollectionsSeries = useMemo(() => {
    const grouped = new Map<string, number>();
    displayRepayments.forEach((rep) => {
      const monthKey = rep.paymentDate.slice(0, 7);
      grouped.set(monthKey, (grouped.get(monthKey) ?? 0) + rep.amount);
    });
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ym, collected]) => {
        const [year, month] = ym.split('-');
        const label = new Intl.DateTimeFormat('en-IN', {
          month: 'short',
          year: '2-digit',
        }).format(new Date(Number(year), Number(month) - 1, 1));
        return { month: label, collected };
      });
  }, [displayRepayments]);

  const featuredLoan = useMemo(
    () => displayLoans.find((l) => l.id === 'LN-2026-01') ?? displayLoans[0] ?? null,
    [displayLoans]
  );

  return (
    <div className="min-h-screen bg-[#F6F0E5] text-[#292B28] dark:bg-[#0D1D1A] dark:text-[#EAE4D7]">
      {/* Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[#B69A68]/30 bg-[#F6F0E5]/95 backdrop-blur-md dark:border-[#2C453E] dark:bg-[#0D1D1A]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[#173B35] dark:text-[#F6F0E5]"
          >
            <FinTrackMark className="h-8 w-8" />
            <span className="font-display text-xl font-bold tracking-tight">FinTrack</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#52544E] dark:text-[#B3ACA0] md:flex">
            <a
              href="#features"
              className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-[#173B35] hover:underline dark:hover:text-[#F6F0E5]"
            >
              Core Modules
            </a>
            <a
              href="#transparency"
              className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-[#173B35] hover:underline dark:hover:text-[#F6F0E5]"
            >
              Fixed-Interest Model
            </a>
            <a
              href="#preview"
              className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-[#173B35] hover:underline dark:hover:text-[#F6F0E5]"
            >
              {isLiveSession ? 'Live Snapshot' : 'Sample Preview'}
            </a>
            <a
              href="#workflow"
              className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-[#173B35] hover:underline dark:hover:text-[#F6F0E5]"
            >
              How It Works
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {settings.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-[#D49B4B]" />
              )}
            </Button>
            {!isLiveSession && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/login')}
                className="shrink-0 whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(isLiveSession ? '/dashboard' : '/login')}
              className="shrink-0 whitespace-nowrap"
            >
              {isLiveSession ? 'Open Dashboard' : 'Get Started'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Editorial Split-Screen Hero */}
      <section className="jaali-pattern border-b border-[#B69A68]/30 dark:border-[#2C453E]">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pt-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-[#A64F3C] dark:text-[#D49B4B]">
                FINTRACK · MICROLOAN MANAGEMENT SYSTEM FOR SMALL VENDORS
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-[#173B35] text-balance dark:text-[#F6F0E5]"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)', lineHeight: 1.08 }}
              >
                Making Loan Management Simple and Transparent.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4B4E48] dark:text-[#C4BDB0]">
                A clean financial record-management workspace designed for administrators to maintain
                vendor profiles, issue fixed-interest microloans, log repayments, and monitor
                outstanding balances in Indian Rupees (₹ INR).
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => navigate(isLiveSession ? '/dashboard' : '/login')}
                >
                  {isLiveSession ? 'Open Dashboard' : 'Sign In to Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <a
                  href="#preview"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#B69A68]/60 bg-white px-6 text-sm font-medium text-[#173B35] transition-colors hover:bg-[#FBF8F1] dark:border-[#354C46] dark:bg-[#132824] dark:text-[#EAE4D7] dark:hover:bg-[#1B3A33]"
                >
                  <Compass className="h-4 w-4 text-[#D18A36]" />
                  {isLiveSession ? 'View Live Snapshot' : 'View Sample Preview'}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] overflow-hidden rounded-b-2xl rounded-t-[32px] border border-[#B69A68]/60 bg-[#EFE7D6] shadow-lg dark:border-[#B69A68]/40 dark:bg-[#132824]">
                <img
                  src="/src/assets/images/indian_kirana_hero_1797005548746.jpg"
                  alt="Small shop vendor reviewing microloan account records at the shop counter"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D1D1A]/92 via-[#0D1D1A]/50 to-transparent p-6 text-[#F6F0E5]">
                  <p className="text-xs text-[#D49B4B]">
                    {isLiveSession ? 'Live Database Portfolio' : 'Sample Demonstration Preview'} ·{' '}
                    {displayVendors.length} Vendors
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums">
                    {formatCurrency(displayMetrics.totalRepayments, 'INR')} collected across{' '}
                    {displayRepayments.length} verified installment receipts
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Portfolio Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-[#B69A68]/35 pt-8 dark:border-[#2C453E] lg:grid-cols-4">
            <div>
              <p className="font-mono-num text-2xl font-bold text-[#173B35] dark:text-[#F6F0E5] sm:text-3xl">
                {formatCurrency(displayMetrics.totalPrincipalDisbursed, 'INR')}
              </p>
              <p className="mt-1 text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                {isLiveSession ? 'Live' : 'Sample'} principal disbursed across{' '}
                {displayMetrics.totalLoans} loans
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-bold text-[#173B35] dark:text-[#6BCB9B] sm:text-3xl">
                {formatCurrency(displayMetrics.totalRepayments, 'INR')}
              </p>
              <p className="mt-1 text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                Verified repayments collected in INR
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-bold text-[#25345A] dark:text-[#D49B4B] sm:text-3xl">
                {formatCurrency(displayMetrics.outstandingBalance, 'INR')}
              </p>
              <p className="mt-1 text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                Remaining outstanding balance across open loans
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-bold text-[#A64F3C] dark:text-[#E08772] sm:text-3xl">
                {displayMetrics.completedLoansCount} / {displayMetrics.totalLoans}
              </p>
              <p className="mt-1 text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                Loan accounts closed upon full settlement
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Five Core Modules Showcase */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#A64F3C] dark:text-[#D49B4B]">
            FOCUSED MICROLOAN ARCHITECTURE
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#173B35] dark:text-[#F6F0E5] sm:text-3xl">
            Five essential modules built for clarity and speed
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5951] dark:text-[#B3ACA0] sm:text-base">
            Every workflow stays focused on vendor onboarding, transparent loan records, reliable
            repayment collection, and exportable financial statements.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#B69A68]/40 bg-white dark:border-[#354C46] dark:bg-[#132824] lg:col-span-5">
            <img
              src="/src/assets/images/indian_bazaar_produce_1797005548707.jpg"
              alt="Fresh produce vendor stall at neighborhood market"
              referrerPolicy="no-referrer"
              className="h-64 w-full object-cover"
            />
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                01. Dashboard &amp; Portfolio Pulse
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5951] dark:text-[#B3ACA0]">
                Track total vendors, active and completed loans, disbursed capital, total repayments,
                outstanding balances, and overdue alerts from a single clean overview.
              </p>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#173B35] hover:underline dark:text-[#D49B4B]"
              >
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            <Card>
              <CardContent className="p-6">
                <Users className="h-6 w-6 text-[#173B35] dark:text-[#D49B4B]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                  02. Vendor Management
                </h3>
                <p className="mt-2 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                  Maintain vendor profiles, business categories, contact records, Active/Inactive
                  status toggles, and complete per-vendor loan histories.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <CreditCard className="h-6 w-6 text-[#D18A36]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                  03. Loan Management
                </h3>
                <p className="mt-2 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                  Issue fixed-interest loans where Total Payable equals Principal plus Fixed Interest,
                  with automated progress bars and due-date tracking.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <Receipt className="h-6 w-6 text-[#25345A] dark:text-[#90A8E8]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                  04. Repayment Management
                </h3>
                <p className="mt-2 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                  Record Cash, UPI, or Bank Transfer installments with overpayment protection,
                  reference tracking, and printable official payment receipts.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <BarChart3 className="h-6 w-6 text-[#A64F3C] dark:text-[#E08772]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                  05. Reports and Analytics
                </h3>
                <p className="mt-2 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                  Inspect Loan, Repayment, Outstanding, Overdue, and Vendor-wise summaries with date
                  filters, print views, and UTF-8 CSV exports.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Fixed-Interest Transparency Showcase */}
      <section
        id="transparency"
        className="border-y border-[#B69A68]/30 bg-white py-16 dark:border-[#2C453E] dark:bg-[#10231F]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#B69A68]/45 shadow-md">
                <img
                  src="/src/assets/images/indian_bahi_khata_desk_1797005550707.jpg"
                  alt="Structured financial records desk"
                  referrerPolicy="no-referrer"
                  className="h-72 w-full object-cover"
                />
              </div>
              <p className="mt-4 text-xs font-semibold tracking-wider text-[#A64F3C] dark:text-[#D49B4B]">
                TRANSPARENT FIXED-INTEREST MATH
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#173B35] dark:text-[#F6F0E5]">
                Zero hidden fees or compounding surprises
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5951] dark:text-[#B3ACA0]">
                Every microloan clearly separates Principal Amount and Fixed Interest so both
                administrators and small vendors know the exact Total Payable and Remaining Balance
                after every payment.
              </p>
            </div>

            <div className="lg:col-span-7">
              {featuredLoan && (
                <div className="rounded-2xl border border-[#B69A68]/45 bg-[#FCF9F2] p-6 shadow-sm dark:border-[#354C46] dark:bg-[#132824]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B69A68]/25 pb-4 dark:border-[#2C453E]">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B69A68]">
                        {isLiveSession ? 'Live Account' : 'Sample Demonstration Account'} ·{' '}
                        {featuredLoan.loanCode ?? featuredLoan.id}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold text-[#173B35] dark:text-[#F6F0E5]">
                        {featuredLoan.vendorName}
                      </h3>
                    </div>
                    <StatusIndicator
                      label={featuredLoan.status}
                      tone={
                        featuredLoan.status === 'Completed'
                          ? 'success'
                          : featuredLoan.status === 'Overdue'
                          ? 'danger'
                          : 'info'
                      }
                    />
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#B69A68]/30 bg-white p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                      <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Principal Amount</p>
                      <p className="mt-1 font-mono-num text-lg font-bold text-[#173B35] dark:text-[#F6F0E5]">
                        {formatCurrency(featuredLoan.principalAmount, 'INR')}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#B69A68]/30 bg-white p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                      <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Fixed Interest</p>
                      <p className="mt-1 font-mono-num text-lg font-bold text-[#D18A36] dark:text-[#D49B4B]">
                        + {formatCurrency(featuredLoan.interestAmount, 'INR')}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#B69A68]/30 bg-white p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                      <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Total Payable</p>
                      <p className="mt-1 font-mono-num text-lg font-bold text-[#25345A] dark:text-[#90A8E8]">
                        {formatCurrency(featuredLoan.repaymentAmount, 'INR')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#173B35]/20 bg-[#EDF5F1] p-4 dark:border-[#2C453E] dark:bg-[#17312C]">
                      <p className="text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                        Repayments Collected
                      </p>
                      <p className="mt-1 font-mono-num text-lg font-bold text-[#173B35] dark:text-[#6BCB9B]">
                        {formatCurrency(featuredLoan.paidAmount, 'INR')}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#A64F3C]/25 bg-[#FBF1EE] p-4 dark:border-[#5C3128] dark:bg-[#2A1815]">
                      <p className="text-xs text-[#5C5951] dark:text-[#B3ACA0]">
                        Remaining Outstanding Balance
                      </p>
                      <p className="mt-1 font-mono-num text-lg font-bold text-[#A64F3C] dark:text-[#E08772]">
                        {formatCurrency(featuredLoan.outstandingBalance, 'INR')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#B69A68]/25 pt-4 text-xs text-[#5C5951] dark:border-[#2C453E] dark:text-[#B3ACA0]">
                    <span>
                      Disbursed {formatDate(featuredLoan.loanDate)} · Due{' '}
                      {formatDate(featuredLoan.dueDate)}
                    </span>
                    <Button variant="primary" size="sm" onClick={() => navigate('/loans')}>
                      Inspect Loan Accounts
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Workspace Preview */}
      <section id="preview" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#A64F3C] dark:text-[#D49B4B]">
              {isLiveSession
                ? 'LIVE WORKSPACE SNAPSHOT'
                : 'SAMPLE PORTFOLIO PREVIEW (DEMO ILLUSTRATION)'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173B35] dark:text-[#F6F0E5] sm:text-3xl">
              {isLiveSession ? 'Your Live Portfolio Overview' : 'Sample Portfolio Snapshot'}
            </h2>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-[#B69A68]/35 bg-white p-1 dark:border-[#354C46] dark:bg-[#132824]">
            {(
              [
                { id: 'overview', label: 'Portfolio Overview' },
                { id: 'repayments', label: 'Recent Repayments' },
                { id: 'loans', label: 'Active Loans' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewTab(tab.id)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  previewTab === tab.id
                    ? 'bg-[#173B35] text-white dark:bg-[#D49B4B] dark:text-[#0D1D1A]'
                    : 'text-[#5C5951] hover:text-[#173B35] dark:text-[#B3ACA0] dark:hover:text-[#F6F0E5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-[#B69A68]/40 bg-white p-6 shadow-sm dark:border-[#354C46] dark:bg-[#132824]">
          {previewTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-4 lg:col-span-5">
                <div className="rounded-xl border border-[#B69A68]/30 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                  <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Total Vendors</p>
                  <p className="mt-2 font-mono-num text-2xl font-bold text-[#173B35] dark:text-[#F6F0E5]">
                    {displayMetrics.totalVendors}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B69A68]/30 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                  <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Active Loans</p>
                  <p className="mt-2 font-mono-num text-2xl font-bold text-[#25345A] dark:text-[#D49B4B]">
                    {displayMetrics.activeLoansCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B69A68]/30 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                  <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Total Repayments</p>
                  <p className="mt-2 font-mono-num text-lg font-bold text-[#173B35] dark:text-[#6BCB9B]">
                    {formatCurrency(displayMetrics.totalRepayments, 'INR')}
                  </p>
                </div>
                <div className="rounded-xl border border-[#B69A68]/30 bg-[#FBF8F1] p-4 dark:border-[#354C46] dark:bg-[#0D1D1A]">
                  <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">Outstanding Balance</p>
                  <p className="mt-2 font-mono-num text-lg font-bold text-[#A64F3C] dark:text-[#E08772]">
                    {formatCurrency(displayMetrics.outstandingBalance, 'INR')}
                  </p>
                </div>
              </div>
              <div className="h-56 lg:col-span-7">
                <p className="mb-2 text-xs font-medium text-[#6B675E] dark:text-[#B3ACA0]">
                  Monthly Collections Trajectory (₹ INR)
                </p>
                <ResponsiveContainer width="100%" height="90%">
                  <AreaChart data={monthlyCollectionsSeries}>
                    <defs>
                      <linearGradient id="ftLandingGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#173B35" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#173B35" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="month"
                      stroke="#8E897E"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip formatter={(val) => formatCurrency(Number(val ?? 0), 'INR')} />
                    <Area
                      type="monotone"
                      dataKey="collected"
                      name="Collected"
                      stroke="#173B35"
                      strokeWidth={2.5}
                      fill="url(#ftLandingGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {previewTab === 'repayments' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#B69A68]/30 text-xs text-[#6B675E] dark:border-[#354C46]">
                    <th className="pb-3 font-medium">Receipt</th>
                    <th className="pb-3 font-medium">Vendor</th>
                    <th className="pb-3 font-medium">Loan ID</th>
                    <th className="pb-3 font-medium">Method</th>
                    <th className="pb-3 text-right font-medium">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2C453E]">
                  {displayRepayments.slice(0, 5).map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 font-mono-num text-xs">{r.receiptNumber}</td>
                      <td className="py-3 font-medium">{r.vendorName}</td>
                      <td className="py-3 font-mono-num text-xs text-[#6B675E]">
                        {r.loanCode ?? r.loanId}
                      </td>
                      <td className="py-3 text-[#5C5951] dark:text-[#B3ACA0]">{r.paymentMethod}</td>
                      <td className="py-3 text-right font-mono-num font-semibold text-[#173B35] dark:text-[#6BCB9B]">
                        {formatCurrency(r.amount, 'INR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {previewTab === 'loans' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#B69A68]/30 text-xs text-[#6B675E] dark:border-[#354C46]">
                    <th className="pb-3 font-medium">Loan ID</th>
                    <th className="pb-3 font-medium">Vendor</th>
                    <th className="pb-3 text-right font-medium">Total Payable</th>
                    <th className="pb-3 text-right font-medium">Outstanding</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2C453E]">
                  {displayLoans.slice(0, 5).map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 font-mono-num text-xs">{l.loanCode ?? l.id}</td>
                      <td className="py-3 font-medium">{l.vendorName}</td>
                      <td className="py-3 text-right font-mono-num">
                        {formatCurrency(l.repaymentAmount, 'INR')}
                      </td>
                      <td className="py-3 text-right font-mono-num font-semibold text-[#A64F3C] dark:text-[#E08772]">
                        {formatCurrency(l.outstandingBalance, 'INR')}
                      </td>
                      <td className="py-3">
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#B69A68]/25 pt-5 dark:border-[#354C46]">
            <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">
              {isLiveSession ? 'Live database records' : 'Sample preview records'} ·{' '}
              {displayLoans.length} loan accounts · {displayVendors.length} vendors · INR (₹)
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(isLiveSession ? '/dashboard' : '/login')}
            >
              {isLiveSession ? 'Open Full Dashboard' : 'Sign In for Live Workspace'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section
        id="workflow"
        className="border-t border-[#B69A68]/30 bg-white py-16 dark:border-[#2C453E] dark:bg-[#10231F]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-[#A64F3C] dark:text-[#D49B4B]">
                ADMINISTRATION PRINCIPLES
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#173B35] dark:text-[#F6F0E5] sm:text-3xl">
                Built for dependable lending records
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5951] dark:text-[#B3ACA0]">
                FinTrack eliminates spreadsheets and manual errors by unifying vendor directories,
                fixed-interest loan agreements, and official repayment receipts.
              </p>
              <div className="mt-7 space-y-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#173B35] dark:text-[#6BCB9B]" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                      PostgreSQL Calculated Balances
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C5951] dark:text-[#B3ACA0]">
                      Loan balances and statuses are computed server-side in PostgreSQL so every
                      repayment immediately updates outstanding receivables.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#D18A36]" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                      Authenticated RPC Safeguards
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C5951] dark:text-[#B3ACA0]">
                      Repayments are processed atomically via server-side RPC validation and Row
                      Level Security.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#B69A68]/45 bg-[#F6F0E5] p-8 dark:border-[#354C46] dark:bg-[#132824]">
                <h2 className="font-display text-xl font-bold text-[#173B35] dark:text-[#F6F0E5]">
                  Three-Step Lending Workflow
                </h2>
                <div className="mt-6 divide-y divide-[#B69A68]/30 dark:divide-[#2C453E]">
                  <div className="flex gap-4 pb-6">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#173B35] text-xs font-bold text-[#F6F0E5] dark:bg-[#D49B4B] dark:text-[#0D1D1A]">
                      01
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                        Register Small Vendors
                      </h3>
                      <p className="mt-1 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                        Store verified owner details, shop names, business categories, phone numbers,
                        and market addresses.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 py-6">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#173B35] text-xs font-bold text-[#F6F0E5] dark:bg-[#D49B4B] dark:text-[#0D1D1A]">
                      02
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                        Issue Fixed-Interest Microloans
                      </h3>
                      <p className="mt-1 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                        Enter Principal Amount and Fixed Interest to track Total Payable, repayment
                        cadence, and final due dates.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 pt-6">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#173B35] text-xs font-bold text-[#F6F0E5] dark:bg-[#D49B4B] dark:text-[#0D1D1A]">
                      03
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                        Collect Repayments &amp; Export Reports
                      </h3>
                      <p className="mt-1 text-sm text-[#5C5951] dark:text-[#B3ACA0]">
                        Log UPI, cash, and bank installments, print official receipts, and download
                        filtered INR CSV statements.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    onClick={() => navigate(isLiveSession ? '/dashboard' : '/login')}
                  >
                    {isLiveSession ? 'Open Dashboard' : 'Sign In'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/loans')}>
                    Manage Loans
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#B69A68]/35 bg-[#173B35] py-10 text-[#F6F0E5] dark:bg-[#091412]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <FinTrackMark light className="h-9 w-9" />
            <div>
              <p className="font-display text-base font-bold text-[#F6F0E5]">FinTrack</p>
              <p className="text-xs text-[#D49B4B]">
                Making Loan Management Simple and Transparent.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#D8CEBC]">
            <Link to="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <Link to="/vendors" className="hover:text-white">
              Vendor Management
            </Link>
            <Link to="/loans" className="hover:text-white">
              Loan Management
            </Link>
            <Link to="/repayments" className="hover:text-white">
              Repayment Management
            </Link>
            <Link to="/reports" className="hover:text-white">
              Reports and Analytics
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
