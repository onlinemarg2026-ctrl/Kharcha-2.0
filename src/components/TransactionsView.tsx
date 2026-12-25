import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Tag,
} from 'lucide-react';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type CustomCategory,
  type Language,
  type Transaction,
  type TransactionType,
} from '../types';
import { formatDateIN, formatINR, makeId } from '../utils/finance';
import {
  exportTransactionsCSV,
  exportTransactionsExcel,
  exportTransactionsPDF,
} from '../utils/exports';
import { t } from '../utils/i18n';

interface Props {
  mode: 'expense' | 'income';
  transactions: Transaction[];
  customCategories: CustomCategory[];
  ownerId: string;
  language: Language;
  onAdd: (type: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onAddCategory: (cat: CustomCategory) => void;
}

export function TransactionsView({
  mode,
  transactions,
  customCategories,
  ownerId,
  language,
  onAdd,
  onEdit,
  onDelete,
  onAddCategory,
}: Props) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#6D5DFB');
  const [showCatForm, setShowCatForm] = useState(false);

  const typeList = useMemo(
    () =>
      transactions.filter((tx) =>
        mode === 'income' ? tx.type === 'income' : tx.type === 'expense' || tx.type === 'transfer',
      ),
    [transactions, mode],
  );

  const categories = useMemo(() => {
    const base = mode === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
    const custom = customCategories.filter((c) => c.type === mode).map((c) => c.name);
    return Array.from(new Set([...base, ...custom]));
  }, [mode, customCategories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount ? Number(minAmount) : 0;
    const rows = typeList.filter((tx) => {
      if (categoryFilter !== 'All' && tx.category !== categoryFilter) return false;
      if (methodFilter !== 'All' && tx.paymentMethod !== methodFilter) return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      if (minVal > 0 && tx.amount < minVal) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.notes || ''} ${tx.upiRef || ''} ${tx.paymentMethod} ${(tx.tags || []).join(' ')} ${tx.amount}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return rows.sort((a, b) => {
      if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amount_desc') return b.amount - a.amount;
      if (sortBy === 'amount_asc') return a.amount - b.amount;
      return b.date.localeCompare(a.date);
    });
  }, [typeList, search, categoryFilter, methodFilter, fromDate, toDate, minAmount, sortBy]);

  const totalSum = filtered.reduce((acc, tx) => acc + tx.amount, 0);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCatName.trim().slice(0, 40);
    if (!clean) return;
    onAddCategory({
      id: makeId('cat'),
      ownerId,
      name: clean,
      type: mode,
      color: newCatColor,
    });
    setNewCatName('');
    setShowCatForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            {mode === 'income' ? t(language, 'income') : t(language, 'expenses')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {filtered.length} entries · Total {formatINR(totalSum)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCatForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#6D5DFB]"
          >
            <Tag className="w-3.5 h-3.5" /> Custom Category
          </button>
          <button
            onClick={() => onAdd(mode)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            {mode === 'income' ? t(language, 'addIncome') : t(language, 'addExpense')}
          </button>
        </div>
      </div>

      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="new-cat-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Category Name
            </label>
            <input
              id="new-cat-name"
              type="text"
              required
              maxLength={40}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder={mode === 'income' ? 'e.g. Bonus' : 'e.g. Pet Care'}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-cat-color" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Color
            </label>
            <input
              id="new-cat-color"
              type="color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="h-9 w-12 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium"
          >
            Add
          </button>
        </form>
      )}

      {/* Search, Filters & Export Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              aria-label="Search transactions"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            aria-label="Filter by payment method"
            className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="All">All Methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort transactions"
            className="md:col-span-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="number"
              min="0"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum amount"
              className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
            />
            {(search || categoryFilter !== 'All' || methodFilter !== 'All' || fromDate || toDate || minAmount) && (
              <button
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('All');
                  setMethodFilter('All');
                  setFromDate('');
                  setToDate('');
                  setMinAmount('');
                }}
                className="text-[#6D5DFB] font-medium hover:underline px-1"
              >
                Reset
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportTransactionsCSV(filtered)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={() => exportTransactionsExcel(filtered)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              onClick={() =>
                exportTransactionsPDF(filtered, mode === 'income' ? 'Kharcha 2.0 Income Report' : 'Kharcha 2.0 Expense Report')
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-500 mb-4">{t(language, 'emptyTransactions')}</p>
            <button
              onClick={() => onAdd(mode)}
              className="px-4 py-2 rounded-xl bg-[#172554] text-white text-sm font-medium"
            >
              {t(language, 'logFirstEntry')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/70 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {formatDateIN(tx.date)}
                      {tx.time ? ` · ${tx.time}` : ''}
                    </td>
                    <td className="px-5 py-3.5 min-w-[200px]">
                      <p className="font-medium text-slate-900 dark:text-white">{tx.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-sm">
                        {[
                          tx.notes,
                          tx.upiRef ? `Ref: ${tx.upiRef}` : '',
                          tx.isRecurring ? `Recurring (${tx.recurringFrequency})` : '',
                          tx.splitCount && tx.splitCount > 1 ? `Split ${tx.splitCount}x` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '-'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-700 dark:text-slate-300">
                      {tx.category}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`px-5 py-3.5 whitespace-nowrap text-right font-mono font-semibold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-teal-700 dark:text-[#14B8A6]'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <button
                        onClick={() => onEdit(tx)}
                        aria-label={`Edit ${tx.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 mr-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDelete(tx)}
                        aria-label={`Delete ${tx.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
