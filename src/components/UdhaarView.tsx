import React, { useMemo, useState } from 'react';
import {
  FileText,
  MessageCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { UdhaarEntry } from '../types';
import {
  buildWhatsAppReminderURL,
  formatDateIN,
  formatINR,
  getTodayISO,
  makeId,
  summarizeUdhaar,
} from '../utils/finance';
import { exportUdhaarCustomerPDF } from '../utils/exports';

interface Props {
  entries: UdhaarEntry[];
  ownerId: string;
  onAdd: (entry: UdhaarEntry) => void;
  onRecordPayment: (entry: UdhaarEntry, payAmount: number) => void;
  onDelete: (id: string) => void;
}

export function UdhaarView({ entries, ownerId, onAdd, onRecordPayment, onDelete }: Props) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'given' | 'taken' | 'settled'>('all');
  const [showForm, setShowForm] = useState(false);

  const [personName, setPersonName] = useState('');
  const [phone, setPhone] = useState('');
  const [direction, setDirection] = useState<'given' | 'taken'>('given');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [partialInputs, setPartialInputs] = useState<Record<string, string>>({});

  const summary = useMemo(() => summarizeUdhaar(entries), [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (tab === 'settled' && e.status !== 'settled') return false;
      if ((tab === 'given' || tab === 'taken') && (e.direction !== tab || e.status === 'settled')) return false;
      if (q && !`${e.personName} ${e.phone || ''} ${e.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, search, tab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!personName.trim() || !Number.isFinite(num) || num <= 0) return;
    onAdd({
      id: makeId('udh'),
      ownerId,
      personName: personName.trim().slice(0, 100),
      phone: phone.trim().slice(0, 20) || undefined,
      direction,
      amount: num,
      settledAmount: 0,
      date: getTodayISO(),
      dueDate: dueDate || undefined,
      status: 'pending',
      notes: notes.trim().slice(0, 300) || undefined,
      payments: [],
    });
    setPersonName('');
    setPhone('');
    setAmount('');
    setDueDate('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Digital Udhaar Khata
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Track money given to friends/customers and amounts you owe others
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add Udhaar Entry
        </button>
      </div>

      {/* Clear Receivables vs Payables strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Money You Will Get (Given)</p>
          <p className="font-mono text-2xl font-semibold text-teal-700 dark:text-[#14B8A6] tabular-nums mt-1">
            {formatINR(summary.totalGiven)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Money You Owe (Taken)</p>
          <p className="font-mono text-2xl font-semibold text-rose-700 dark:text-rose-400 tabular-nums mt-1">
            {formatINR(summary.totalTaken)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Net Khata Position</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
            {formatINR(summary.netBalance)}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="u-person" className="block text-xs text-slate-500 mb-1">Person / Customer Name *</label>
              <input id="u-person" required value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="e.g. Suresh Gupta" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label htmlFor="u-phone" className="block text-xs text-slate-500 mb-1">Mobile (for WhatsApp)</label>
              <input id="u-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            </div>
            <div>
              <label htmlFor="u-dir" className="block text-xs text-slate-500 mb-1">Type</label>
              <select id="u-dir" value={direction} onChange={(e) => setDirection(e.target.value as 'given' | 'taken')} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
                <option value="given">Money Given (They owe me)</option>
                <option value="taken">Money Taken (I owe them)</option>
              </select>
            </div>
            <div>
              <label htmlFor="u-amt" className="block text-xs text-slate-500 mb-1">Amount (₹) *</label>
              <input id="u-amt" type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2000" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="u-due" className="block text-xs text-slate-500 mb-1">Repayment Date</label>
              <input id="u-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label htmlFor="u-notes" className="block text-xs text-slate-500 mb-1">Notes</label>
              <input id="u-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional note" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium">Save Entry</button>
          </div>
        </form>
      )}

      {/* Search + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800">
          {(['all', 'given', 'taken', 'settled'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                tab === k ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {k === 'given' ? 'Receivables' : k === 'taken' ? 'Payables' : k}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer..."
            aria-label="Search customer"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>
      </div>

      {/* Ledger Entries */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No udhaar records found.</p>
        ) : (
          filtered.map((entry) => {
            const pending = Math.max(0, entry.amount - entry.settledAmount);
            return (
              <div key={entry.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white">
                    {entry.personName}
                    <span className="text-xs font-normal text-slate-500 ml-2">
                      · {entry.direction === 'given' ? 'They owe you' : 'You owe them'} · {entry.status}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Date {formatDateIN(entry.date)}
                    {entry.dueDate ? ` · Due ${formatDateIN(entry.dueDate)}` : ''}
                    {entry.phone ? ` · ${entry.phone}` : ''}
                    {entry.notes ? ` · ${entry.notes}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p
                      className={`font-mono text-base font-semibold tabular-nums ${
                        entry.status === 'settled'
                          ? 'text-slate-400 line-through'
                          : entry.direction === 'given'
                            ? 'text-teal-700 dark:text-[#14B8A6]'
                            : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatINR(pending > 0 ? pending : entry.amount)}
                    </p>
                    {entry.settledAmount > 0 && pending > 0 && (
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {formatINR(entry.settledAmount)} paid of {formatINR(entry.amount)}
                      </p>
                    )}
                  </div>

                  {entry.status !== 'settled' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        max={pending}
                        placeholder="Part ₹"
                        value={partialInputs[entry.id] || ''}
                        onChange={(e) => setPartialInputs((p) => ({ ...p, [entry.id]: e.target.value }))}
                        aria-label={`Partial payment for ${entry.personName}`}
                        className="w-20 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
                      />
                      <button
                        onClick={() => {
                          const amt = Number(partialInputs[entry.id]);
                          if (amt > 0) {
                            onRecordPayment(entry, Math.min(pending, amt));
                            setPartialInputs((p) => ({ ...p, [entry.id]: '' }));
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => onRecordPayment(entry, pending)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium"
                      >
                        Settle
                      </button>
                    </div>
                  )}

                  <a
                    href={buildWhatsAppReminderURL(entry)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Send WhatsApp reminder to ${entry.personName}`}
                    className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() =>
                      exportUdhaarCustomerPDF(
                        entry.personName,
                        entries.filter((x) => x.personName === entry.personName),
                      )
                    }
                    aria-label={`Export ledger PDF for ${entry.personName}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(entry.id)}
                    aria-label={`Delete udhaar for ${entry.personName}`}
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
