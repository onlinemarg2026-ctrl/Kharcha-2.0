import React, { useMemo, useState } from 'react';
import { Bell, CalendarClock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { BILL_TYPES, type BillReminder } from '../types';
import { daysUntil, formatDateIN, formatINR, getTodayISO, makeId } from '../utils/finance';

interface Props {
  bills: BillReminder[];
  ownerId: string;
  onAddBill: (bill: BillReminder) => void;
  onMarkPaid: (bill: BillReminder) => void;
  onDeleteBill: (id: string) => void;
}

export function BillsView({ bills, ownerId, onAddBill, onMarkPaid, onDeleteBill }: Props) {
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(BILL_TYPES[0]);
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [frequency, setFrequency] = useState<BillReminder['frequency']>('monthly');
  const [reminderDays, setReminderDays] = useState<number[]>([7, 3, 1, 0]);
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const base = filter === 'all' ? bills : bills.filter((b) => b.status === filter);
    return [...base].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [bills, filter]);

  const unpaidTotal = bills.filter((b) => b.status === 'unpaid').reduce((s, b) => s + b.amount, 0);
  const overdueCount = bills.filter((b) => b.status === 'unpaid' && daysUntil(b.dueDate) < 0).length;

  const toggleDay = (d: number) => {
    setReminderDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddBill({
      id: makeId('bill'),
      ownerId,
      name: name.trim().slice(0, 100),
      category,
      amount: num,
      dueDate,
      frequency,
      status: 'unpaid',
      reminderDays,
      notes: notes.trim().slice(0, 300) || undefined,
      history: [],
    });
    setName('');
    setAmount('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Bill Reminders
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Unpaid total {formatINR(unpaidTotal)} · {overdueCount} overdue
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add Bill
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="bill-name" className="block text-xs text-slate-500 mb-1">Bill Name *</label>
              <input
                id="bill-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tata Power Electricity"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bill-cat" className="block text-xs text-slate-500 mb-1">Bill Type</label>
              <select
                id="bill-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {BILL_TYPES.map((bt) => (
                  <option key={bt} value={bt}>{bt}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bill-amt" className="block text-xs text-slate-500 mb-1">Amount (₹) *</label>
              <input
                id="bill-amt"
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="bill-due" className="block text-xs text-slate-500 mb-1">Due Date</label>
              <input
                id="bill-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1 font-medium">
                <Bell className="w-3.5 h-3.5" /> Alert schedule:
              </span>
              {[7, 3, 1, 0].map((d) => (
                <label key={d} className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reminderDays.includes(d)}
                    onChange={() => toggleDay(d)}
                    className="rounded border-slate-300 text-[#6D5DFB]"
                  />
                  {d === 0 ? 'On due date' : `${d}d before`}
                </label>
              ))}
            </div>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as BillReminder['frequency'])}
              aria-label="Bill frequency"
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="once">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium">
              Save Bill
            </button>
          </div>
        </form>
      )}

      {/* Segmented Status Filter */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800">
        {(['all', 'unpaid', 'paid'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
              filter === tab
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No bills in this view.</p>
        ) : (
          filtered.map((bill) => {
            const dLeft = daysUntil(bill.dueDate);
            const isOverdue = bill.status === 'unpaid' && dLeft < 0;
            return (
              <div key={bill.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white">{bill.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {bill.category} · {bill.frequency} · Due {formatDateIN(bill.dueDate)}
                    {bill.reminderDays?.length ? ` · Alerts: ${bill.reminderDays.map((d) => (d === 0 ? 'due day' : `${d}d`)).join('/')}` : ''}
                  </p>
                  {bill.status === 'unpaid' ? (
                    <p className={`text-xs inline-flex items-center gap-1 ${isOverdue ? 'text-rose-600 font-medium' : dLeft <= 3 ? 'text-amber-600 font-medium' : 'text-slate-500'}`}>
                      <CalendarClock className="w-3.5 h-3.5" />
                      {isOverdue ? `${Math.abs(dLeft)} days overdue` : dLeft === 0 ? 'Due today' : `${dLeft} days left`}
                    </p>
                  ) : (
                    <p className="text-xs inline-flex items-center gap-1 text-teal-700 dark:text-[#14B8A6]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Paid {bill.paidDate ? `on ${formatDateIN(bill.paidDate)}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(bill.amount)}
                  </span>
                  {bill.status === 'unpaid' && (
                    <button
                      onClick={() => onMarkPaid(bill)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90 whitespace-nowrap"
                    >
                      Mark Paid
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteBill(bill.id)}
                    aria-label={`Delete ${bill.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
