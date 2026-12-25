import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { SavingsGoal } from '../types';
import { formatDateIN, formatINR, makeId } from '../utils/finance';

const GOAL_PRESETS = [
  'Emergency Fund',
  'Mobile Purchase',
  'Bike / Car',
  'Travel',
  'Education',
  'House Purchase',
  'Custom',
];

interface Props {
  goals: SavingsGoal[];
  ownerId: string;
  onAddGoal: (goal: SavingsGoal) => void;
  onContribute: (goal: SavingsGoal, amount: number) => void;
  onDeleteGoal: (id: string) => void;
}

export function GoalsView({ goals, ownerId, onAddGoal, onContribute, onDeleteGoal }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(GOAL_PRESETS[0]);
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('2027-06-30');
  const [color, setColor] = useState('#14B8A6');
  const [depositInputs, setDepositInputs] = useState<Record<string, string>>({});

  const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const tgt = Number(targetAmount);
    if (!title.trim() || tgt <= 0) return;
    onAddGoal({
      id: makeId('goal'),
      ownerId,
      title: title.trim().slice(0, 100),
      category,
      targetAmount: tgt,
      savedAmount: Math.max(0, Number(savedAmount) || 0),
      targetDate,
      color,
    });
    setTitle('');
    setTargetAmount('');
    setSavedAmount('0');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Savings & Financial Goals
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {formatINR(totalSaved)} saved toward {formatINR(totalTarget)} across {goals.length} goals
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="g-title" className="block text-xs text-slate-500 mb-1">Goal Title *</label>
            <input id="g-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. House Down Payment" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label htmlFor="g-cat" className="block text-xs text-slate-500 mb-1">Category</label>
            <select id="g-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
              {GOAL_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="g-tgt" className="block text-xs text-slate-500 mb-1">Target Amount (₹) *</label>
            <input id="g-tgt" type="number" required min="1" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="100000" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
          </div>
          <div>
            <label htmlFor="g-saved" className="block text-xs text-slate-500 mb-1">Initial Savings (₹)</label>
            <input id="g-saved" type="number" min="0" value={savedAmount} onChange={(e) => setSavedAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
          </div>
          <div>
            <label htmlFor="g-date" className="block text-xs text-slate-500 mb-1">Target Date</label>
            <input id="g-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div className="flex items-end gap-3">
            <div>
              <label htmlFor="g-color" className="block text-xs text-slate-500 mb-1">Color</label>
              <input id="g-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 rounded-lg border border-slate-200" />
            </div>
            <button type="submit" className="flex-1 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium">Create Goal</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
          const rem = Math.max(0, g.targetAmount - g.savedAmount);
          const done = rem === 0;
          return (
            <div key={g.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">{g.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{g.category} · Target {formatDateIN(g.targetDate)}</p>
                  </div>
                  <button onClick={() => onDeleteGoal(g.id)} aria-label={`Delete ${g.title}`} className="p-1 text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5 tabular-nums">
                    <span className="font-mono text-xl font-semibold text-slate-900 dark:text-white">{formatINR(g.savedAmount)}</span>
                    <span className="text-xs text-slate-500">of {formatINR(g.targetAmount)} ({pct}%)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: g.color || '#14B8A6' }} />
                  </div>
                </div>
              </div>

              {done ? (
                <p className="text-xs font-medium text-teal-700 dark:text-[#14B8A6] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Goal reached
                </p>
              ) : (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 tabular-nums">{formatINR(rem)} remaining</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      placeholder="Add ₹"
                      value={depositInputs[g.id] || ''}
                      onChange={(e) => setDepositInputs((p) => ({ ...p, [g.id]: e.target.value }))}
                      aria-label={`Add savings to ${g.title}`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
                    />
                    <button
                      onClick={() => {
                        const amt = Number(depositInputs[g.id]);
                        if (amt > 0) {
                          onContribute(g, amt);
                          setDepositInputs((p) => ({ ...p, [g.id]: '' }));
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
