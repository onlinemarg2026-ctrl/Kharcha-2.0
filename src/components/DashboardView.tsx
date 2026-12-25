import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Lightbulb,
  Loader2,
  Pencil,
  Trash2,
  TrendingUp,
} from 'lucide-react';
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
import type {
  AIInsightResponse,
  AppSection,
  BillReminder,
  Language,
  Transaction,
  UdhaarEntry,
  UserPreferences,
} from '../types';
import {
  computeFinancialSummary,
  daysUntil,
  formatDateIN,
  formatINR,
  formatINRCompact,
} from '../utils/finance';
import { t } from '../utils/i18n';

const CHART_COLORS = ['#172554', '#6D5DFB', '#14B8A6', '#F59E0B', '#EC4899', '#64748B'];

interface Props {
  transactions: Transaction[];
  bills: BillReminder[];
  udhaar: UdhaarEntry[];
  preferences: UserPreferences;
  language: Language;
  onNavigate: (section: AppSection) => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
  onQuickAdd: (type: 'expense' | 'income') => void;
}

export function DashboardView({
  transactions,
  bills,
  udhaar,
  preferences,
  language,
  onNavigate,
  onEditTx,
  onDeleteTx,
  onQuickAdd,
}: Props) {
  const [insights, setInsights] = useState<AIInsightResponse | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  const summary = useMemo(
    () => computeFinancialSummary(transactions, bills, udhaar, preferences.monthlyBudget),
    [transactions, bills, udhaar, preferences.monthlyBudget],
  );

  // Build 4-month Income vs Expense comparison
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { label: string; income: number; expense: number }>();
    const now = new Date();
    for (let i = 3; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      map.set(key, { label, income: 0, expense: 0 });
    }
    for (const tx of transactions) {
      const key = tx.date.slice(0, 7);
      const row = map.get(key);
      if (!row) continue;
      if (tx.type === 'income') row.income += tx.amount;
      if (tx.type === 'expense') row.expense += tx.amount;
    }
    return Array.from(map.values());
  }, [transactions]);

  const categorySeries = summary.topCategories.slice(0, 6);
  const upcomingUnpaid = useMemo(
    () =>
      bills
        .filter((b) => b.status === 'unpaid')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [bills],
  );
  const recentTx = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7),
    [transactions],
  );

  const handleAnalyze = async () => {
    setInsightsError('');
    setInsightsLoading(true);
    try {
      const recurringCandidates = Array.from(
        new Set(transactions.filter((tx) => tx.isRecurring).map((tx) => tx.title)),
      );
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          summary: {
            totalIncome: summary.monthIncome,
            totalExpenses: summary.monthExpenses,
            monthlyBudget: preferences.monthlyBudget,
            topCategories: categorySeries,
            upcomingBillsTotal: summary.upcomingBillsTotal,
            udhaarReceivable: summary.udhaar.totalGiven,
            udhaarPayable: summary.udhaar.totalTaken,
            transactionCount: transactions.length,
            recurringCandidates,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to generate insights.');
      setInsights(data as AIInsightResponse);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'Unable to generate insights right now.');
    } finally {
      setInsightsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Net Balance Card with Navy-Purple-Teal Artwork */}
      <section className="relative overflow-hidden rounded-2xl bg-[#172554] text-white">
        <img
          src="/src/assets/images/balance_card_texture_1798208428447.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#172554]/90 via-[#172554]/65 to-[#172554]/40" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-indigo-100/90 tracking-wide">
              {t(language, 'totalBalance')} · {t(language, 'dailySummary')}: {formatINR(summary.todayExpense)} spent
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
              {formatINR(summary.totalBalance)}
            </h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-[#14B8A6]" />
                <span className="text-indigo-100/80">{t(language, 'totalIncome')}</span>
                <span className="font-mono font-medium tabular-nums">{formatINR(summary.monthIncome)}</span>
              </div>
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-rose-300" />
                <span className="text-indigo-100/80">{t(language, 'totalExpenses')}</span>
                <span className="font-mono font-medium tabular-nums">{formatINR(summary.monthExpenses)}</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-200" />
                <span className="text-indigo-100/80">{t(language, 'monthlySavings')}</span>
                <span className="font-mono font-medium tabular-nums">{formatINR(summary.monthlySavings)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onQuickAdd('expense')}
              className="px-4 py-2.5 rounded-xl bg-white text-[#172554] text-sm font-medium hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0"
            >
              + {t(language, 'addExpense')}
            </button>
            <button
              onClick={() => onQuickAdd('income')}
              className="px-4 py-2.5 rounded-xl bg-[#6D5DFB] text-white text-sm font-medium hover:bg-[#5c4ee8] transition-colors whitespace-nowrap shrink-0"
            >
              + {t(language, 'addIncome')}
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Key Operational Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('budgets')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-[#6D5DFB]/60 transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'availableBudget')}</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {formatINR(summary.budget.remaining)}
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                summary.budget.status === 'over'
                  ? 'bg-rose-600'
                  : summary.budget.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-[#14B8A6]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, summary.budget.percentUsed))}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.budget.percentUsed}% of {formatINR(preferences.monthlyBudget)} used
          </p>
        </button>

        <button
          onClick={() => onNavigate('bills')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-[#6D5DFB]/60 transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'upcomingBills')}</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {formatINR(summary.upcomingBillsTotal)}
          </p>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            {summary.unpaidBillsCount} unpaid
            {summary.overdueBillsCount > 0 ? ` · ${summary.overdueBillsCount} overdue` : ' · On track'}
          </p>
        </button>

        <button
          onClick={() => onNavigate('udhaar')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-[#6D5DFB]/60 transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'udhaarGiven')}</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-teal-700 dark:text-[#14B8A6] tabular-nums">
            {formatINR(summary.udhaar.totalGiven)}
          </p>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            You will receive · {summary.udhaar.pendingCount} active
          </p>
        </button>

        <button
          onClick={() => onNavigate('udhaar')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-[#6D5DFB]/60 transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'udhaarTaken')}</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
            {formatINR(summary.udhaar.totalTaken)}
          </p>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            You need to pay · Net {formatINR(summary.udhaar.netBalance)}
          </p>
        </button>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t(language, 'incomeVsExpense')}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Last 4 months</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(Number(v))}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#14B8A6" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                <Bar dataKey="expense" name="Expenses" fill="#6D5DFB" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t(language, 'monthlyExpenseChart')}
            </h3>
            <button
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-[#6D5DFB] hover:underline"
            >
              Full Report
            </button>
          </div>
          {categorySeries.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
              Add expenses to view breakdown
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 flex-1">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySeries}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {categorySeries.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2.5 text-xs">
                {categorySeries.map((c, idx) => (
                  <li key={c.category} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{c.category}</span>
                    </span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {formatINR(c.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Recent Transactions + Upcoming Bills */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t(language, 'recentTransactions')}
            </h3>
            <button
              onClick={() => onNavigate('expenses')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6D5DFB] hover:underline"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500 mb-3">{t(language, 'emptyTransactions')}</p>
              <button
                onClick={() => onQuickAdd('expense')}
                className="px-4 py-2 rounded-xl bg-[#172554] text-white text-sm font-medium"
              >
                {t(language, 'logFirstEntry')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTx.map((tx) => (
                <div
                  key={tx.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{tx.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {tx.category} · {tx.paymentMethod} · {formatDateIN(tx.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-teal-700 dark:text-[#14B8A6]'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </span>
                    <button
                      onClick={() => onEditTx(tx)}
                      aria-label={`Edit ${tx.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteTx(tx)}
                      aria-label={`Delete ${tx.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Upcoming Bills */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t(language, 'pendingPayments')}
              </h3>
              <button
                onClick={() => onNavigate('bills')}
                className="text-xs font-medium text-[#6D5DFB] hover:underline"
              >
                Manage
              </button>
            </div>
            {upcomingUnpaid.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">All bills are settled for now.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingUnpaid.map((bill) => {
                  const dLeft = daysUntil(bill.dueDate);
                  return (
                    <li key={bill.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{bill.name}</p>
                        <p
                          className={`text-xs mt-0.5 flex items-center gap-1 ${
                            dLeft < 0
                              ? 'text-rose-600'
                              : dLeft <= 3
                                ? 'text-amber-600'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <CalendarClock className="w-3 h-3" />
                          {dLeft < 0
                            ? `${Math.abs(dLeft)}d overdue`
                            : dLeft === 0
                              ? 'Due today'
                              : `Due ${formatDateIN(bill.dueDate)}`}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatINR(bill.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Smart Spending Insights */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#6D5DFB]" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t(language, 'smartInsights')}
                </h3>
              </div>
              <button
                onClick={handleAnalyze}
                disabled={insightsLoading}
                className="px-3 py-1.5 rounded-lg bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
              >
                {insightsLoading ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" /> Analyzing
                  </span>
                ) : (
                  t(language, 'generateInsights')
                )}
              </button>
            </div>

            {insightsError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{insightsError}</p>
            )}

            {!insights && !insightsError && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Get spending patterns, overspending risk, and savings estimates generated from this month&apos;s entries.
              </p>
            )}

            {insights && (
              <div className="space-y-3 pt-1">
                <p className="text-sm font-medium text-slate-900 dark:text-white">{insights.headline}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Risk level: <span className="font-medium capitalize text-slate-900 dark:text-white">{insights.overspendingRisk}</span> · Est. monthly saving potential:{' '}
                  <span className="font-mono font-medium text-teal-700 dark:text-[#14B8A6] tabular-nums">
                    {formatINR(insights.estimatedMonthlySavingPotential)}
                  </span>
                </p>
                <ul className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-2">
                  {insights.insights.slice(0, 4).map((item, i) => (
                    <li key={i} className="text-xs space-y-0.5">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{item.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
              {t(language, 'insightsDisclaimer')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
