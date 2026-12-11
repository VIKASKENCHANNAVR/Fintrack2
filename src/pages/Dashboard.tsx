import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  Layers,
  Plus,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardCharts } from '../components/dashboard/DashboardCharts';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState, StatusIndicator, TableSkeleton } from '../components/ui/data-helpers';
import { useAppStore } from '../hooks/useAppStore';
import { formatCurrency, formatDate } from '../utils/formatters';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    metrics,
    settings,
    vendors,
    loans,
    repayments,
    auditLogs,
    t,
    loading,
    error,
    refreshData,
  } = useAppStore();

  const statCards = [
    {
      label: t.terms.totalVendors.primary,
      subtitle: t.terms.totalVendors.subtitle,
      value: String(metrics.totalVendors),
      sub: `${metrics.activeVendors} active merchants`,
      icon: Users,
      route: '/vendors',
    },
    {
      label: t.terms.totalLoans.primary,
      subtitle: t.terms.totalLoans.subtitle,
      value: String(metrics.totalLoans),
      sub: 'All issued microloans',
      icon: Layers,
      route: '/loans',
    },
    {
      label: t.terms.activeLoans.primary,
      subtitle: t.terms.activeLoans.subtitle,
      value: String(metrics.activeLoansCount),
      sub: 'Currently in repayment',
      icon: CreditCard,
      route: '/loans',
    },
    {
      label: t.terms.completedLoans.primary,
      subtitle: t.terms.completedLoans.subtitle,
      value: String(metrics.completedLoansCount),
      sub: 'Zero balance remaining',
      icon: CheckCircle2,
      route: '/loans',
      tone: 'text-[#173B35] dark:text-[#6BCB9B]',
    },
    {
      label: t.terms.totalDisbursed.primary,
      subtitle: t.terms.totalDisbursed.subtitle,
      value: formatCurrency(metrics.totalPrincipalDisbursed, settings.currency),
      sub: `${formatCurrency(metrics.totalPayablePortfolio, settings.currency)} total payable`,
      icon: Landmark,
      route: '/loans',
    },
    {
      label: t.terms.collections.primary,
      subtitle: t.terms.collections.subtitle,
      value: formatCurrency(metrics.totalRepayments, settings.currency),
      sub: `${repayments.length} payment receipts`,
      icon: Wallet,
      route: '/repayments',
      tone: 'text-[#173B35] dark:text-[#6BCB9B]',
    },
    {
      label: t.terms.outstandingBalance.primary,
      subtitle: t.terms.outstandingBalance.subtitle,
      value: formatCurrency(metrics.outstandingBalance, settings.currency),
      sub: 'Principal + fixed interest due',
      icon: Receipt,
      route: '/loans',
      tone: 'text-[#25345A] dark:text-[#D49B4B]',
    },
    {
      label: t.terms.overdueLoans.primary,
      subtitle: t.terms.overdueLoans.subtitle,
      value: String(metrics.overdueLoansCount),
      sub:
        metrics.overdueLoansCount > 0
          ? `${formatCurrency(metrics.overdueAmount, settings.currency)} past due`
          : 'No overdue accounts',
      icon: AlertTriangle,
      route: '/loans',
      tone: metrics.overdueLoansCount > 0 ? 'text-[#A64F3C] dark:text-[#E08772]' : '',
    },
  ];

  const upcomingDueLoans = useMemo(() => {
    return loans
      .filter((l) => l.status !== 'Completed' && l.outstandingBalance > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [loans]);

  const isInitialLoading =
    loading && vendors.length === 0 && loans.length === 0 && repayments.length === 0;
  const hasInitialError =
    Boolean(error) && vendors.length === 0 && loans.length === 0 && repayments.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#B69A68]/30 pb-5 dark:border-[#354C46] sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#173B35] dark:text-[#F6F0E5] sm:text-3xl">
            {t.dashboardTitle}
          </h2>
          <p className="mt-1 text-sm text-[#6B675E] dark:text-[#B3ACA0]">{t.dashboardSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/loans?new=1')}>
            <Plus className="h-3.5 w-3.5" />
            Create Loan
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/repayments?new=1')}>
            <Receipt className="h-3.5 w-3.5" />
            Record Repayment
          </Button>
        </div>
      </div>

      {isInitialLoading ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border border-[#B69A68]/30 bg-white p-5 dark:border-[#354C46] dark:bg-[#132824]"
              >
                <div className="h-3 w-24 rounded bg-[#E6DBC4]/70 dark:bg-[#1E3B35]" />
                <div className="mt-4 h-7 w-32 rounded bg-[#E6DBC4]/80 dark:bg-[#1E3B35]" />
                <div className="mt-3 h-3 w-28 rounded bg-[#E6DBC4]/60 dark:bg-[#1E3B35]" />
              </div>
            ))}
          </div>
          <Card className="p-2">
            <TableSkeleton rows={5} columns={5} />
          </Card>
        </>
      ) : hasInitialError ? (
        <Card className="p-6">
          <EmptyState
            title="Unable to load dashboard portfolio"
            description={error ?? 'Could not retrieve records from Supabase.'}
            actionLabel="Retry Sync"
            onAction={() => void refreshData()}
          />
        </Card>
      ) : (
        <>
          {/* 8 Real Portfolio KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => navigate(card.route)}
                  className="group cursor-pointer rounded-xl border border-[#B69A68]/35 bg-white p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#B69A68] hover:shadow-sm dark:border-[#354C46] dark:bg-[#132824] dark:hover:border-[#D49B4B]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#6B675E] dark:text-[#B3ACA0]">
                      <span className="truncate">{card.label}</span>
                    </div>
                    <Icon className="h-4 w-4 shrink-0 text-[#B69A68] transition-colors group-hover:text-[#173B35] dark:group-hover:text-[#D49B4B]" />
                  </div>
                  <p
                    className={`mt-3 font-mono-num text-2xl font-bold text-[#173B35] dark:text-[#F6F0E5] ${
                      card.tone ?? ''
                    }`}
                  >
                    {card.value}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                    <span className="truncate">{card.sub}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Charts */}
          <DashboardCharts loans={loans} repayments={repayments} currency={settings.currency} />

          {/* Operational Panels */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Repayment Transactions */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Repayment Transactions</CardTitle>
                  <CardDescription>
                    Latest verified Cash, UPI, and Bank Transfer receipts
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/repayments')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-[#B69A68]/20 dark:divide-[#2C453E]">
                {repayments.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                    No repayment receipts recorded yet.
                  </p>
                ) : (
                  repayments.slice(0, 6).map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#292B28] dark:text-[#EAE4D7]">
                          {rep.vendorName}
                        </p>
                        <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                          <span className="font-mono-num">{rep.receiptNumber}</span> ·{' '}
                          <span className="font-mono-num">{rep.loanCode ?? rep.loanId}</span> ·{' '}
                          {rep.paymentMethod} · {formatDate(rep.paymentDate)}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono-num text-sm font-semibold text-[#173B35] dark:text-[#6BCB9B]">
                        +{formatCurrency(rep.amount, settings.currency)}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Upcoming & Overdue Due Dates */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Upcoming &amp; Overdue Due Dates</CardTitle>
                  <CardDescription>Open loans sorted by nearest final due date</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/loans')}>
                  All Loans
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-[#B69A68]/20 dark:divide-[#2C453E]">
                {upcomingDueLoans.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                    {loans.length === 0
                      ? 'No microloans issued yet.'
                      : 'All loans have been settled in full.'}
                  </p>
                ) : (
                  upcomingDueLoans.map((loan) => (
                    <div
                      key={loan.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-[#292B28] dark:text-[#EAE4D7]">
                            {loan.vendorName}
                          </p>
                          <StatusIndicator
                            label={loan.status}
                            tone={loan.status === 'Overdue' ? 'danger' : 'info'}
                          />
                        </div>
                        <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                          <span className="font-mono-num">{loan.loanCode ?? loan.id}</span> · Due{' '}
                          {formatDate(loan.dueDate)} · Remaining{' '}
                          <span className="font-mono-num font-semibold">
                            {formatCurrency(loan.outstandingBalance, settings.currency)}
                          </span>
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/repayments?loanId=${loan.id}`)}
                      >
                        Collect
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Audit Activity */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#D18A36]" />
                  Recent Audit Log
                </CardTitle>
                <CardDescription>
                  Latest portfolio activity tracked in PostgreSQL audit_logs
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="divide-y divide-[#B69A68]/20 dark:divide-[#2C453E]">
              {auditLogs.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                  No audit activity recorded yet.
                </p>
              ) : (
                auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-num font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {log.action}
                      </span>{' '}
                      <span className="text-[#6B675E] dark:text-[#B3ACA0]">
                        · {log.entityType}
                        {log.entityId ? ` (${log.entityId.slice(0, 8)})` : ''}
                      </span>
                    </div>
                    <span className="font-mono-num text-[#6B675E] dark:text-[#B3ACA0]">
                      {log.createdAt ? formatDate(log.createdAt.slice(0, 10)) : 'Recent'}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
