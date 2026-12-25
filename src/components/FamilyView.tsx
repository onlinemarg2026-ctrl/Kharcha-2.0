import React, { useState } from 'react';
import { Copy, Check, Plus, Users } from 'lucide-react';
import type { FamilyGroup } from '../types';
import { calculateFamilySettlements, formatDateIN, formatINR, getTodayISO, makeId } from '../utils/finance';

interface Props {
  group: FamilyGroup;
  currentUid: string;
  currentName: string;
  onUpdateGroup: (next: FamilyGroup) => void;
}

export function FamilyView({ group, currentUid, currentName, onUpdateGroup }: Props) {
  const [copied, setCopied] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCat, setExpCat] = useState('Grocery');

  const totalSpent = group.expenses.reduce((s, e) => s + e.amount, 0);
  const settlements = calculateFamilySettlements(group.members, group.expenses);
  const pct = Math.min(100, Math.round((totalSpent / Math.max(1, group.monthlyBudget)) * 100));

  const copyCode = () => {
    void navigator.clipboard?.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const uid = makeId('mem');
    onUpdateGroup({
      ...group,
      memberUids: [...group.memberUids, uid],
      members: [...group.members, { uid, name: memberName.trim().slice(0, 60), role: 'member' }],
    });
    setMemberName('');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmt);
    if (!expTitle.trim() || num <= 0) return;
    onUpdateGroup({
      ...group,
      expenses: [
        {
          id: makeId('fe'),
          groupId: group.id,
          paidByUid: currentUid,
          paidByName: currentName,
          title: expTitle.trim(),
          category: expCat,
          amount: num,
          date: getTodayISO(),
        },
        ...group.expenses,
      ],
    });
    setExpTitle('');
    setExpAmt('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            {group.name}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {group.members.length} members · Shared budget {formatINR(group.monthlyBudget)} · Spent {formatINR(totalSpent)} ({pct}%)
          </p>
        </div>
        <button
          onClick={copyCode}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-medium"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
          Invite: {group.inviteCode}
        </button>
      </div>

      {/* Budget Progress */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">Household Budget Utilization</span>
          <span className="font-mono font-semibold tabular-nums">{formatINR(Math.max(0, group.monthlyBudget - totalSpent))} left</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div className={`h-full rounded-full ${pct > 100 ? 'bg-rose-600' : 'bg-[#6D5DFB]'}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-slate-500">Private personal transactions remain strictly isolated and are never shared with family members.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Members & Settlements */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6D5DFB]" />
            <h3 className="font-display text-base font-semibold">Members & Settlements</h3>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {settlements.map((s) => (
              <li key={s.uid} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{s.name}</p>
                  <p className="text-xs text-slate-500 tabular-nums">Paid {formatINR(s.paid)} · Share {formatINR(s.share)}</p>
                </div>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    s.net >= 0 ? 'text-teal-700 dark:text-[#14B8A6]' : 'text-rose-600'
                  }`}
                >
                  {s.net >= 0 ? `Gets ${formatINR(s.net)}` : `Owes ${formatINR(Math.abs(s.net))}`}
                </span>
              </li>
            ))}
          </ul>
          <form onSubmit={handleAddMember} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Add family member name"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-3 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium">Add</button>
          </form>
        </div>

        {/* Shared Expenses */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold">Shared Household Expenses</h3>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Expense title" className="sm:col-span-5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <input required type="number" min="1" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="₹" className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums" />
            <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="sm:col-span-3 px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <option value="Grocery">Grocery</option>
              <option value="Rent">Rent</option>
              <option value="Electricity">Electricity</option>
              <option value="Internet">Internet</option>
              <option value="Medical">Medical</option>
              <option value="Other">Other</option>
            </select>
            <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#14B8A6] text-white text-xs font-medium">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {group.expenses.map((e) => (
              <li key={e.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{e.title}</p>
                  <p className="text-xs text-slate-500">{e.paidByName} · {e.category} · {formatDateIN(e.date)}</p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{formatINR(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
