import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CurrencyCode, Loan, Repayment } from '../../types';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

interface DashboardChartsProps {
  loans: Loan[];
  repayments: Repayment[];
  currency: CurrencyCode;
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  loans,
  repayments,
  currency,
}) => {
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { disbursed: number; collected: number }>();

    loans.forEach((loan) => {
      if (!loan.loanDate || loan.loanDate.length < 7) return;
      const ym = loan.loanDate.slice(0, 7);
      const curr = map.get(ym) ?? { disbursed: 0, collected: 0 };
      map.set(ym, { ...curr, disbursed: curr.disbursed + loan.principalAmount });
    });

    repayments.forEach((rep) => {
      if (!rep.paymentDate || rep.paymentDate.length < 7) return;
      const ym = rep.paymentDate.slice(0, 7);
      const curr = map.get(ym) ?? { disbursed: 0, collected: 0 };
      map.set(ym, { ...curr, collected: curr.collected + rep.amount });
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ym, vals]) => {
        const [year, month] = ym.split('-');
        const label = new Intl.DateTimeFormat('en-IN', {
          month: 'short',
          year: '2-digit',
        }).format(new Date(Number(year), Number(month) - 1, 1));
        return {
          month: label,
          disbursed: vals.disbursed,
          collected: vals.collected,
        };
      });
  }, [loans, repayments]);

  const distributionData = useMemo(
    () =>
      [
        {
          name: 'Active',
          value: loans
            .filter((l) => l.status === 'Active')
            .reduce((a, b) => a + b.repaymentAmount, 0),
          count: loans.filter((l) => l.status === 'Active').length,
          color: '#25345A',
        },
        {
          name: 'Completed',
          value: loans
            .filter((l) => l.status === 'Completed')
            .reduce((a, b) => a + b.repaymentAmount, 0),
          count: loans.filter((l) => l.status === 'Completed').length,
          color: '#173B35',
        },
        {
          name: 'Overdue',
          value: loans
            .filter((l) => l.status === 'Overdue')
            .reduce((a, b) => a + b.repaymentAmount, 0),
          count: loans.filter((l) => l.status === 'Overdue').length,
          color: '#A64F3C',
        },
      ].filter((d) => d.value > 0),
    [loans]
  );

  const outstandingTopLoans = useMemo(
    () =>
      [...loans]
        .filter((l) => l.outstandingBalance > 0)
        .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
        .slice(0, 6)
        .map((l) => ({
          vendor: l.vendorName.length > 18 ? `${l.vendorName.slice(0, 16)}…` : l.vendorName,
          outstanding: l.outstandingBalance,
          paid: l.paidAmount,
        })),
    [loans]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* 1. Monthly Disbursements vs. Repayments */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Monthly Repayment Overview</CardTitle>
          <CardDescription>
            Live principal disbursed versus verified repayments collected by month (INR)
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {monthlySeries.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#B69A68]/35 text-xs text-[#6B675E] dark:border-[#354C46] dark:text-[#B3ACA0]">
              No disbursements or repayments recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#B69A68"
                  strokeOpacity={0.2}
                  vertical={false}
                />
                <XAxis dataKey="month" stroke="#8E897E" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#8E897E"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    border: '1px solid rgba(182, 154, 104, 0.45)',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="top" height={32} />
                <Bar dataKey="disbursed" name="Principal Disbursed" fill="#B69A68" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Repayments Collected" fill="#173B35" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 2. Loan Status Distribution */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Loan Status Distribution</CardTitle>
          <CardDescription>Total payable portfolio segmented by loan status</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {distributionData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#B69A68]/35 text-xs text-[#6B675E] dark:border-[#354C46] dark:text-[#B3ACA0]">
              No loans available to display by status.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="46%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {distributionData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    border: '1px solid rgba(182, 154, 104, 0.45)',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="bottom" height={32} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 3. Outstanding Balance Breakdown */}
      <Card className="lg:col-span-12">
        <CardHeader>
          <CardTitle>Outstanding Balance Breakdown</CardTitle>
          <CardDescription>
            Collected repayments versus remaining outstanding balance on open vendor accounts
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {outstandingTopLoans.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#B69A68]/35 text-xs text-[#6B675E] dark:border-[#354C46] dark:text-[#B3ACA0]">
              No open loan balances outstanding.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={outstandingTopLoans}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#B69A68"
                  strokeOpacity={0.2}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="#8E897E"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <YAxis
                  type="category"
                  dataKey="vendor"
                  width={150}
                  stroke="#8E897E"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    border: '1px solid rgba(182, 154, 104, 0.45)',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="top" height={32} />
                <Bar dataKey="paid" name="Repaid to Date" stackId="a" fill="#173B35" />
                <Bar
                  dataKey="outstanding"
                  name="Outstanding Balance"
                  stackId="a"
                  fill="#D18A36"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
