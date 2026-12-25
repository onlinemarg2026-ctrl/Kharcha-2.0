import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { BillReminder, CustomReminder, LoanRecord, SavingsGoal } from '../types';
import { formatDateIN, formatINR, getTodayISO, makeId } from '../utils/finance';

interface Props {
  bills: BillReminder[];
  loans: LoanRecord[];
  goals: SavingsGoal[];
  reminders: CustomReminder[];
  onAddReminder: (r: CustomReminder) => void;
  onDeleteReminder: (id: string) => void;
}

interface CalEvent {
  id: string;
  date: string;
  label: string;
  kind: 'bill' | 'emi' | 'goal' | 'custom';
}

export function CalendarView({
  bills,
  loans,
  goals,
  reminders,
  onAddReminder,
  onDeleteReminder,
}: Props) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [frequency, setFrequency] = useState<CustomReminder['frequency']>('monthly');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const events = useMemo<CalEvent[]>(() => {
    const list: CalEvent[] = [];
    for (const b of bills) {
      if (b.dueDate.startsWith(monthStr)) {
        list.push({ id: b.id, date: b.dueDate, label: `${b.name} (${formatINR(b.amount)})`, kind: 'bill' });
      }
    }
    for (const l of loans) {
      const day = String(Math.min(l.dueDay, daysInMonth)).padStart(2, '0');
      list.push({ id: l.id, date: `${monthStr}-${day}`, label: `${l.name} EMI`, kind: 'emi' });
    }
    for (const g of goals) {
      if (g.targetDate.startsWith(monthStr)) {
        list.push({ id: g.id, date: g.targetDate, label: `Goal: ${g.title}`, kind: 'goal' });
      }
    }
    for (const r of reminders) {
      if (r.frequency === 'monthly' || r.date.startsWith(monthStr)) {
        const day = r.date.slice(8, 10);
        list.push({ id: r.id, date: `${monthStr}-${day}`, label: r.title, kind: 'custom' });
      }
    }
    return list;
  }, [bills, loans, goals, reminders, monthStr, daysInMonth]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReminder({ id: makeId('rem'), title: title.trim(), date, frequency });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Financial Calendar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Bills, EMI due dates, goal milestones, and custom reminders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-[140px] text-center font-display text-sm font-semibold">
            {cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Add Custom Reminder */}
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="rem-title" className="block text-xs text-slate-500 mb-1">Custom Reminder</label>
          <input id="rem-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Mutual Fund SIP Debit" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label htmlFor="rem-date" className="block text-xs text-slate-500 mb-1">Date</label>
          <input id="rem-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <select value={frequency} onChange={(e) => setFrequency(e.target.value as CustomReminder['frequency'])} aria-label="Reminder frequency" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="once">Once</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
        <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>

      {/* Calendar Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 text-center text-xs font-medium text-slate-500 py-2.5">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[84px] bg-slate-50/40 dark:bg-slate-950/30" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const iso = `${monthStr}-${String(dayNum).padStart(2, '0')}`;
            const dayEvents = events.filter((e) => e.date === iso);
            const isToday = iso === getTodayISO();
            return (
              <div key={iso} className="min-h-[84px] p-1.5 sm:p-2 space-y-1">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs tabular-nums ${
                    isToday ? 'bg-[#6D5DFB] text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {dayNum}
                </span>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 2).map((ev) => (
                    <p
                      key={ev.id}
                      className={`text-[10px] leading-tight truncate ${
                        ev.kind === 'bill'
                          ? 'text-rose-700 dark:text-rose-400'
                          : ev.kind === 'emi'
                            ? 'text-[#6D5DFB]'
                            : ev.kind === 'goal'
                              ? 'text-teal-700 dark:text-[#14B8A6]'
                              : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      · {ev.label}
                    </p>
                  ))}
                  {dayEvents.length > 2 && (
                    <p className="text-[10px] text-slate-400">+{dayEvents.length - 2} more</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom reminders list */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Saved Custom Reminders
        </h3>
        {reminders.length === 0 ? (
          <p className="text-sm text-slate-500">No custom reminders yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {reminders.map((r) => (
              <li key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{r.title}</p>
                  <p className="text-xs text-slate-500">{formatDateIN(r.date)} · {r.frequency}</p>
                </div>
                <button onClick={() => onDeleteReminder(r.id)} aria-label={`Delete reminder ${r.title}`} className="p-1.5 text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
