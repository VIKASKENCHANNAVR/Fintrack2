import React, { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/controls';
import { EmptyState, StatusIndicator, TableSkeleton } from '../components/ui/data-helpers';
import { Input } from '../components/ui/input';
import { useAppStore } from '../hooks/useAppStore';
import {
  calculateLoanProgress,
  exportToCsv,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from '../utils/formatters';

type ReportTab = 'loans' | 'repayments' | 'outstanding' | 'overdue' | 'vendors';

export const Reports: React.FC = () => {
  const { vendors, loans, repayments, settings, loading, error, refreshData } = useAppStore();

  const [activeTab, setActiveTab] = useState<ReportTab>('loans');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const inDateRange = (dateStr: string) => {
    if (fromDate && dateStr < fromDate) return false;
    if (toDate && dateStr > toDate) return false;
    return true;
  };

  const q = search.trim().toLowerCase();

  const filteredLoans = useMemo(
    () =>
      loans.filter(
        (l) =>
          inDateRange(l.loanDate) &&
          (!q ||
            l.vendorName.toLowerCase().includes(q) ||
            l.id.toLowerCase().includes(q) ||
            (l.loanCode ?? '').toLowerCase().includes(q) ||
            l.status.toLowerCase().includes(q))
      ),
    [loans, q, fromDate, toDate]
  );

  const filteredRepayments = useMemo(
    () =>
      repayments.filter(
        (r) =>
          inDateRange(r.paymentDate) &&
          (!q ||
            r.vendorName.toLowerCase().includes(q) ||
            r.loanId.toLowerCase().includes(q) ||
            (r.loanCode ?? '').toLowerCase().includes(q) ||
            r.receiptNumber.toLowerCase().includes(q) ||
            r.paymentMethod.toLowerCase().includes(q))
      ),
    [repayments, q, fromDate, toDate]
  );

  const outstandingLoans = useMemo(
    () => filteredLoans.filter((l) => l.outstandingBalance > 0),
    [filteredLoans]
  );

  const overdueLoans = useMemo(
    () => filteredLoans.filter((l) => l.status === 'Overdue' && l.outstandingBalance > 0),
    [filteredLoans]
  );

  const vendorSummaries = useMemo(() => {
    return vendors
      .filter(
        (v) =>
          inDateRange(v.registrationDate) &&
          (!q ||
            v.businessName.toLowerCase().includes(q) ||
            v.fullName.toLowerCase().includes(q) ||
            v.businessType.toLowerCase().includes(q) ||
            v.id.toLowerCase().includes(q) ||
            (v.vendorCode ?? '').toLowerCase().includes(q))
      )
      .map((v) => {
        const vLoans = loans.filter((l) => l.vendorId === v.id);
        const vReps = repayments.filter((r) => r.vendorId === v.id);
        const totalPrincipal = vLoans.reduce((sum, l) => sum + l.principalAmount, 0);
        const totalPayable = vLoans.reduce((sum, l) => sum + l.repaymentAmount, 0);
        const totalPaid = vReps.reduce((sum, r) => sum + r.amount, 0);
        const totalOutstanding = vLoans.reduce((sum, l) => sum + l.outstandingBalance, 0);
        return {
          vendor: v,
          loanCount: vLoans.length,
          totalPrincipal,
          totalPayable,
          totalPaid,
          totalOutstanding,
        };
      });
  }, [vendors, loans, repayments, q, fromDate, toDate]);

  const handleExportCsv = () => {
    if (activeTab === 'loans') {
      exportToCsv(
        'fintrack-loan-report-inr.csv',
        filteredLoans.map((l) => ({
          LoanID: l.loanCode ?? l.id,
          Vendor: l.vendorName,
          PrincipalINR: formatCurrency(l.principalAmount, 'INR'),
          FixedInterestINR: formatCurrency(l.interestAmount, 'INR'),
          TotalPayableINR: formatCurrency(l.repaymentAmount, 'INR'),
          PaidINR: formatCurrency(l.paidAmount, 'INR'),
          OutstandingINR: formatCurrency(l.outstandingBalance, 'INR'),
          Frequency: l.repaymentFrequency,
          Status: l.status,
          LoanDate: l.loanDate,
          DueDate: l.dueDate,
        }))
      );
    } else if (activeTab === 'repayments') {
      exportToCsv(
        'fintrack-repayment-report-inr.csv',
        filteredRepayments.map((r) => ({
          Receipt: r.receiptNumber,
          Vendor: r.vendorName,
          LoanID: r.loanCode ?? r.loanId,
          AmountINR: formatCurrency(r.amount, 'INR'),
          PaymentDate: r.paymentDate,
          Method: r.paymentMethod,
          Reference: r.referenceNumber ?? '',
          Notes: r.notes,
        }))
      );
    } else if (activeTab === 'outstanding') {
      exportToCsv(
        'fintrack-outstanding-balance-report-inr.csv',
        outstandingLoans.map((l) => ({
          LoanID: l.loanCode ?? l.id,
          Vendor: l.vendorName,
          DueDate: l.dueDate,
          TotalPayableINR: formatCurrency(l.repaymentAmount, 'INR'),
          PaidINR: formatCurrency(l.paidAmount, 'INR'),
          OutstandingBalanceINR: formatCurrency(l.outstandingBalance, 'INR'),
          ProgressPercent: `${calculateLoanProgress(l)}%`,
          Status: l.status,
        }))
      );
    } else if (activeTab === 'overdue') {
      exportToCsv(
        'fintrack-overdue-loan-report-inr.csv',
        overdueLoans.map((l) => ({
          LoanID: l.loanCode ?? l.id,
          Vendor: l.vendorName,
          DueDate: l.dueDate,
          PrincipalINR: formatCurrency(l.principalAmount, 'INR'),
          OutstandingBalanceINR: formatCurrency(l.outstandingBalance, 'INR'),
          Frequency: l.repaymentFrequency,
        }))
      );
    } else {
      exportToCsv(
        'fintrack-vendor-summary-report-inr.csv',
        vendorSummaries.map((row) => ({
          VendorID: row.vendor.vendorCode ?? row.vendor.id,
          BusinessName: row.vendor.businessName,
          OwnerName: row.vendor.fullName,
          Status: row.vendor.status,
          LoansCount: row.loanCount,
          PrincipalIssuedINR: formatCurrency(row.totalPrincipal, 'INR'),
          TotalPayableINR: formatCurrency(row.totalPayable, 'INR'),
          TotalRepaidINR: formatCurrency(row.totalPaid, 'INR'),
          OutstandingBalanceINR: formatCurrency(row.totalOutstanding, 'INR'),
        }))
      );
    }
    toast.success('CSV report downloaded');
  };

  const chartData = useMemo(() => {
    if (activeTab === 'repayments') {
      return filteredRepayments.slice(0, 8).map((r) => ({
        label: r.vendorName.split(' ')[0],
        value: r.amount,
      }));
    }
    if (activeTab === 'outstanding') {
      return outstandingLoans.slice(0, 8).map((l) => ({
        label: l.vendorName.split(' ')[0],
        value: l.outstandingBalance,
      }));
    }
    if (activeTab === 'overdue') {
      return overdueLoans.slice(0, 8).map((l) => ({
        label: l.vendorName.split(' ')[0],
        value: l.outstandingBalance,
      }));
    }
    if (activeTab === 'vendors') {
      return vendorSummaries.slice(0, 8).map((row) => ({
        label: row.vendor.businessName.split(' ')[0],
        value: row.totalOutstanding > 0 ? row.totalOutstanding : row.totalPayable,
      }));
    }
    return filteredLoans.slice(0, 8).map((l) => ({
      label: l.vendorName.split(' ')[0],
      value: l.repaymentAmount,
    }));
  }, [activeTab, filteredRepayments, outstandingLoans, overdueLoans, vendorSummaries, filteredLoans]);

  const tabSummary = useMemo(() => {
    if (activeTab === 'repayments') {
      const total = filteredRepayments.reduce((sum, r) => sum + r.amount, 0);
      return {
        label: 'Filtered Repayments Total',
        value: formatCurrency(total, settings.currency),
        count: `${filteredRepayments.length} receipts`,
      };
    }
    if (activeTab === 'outstanding') {
      const total = outstandingLoans.reduce((sum, l) => sum + l.outstandingBalance, 0);
      return {
        label: 'Total Outstanding Balance',
        value: formatCurrency(total, settings.currency),
        count: `${outstandingLoans.length} open loans`,
      };
    }
    if (activeTab === 'overdue') {
      const total = overdueLoans.reduce((sum, l) => sum + l.outstandingBalance, 0);
      return {
        label: 'Total Overdue Amount',
        value: formatCurrency(total, settings.currency),
        count: `${overdueLoans.length} overdue accounts`,
      };
    }
    if (activeTab === 'vendors') {
      const total = vendorSummaries.reduce((sum, row) => sum + row.totalOutstanding, 0);
      return {
        label: 'Vendor Portfolio Outstanding',
        value: formatCurrency(total, settings.currency),
        count: `${vendorSummaries.length} vendors`,
      };
    }
    const total = filteredLoans.reduce((sum, l) => sum + l.repaymentAmount, 0);
    return {
      label: 'Total Loan Payable Volume',
      value: formatCurrency(total, settings.currency),
      count: `${filteredLoans.length} loans`,
    };
  }, [
    activeTab,
    filteredRepayments,
    outstandingLoans,
    overdueLoans,
    vendorSummaries,
    filteredLoans,
    settings.currency,
  ]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col justify-between gap-4 border-b border-[#B69A68]/30 pb-5 dark:border-[#354C46] sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D18A36]">
            Statements &amp; Audit Exports
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173B35] text-balance dark:text-[#EAE4D7] sm:text-3xl">
            Reports and Analytics
          </h2>
          <p className="mt-1 text-sm text-[#5C615A] dark:text-[#A39E93]">
            Generate filtered INR loan, repayment, outstanding, overdue, and vendor-wise statements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Report
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* 5 Focused Report Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ReportTab)}>
        <TabsList className="no-print w-full justify-start">
          <TabsTrigger value="loans">Loan Reports</TabsTrigger>
          <TabsTrigger value="repayments">Repayment Reports</TabsTrigger>
          <TabsTrigger value="outstanding">Outstanding Balance Reports</TabsTrigger>
          <TabsTrigger value="overdue">Overdue Loan Reports</TabsTrigger>
          <TabsTrigger value="vendors">Vendor-wise Reports</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Filters & Summary Strip */}
      <div className="no-print flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#8C887E]" />
          <Input
            placeholder="Filter report rows by vendor, loan ID, or receipt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="Start date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-40"
          />
          <span className="text-xs text-[#8C887E]">to</span>
          <Input
            type="date"
            aria-label="End date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-40"
          />
          {(fromDate || toDate || search) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSearch('');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Dynamic Chart + Summary */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Visual Summary</CardTitle>
            <CardDescription>Live INR breakdown for the active report view</CardDescription>
          </div>
          <div className="rounded-lg border border-[#B69A68]/35 bg-[#FBF8F1] px-4 py-2 text-right dark:border-[#354C46] dark:bg-[#17302B]">
            <p className="text-[11px] text-[#5C615A] dark:text-[#A39E93]">{tabSummary.label}</p>
            <p className="font-mono-num text-base font-bold text-[#173B35] dark:text-[#D49B4B]">
              {tabSummary.value}{' '}
              <span className="text-xs font-normal text-[#6B675E] dark:text-[#B3ACA0]">
                ({tabSummary.count})
              </span>
            </p>
          </div>
        </CardHeader>
        <CardContent className="h-64">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
              No records match the current report filters.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#B69A68"
                  strokeOpacity={0.2}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#8C887E"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8C887E"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                />
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val ?? 0), settings.currency)}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(182, 154, 104, 0.45)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" name="Amount (INR)" fill="#173B35" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Report Data Table */}
      <Card className="overflow-hidden">
        {loading && loans.length === 0 && vendors.length === 0 && repayments.length === 0 ? (
          <div className="p-2">
            <TableSkeleton rows={5} columns={7} />
          </div>
        ) : error && loans.length === 0 && vendors.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Unable to load reports"
              description={error}
              actionLabel="Retry Sync"
              onAction={() => void refreshData()}
            />
          </div>
        ) : (
        <div className="overflow-x-auto">
          {activeTab === 'loans' &&
            (filteredLoans.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No loan records match"
                  description="Adjust your search term or date filters to view loan reports."
                />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Loan ID</th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5 text-right">Principal (₹)</th>
                    <th className="px-4 py-3.5 text-right">Fixed Interest (₹)</th>
                    <th className="px-4 py-3.5 text-right">Total Payable (₹)</th>
                    <th className="px-4 py-3.5 text-right">Paid (₹)</th>
                    <th className="px-4 py-3.5 text-right">Outstanding (₹)</th>
                    <th className="px-4 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {filteredLoans.map((l) => (
                    <tr key={l.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]">
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {l.loanCode ?? l.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {l.vendorName}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num">
                        {formatCurrency(l.principalAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num text-[#D18A36] dark:text-[#D49B4B]">
                        {formatCurrency(l.interestAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num">
                        {formatCurrency(l.repaymentAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num text-[#173B35] dark:text-[#66C7A3]">
                        {formatCurrency(l.paidAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold">
                        {formatCurrency(l.outstandingBalance, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5">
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
            ))}

          {activeTab === 'repayments' &&
            (filteredRepayments.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No repayments match"
                  description="Adjust your search term or date range to view repayment receipts."
                />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Receipt</th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5">Loan ID</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Reference</th>
                    <th className="px-4 py-3.5 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {filteredRepayments.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]">
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {r.receiptNumber}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {r.vendorName}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs">
                        {r.loanCode ?? r.loanId}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs">
                        {formatDate(r.paymentDate)}
                      </td>
                      <td className="px-4 py-3.5">{r.paymentMethod}</td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[#5C615A] dark:text-[#A39E93]">
                        {r.referenceNumber ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#173B35] dark:text-[#66C7A3]">
                        {formatCurrency(r.amount, settings.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeTab === 'outstanding' &&
            (outstandingLoans.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No outstanding loan balances"
                  description="All matching loans are settled in full."
                />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Loan ID</th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5">Due Date</th>
                    <th className="px-4 py-3.5 text-right">Repaid %</th>
                    <th className="px-4 py-3.5 text-right">Balance Remaining (₹)</th>
                    <th className="px-4 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {outstandingLoans.map((l) => (
                    <tr key={l.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]">
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {l.loanCode ?? l.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {l.vendorName}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs">{formatDate(l.dueDate)}</td>
                      <td className="px-4 py-3.5 text-right font-mono-num">
                        {calculateLoanProgress(l)}%
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#A64F3C] dark:text-[#E08772]">
                        {formatCurrency(l.outstandingBalance, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusIndicator
                          label={l.status}
                          tone={l.status === 'Overdue' ? 'danger' : 'info'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeTab === 'overdue' &&
            (overdueLoans.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No overdue loans"
                  description="No overdue accounts match your current search or date filters."
                />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Loan ID</th>
                    <th className="px-4 py-3.5">Vendor</th>
                    <th className="px-4 py-3.5">Due Date</th>
                    <th className="px-4 py-3.5">Frequency</th>
                    <th className="px-4 py-3.5 text-right">Total Payable (₹)</th>
                    <th className="px-4 py-3.5 text-right">Past-Due Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {overdueLoans.map((l) => (
                    <tr key={l.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]">
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#A64F3C] dark:text-[#E08772]">
                        {l.loanCode ?? l.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                        {l.vendorName}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs">{formatDate(l.dueDate)}</td>
                      <td className="px-4 py-3.5 text-xs">{l.repaymentFrequency}</td>
                      <td className="px-4 py-3.5 text-right font-mono-num">
                        {formatCurrency(l.repaymentAmount, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#A64F3C] dark:text-[#E08772]">
                        {formatCurrency(l.outstandingBalance, settings.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeTab === 'vendors' &&
            (vendorSummaries.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No matching vendor summaries"
                  description="Adjust your search query or registration date range."
                />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#B69A68]/35 bg-[#F8F3E9] text-xs font-semibold text-[#5C615A] dark:border-[#354C46] dark:bg-[#18312C] dark:text-[#B3ACA0]">
                  <tr>
                    <th className="px-4 py-3.5">Vendor ID</th>
                    <th className="px-4 py-3.5">Business &amp; Owner</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Loans</th>
                    <th className="px-4 py-3.5 text-right">Principal Issued (₹)</th>
                    <th className="px-4 py-3.5 text-right">Repaid (₹)</th>
                    <th className="px-4 py-3.5 text-right">Outstanding (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 dark:divide-[#2A423C]">
                  {vendorSummaries.map((row) => (
                    <tr key={row.vendor.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#19332D]">
                      <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-[#173B35] dark:text-[#D49B4B]">
                        {row.vendor.vendorCode ?? row.vendor.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#292B28] dark:text-[#EAE4D7]">
                          {row.vendor.businessName}
                        </div>
                        <div className="text-xs text-[#5C615A] dark:text-[#A39E93]">
                          {row.vendor.fullName} · {row.vendor.businessType}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusIndicator
                          label={row.vendor.status}
                          tone={row.vendor.status === 'Active' ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num">{row.loanCount}</td>
                      <td className="px-4 py-3.5 text-right font-mono-num">
                        {formatCurrency(row.totalPrincipal, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num text-[#173B35] dark:text-[#66C7A3]">
                        {formatCurrency(row.totalPaid, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#A64F3C] dark:text-[#E08772]">
                        {formatCurrency(row.totalOutstanding, settings.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
        </div>
        )}
      </Card>
    </div>
  );
};
