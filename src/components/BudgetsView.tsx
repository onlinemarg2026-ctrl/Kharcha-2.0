import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  type CategoryBudget,
  type Transaction,
  type UserPreferences,
} from '../types';
import {
  evaluateBudget,
  formatINR,
  formatINRCompact,
  getCurrentMonthPrefix,
  makeId,
} from '../utils/finance';

interface Props {
  transactions: Transaction[];
  budgets: CategoryBudget[];
  preferences: UserPreferences;
  ownerId: string;
  onUpdateLimits: (patch: Partial<UserPreferences>) => void;
  onUpsertBudget: (budget: CategoryBudget, isNew: boolean) => void;
  onDeleteBudget: (id: string) => void;
}

export function BudgetsView({
  transactions,
  budgets,
  preferences,
  ownerId,
  onUpdateLimits,
  onUpsertBudget,
  onDeleteBudget,
}: Props) {
  const [monthlyInput, setMonthlyInput] = useState(String(preferences.monthlyBudget));
  const [dailyInput, setDailyInput] = useState(String(preferences.dailyLimit));
  const [weeklyInput, setWeeklyInput] = useState(String(preferences.weeklyLimit));

  const [newCategory, setNewCategory] = useState('Food');
  const [newLimit, setNewLimit] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const curMonth = getCurrentMonthPrefix();
  const prevDate = new Date();
  prevDate.setMonth(prevDate.getMonth() - 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const { curSpentTotal, prevSpentTotal, spentByCat, recommendedTotal } = useMemo(() => {
    let cur = 0;
    let prev = 0;
    const byCat: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      if (tx.date.startsWith(curMonth)) {
        cur += tx.amount;
        byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
      } else if (tx.date.startsWith(prevMonth)) {
        prev += tx.amount;
      }
    }
    const avg = prev > 0 ? Math.round((cur + prev) / 2) : cur;
    return {
      curSpentTotal: cur,
      prevSpentTotal: prev,
      spentByCat: byCat,
      recommendedTotal: Math.max(5000, Math.round((avg * 1.1) / 500) * 500),
    };
  }, [transactions, curMonth, prevMonth]);

  const overall = evaluateBudget(curSpentTotal, preferences.monthlyBudget);

  const chartData = budgets.map((b) => ({
    category: b.category,
    Budget: b.limit,
    Spent: spentByCat[b.category] || 0,
  }));

  const handleSaveGlobalLimits = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateLimits({
      monthlyBudget: Math.max(0, Number(monthlyInput) || 0),
      dailyLimit: Math.max(0, Number(dailyInput) || 0),
      weeklyLimit: Math.max(0, Number(weeklyInput) || 0),
    });
  };

  const handleAddCategoryBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const limitVal = Number(newLimit);
    if (!Number.isFinite(limitVal) || limitVal <= 0) return;
    const existing = budgets.find((b) => b.category === newCategory);
    onUpsertBudget(
      {
        id: existing?.id || makeId('bg'),
        ownerId,
        category: newCategory,
        limit: limitVal,
        period: 'monthly',
        autoReset: true,
      },
      !existing,
    );
    setNewLimit('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Monthly Budgets
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Spent {formatINR(curSpentTotal)} of {formatINR(preferences.monthlyBudget)} · Previous month {formatINR(prevSpentTotal)}
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Set Category Budget
        </button>
      </div>

      {/* Overall Progress & Overspending Warning */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Monthly Utilization</p>
            <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
              {formatINR(overall.remaining)} <span className="text-sm font-sans font-normal text-slate-500">{overall.remaining < 0 ? 'over budget' : 'remaining'}</span>
            </p>
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">
            {overall.percentUsed}% used · Suggested limit: {formatINR(recommendedTotal)}
          </p>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              overall.status === 'over'
                ? 'bg-rose-600'
                : overall.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-[#14B8A6]'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, overall.percentUsed))}%` }}
          />
        </div>

        {overall.status !== 'safe' && (
          <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 rounded-xl">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {overall.status === 'over'
                ? `You have exceeded your monthly budget by ${formatINR(Math.abs(overall.remaining))}. Review discretionary categories below.`
                : `You have used ${overall.percentUsed}% of your monthly budget. Pace upcoming spending carefully.`}
            </span>
          </div>
        )}

        <form onSubmit={handleSaveGlobalLimits} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 items-end">
          <div>
            <label htmlFor="lim-monthly" className="block text-xs text-slate-500 mb-1">Monthly Budget (₹)</label>
            <input
              id="lim-monthly"
              type="number"
              min="0"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="lim-weekly" className="block text-xs text-slate-500 mb-1">Weekly Limit (₹)</label>
            <input
              id="lim-weekly"
              type="number"
              min="0"
              value={weeklyInput}
              onChange={(e) => setWeeklyInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="lim-daily" className="block text-xs text-slate-500 mb-1">Daily Limit (₹)</label>
            <input
              id="lim-daily"
              type="number"
              min="0"
              value={dailyInput}
              onChange={(e) => setDailyInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium hover:bg-teal-600 transition-colors"
          >
            Update Limits
          </button>
        </form>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddCategoryBudget}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-end gap-3"
        >
          <div className="min-w-[180px] flex-1">
            <label htmlFor="bg-cat" className="block text-xs text-slate-500 mb-1">Category</label>
            <select
              id="bg-cat"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="w-44">
            <label htmlFor="bg-amt" className="block text-xs text-slate-500 mb-1">Monthly Limit (₹)</label>
            <input
              id="bg-amt"
              type="number"
              min="1"
              required
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
              placeholder="5000"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium">
            Save Budget
          </button>
        </form>
      )}

      {/* Category Budgets Grid & Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          {budgets.map((b) => {
            const spent = spentByCat[b.category] || 0;
            const evalRes = evaluateBudget(spent, b.limit);
            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm text-slate-900 dark:text-white">{b.category}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Spent {formatINR(spent)} of {formatINR(b.limit)} · {evalRes.percentUsed}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        evalRes.status === 'over'
                          ? 'text-rose-600'
                          : evalRes.status === 'warning'
                            ? 'text-amber-600'
                            : 'text-teal-700 dark:text-[#14B8A6]'
                      }`}
                    >
                      {evalRes.remaining < 0 ? `Over ${formatINR(Math.abs(evalRes.remaining))}` : `Left ${formatINR(evalRes.remaining)}`}
                    </span>
                    <button
                      onClick={() => onDeleteBudget(b.id)}
                      aria-label={`Remove ${b.category} budget`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      evalRes.status === 'over'
                        ? 'bg-rose-600'
                        : evalRes.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-[#6D5DFB]'
                    }`}
                    style={{ width: `${Math.min(100, evalRes.percentUsed)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Budget vs Actual Spending
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="category" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(Number(v))} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={52} />
                <Tooltip formatter={(v) => formatINR(Number(v))} />
                <Bar dataKey="Budget" fill="#CBD5E1" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                <Bar dataKey="Spent" fill="#6D5DFB" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
