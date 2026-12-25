import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Transaction } from '../types';
import { formatINR, formatINRCompact, getCurrentMonthPrefix, getTodayISO } from '../utils/finance';
import {
  exportTransactionsCSV,
  exportTransactionsExcel,
  exportTransactionsPDF,
} from '../utils/exports';

const COLORS = ['#172554', '#6D5DFB', '#14B8A6', '#F59E0B', '#EC4899', '#0EA5E9', '#64748B'];

export function AnalyticsView({ transactions }: { transactions: Transaction[] }) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'annual' | 'custom'>('monthly');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filtered = useMemo(() => {
    const today = getTodayISO();
    const monthPrefix = getCurrentMonthPrefix();
    const yearPrefix = today.slice(0, 4);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekISO = weekAgo.toISOString().slice(0, 10);

    return transactions.filter((tx) => {
      if (period === 'daily') return tx.date === today;
      if (period === 'weekly') return tx.date >= weekISO && tx.date <= today;
      if (period === 'monthly') return tx.date.startsWith(monthPrefix);
      if (period === 'annual') return tx.date.startsWith(yearPrefix);
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      return true;
    });
  }, [transactions, period, fromDate, toDate]);

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCat: Record<string, number> = {};
    const byMethod: Record<string, number> = {};
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      if (tx.type === 'expense') {
        expense += tx.amount;
        byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
        byMethod[tx.paymentMethod] = (byMethod[tx.paymentMethod] || 0) + tx.amount;
      }
    }
    const categoryRows = Object.entries(byCat)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const methodRows = Object.entries(byMethod)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    return {
      income,
      expense,
      savings: income - expense,
      savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0,
      topCategory: categoryRows[0] || null,
      categoryRows,
      methodRows,
    };
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Analytics & Reports
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {filtered.length} transactions analyzed · Savings rate {stats.savingsRate}%
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportTransactionsCSV(filtered, `daily-kharcha-${period}.csv`)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => exportTransactionsExcel(filtered, `daily-kharcha-${period}.xlsx`)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            onClick={() => exportTransactionsPDF(filtered, `Kharcha 2.0 ${period.toUpperCase()} Report`)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800">
          {(['daily', 'weekly', 'monthly', 'annual', 'custom'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                period === p ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
            <span>to</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Income</p>
          <p className="font-mono text-2xl font-semibold text-teal-700 dark:text-[#14B8A6] tabular-nums mt-1">{formatINR(stats.income)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Expenses</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">{formatINR(stats.expense)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Net Savings</p>
          <p className="font-mono text-2xl font-semibold text-[#6D5DFB] tabular-nums mt-1">{formatINR(stats.savings)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Highest Spend Category</p>
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1 truncate">
            {stats.topCategory ? stats.topCategory.name : 'None'}
          </p>
          {stats.topCategory && <p className="text-xs font-mono text-slate-500 tabular-nums">{formatINR(stats.topCategory.value)}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Spending by Category
          </h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categoryRows.slice(0, 8)} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatINRCompact(Number(v))} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={92} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(Number(v))} />
                <Bar dataKey="value" name="Spent" fill="#6D5DFB" radius={[0, 6, 6, 0]} maxBarSize={24} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Payment Method Breakdown
          </h3>
          {stats.methodRows.length === 0 ? (
            <p className="text-sm text-slate-500 py-20 text-center">No expenses in this period.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.methodRows} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} isAnimationActive={false}>
                      {stats.methodRows.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2.5 text-xs">
                {stats.methodRows.map((m, i) => (
                  <li key={m.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      {m.name}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-white">{formatINR(m.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
