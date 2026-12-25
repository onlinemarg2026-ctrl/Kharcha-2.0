import React, { useState } from 'react';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import type { LoanRecord, LoanType } from '../types';
import {
  calculateEarlyRepayment,
  calculateEMI,
  calculateRemainingPrincipal,
  estimateLoanCompletionDate,
  formatDateIN,
  formatINR,
  makeId,
} from '../utils/finance';

const LOAN_TYPES: LoanType[] = [
  'Personal Loan',
  'Home Loan',
  'Car Loan',
  'Bike Loan',
  'Education Loan',
  'Other',
];

interface Props {
  loans: LoanRecord[];
  ownerId: string;
  onAddLoan: (loan: LoanRecord) => void;
  onPayEMI: (loan: LoanRecord, emiAmount: number) => void;
  onDeleteLoan: (id: string) => void;
}

export function LoansView({ loans, ownerId, onAddLoan, onPayEMI, onDeleteLoan }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [loanType, setLoanType] = useState<LoanType>('Personal Loan');
  const [principal, setPrincipal] = useState('');
  const [annualRate, setAnnualRate] = useState('9.5');
  const [tenureMonths, setTenureMonths] = useState('36');
  const [dueDay, setDueDay] = useState('5');
  const [lender, setLender] = useState('');
  const [extraByLoan, setExtraByLoan] = useState<Record<string, number>>({});

  const totalRemaining = loans.reduce((s, l) => s + calculateRemainingPrincipal(l), 0);
  const totalMonthlyEMI = loans.reduce(
    (s, l) => s + (l.paidInstallments < l.tenureMonths ? calculateEMI(l.principal, l.annualRate, l.tenureMonths).emi : 0),
    0,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(principal);
    const r = Number(annualRate);
    const t = Number(tenureMonths);
    if (!name.trim() || p <= 0 || t < 1) return;
    onAddLoan({
      id: makeId('loan'),
      ownerId,
      name: name.trim().slice(0, 100),
      loanType,
      principal: p,
      annualRate: Math.max(0, r),
      tenureMonths: Math.round(t),
      paidInstallments: 0,
      dueDay: Math.min(31, Math.max(1, Number(dueDay) || 5)),
      lender: lender.trim() || undefined,
    });
    setName('');
    setPrincipal('');
    setLender('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Loans & EMIs
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Remaining principal {formatINR(totalRemaining)} · Monthly EMI commitment {formatINR(totalMonthlyEMI)}
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add Loan
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="loan-name" className="block text-xs text-slate-500 mb-1">Loan Name *</label>
            <input id="loan-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. HDFC Home Loan" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label htmlFor="loan-type" className="block text-xs text-slate-500 mb-1">Type</label>
            <select id="loan-type" value={loanType} onChange={(e) => setLoanType(e.target.value as LoanType)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
              {LOAN_TYPES.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="loan-lender" className="block text-xs text-slate-500 mb-1">Bank / Lender</label>
            <input id="loan-lender" value={lender} onChange={(e) => setLender(e.target.value)} placeholder="e.g. SBI" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label htmlFor="loan-prin" className="block text-xs text-slate-500 mb-1">Principal (₹) *</label>
            <input id="loan-prin" type="number" required min="1" value={principal} onChange={(e) => setPrincipal(e.target.value)} placeholder="500000" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
          </div>
          <div>
            <label htmlFor="loan-rate" className="block text-xs text-slate-500 mb-1">Interest Rate (% p.a.)</label>
            <input id="loan-rate" type="number" step="0.05" min="0" value={annualRate} onChange={(e) => setAnnualRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="loan-ten" className="block text-xs text-slate-500 mb-1">Months</label>
              <input id="loan-ten" type="number" min="1" max="600" value={tenureMonths} onChange={(e) => setTenureMonths(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label htmlFor="loan-due" className="block text-xs text-slate-500 mb-1">Due Day</label>
              <input id="loan-due" type="number" min="1" max="31" value={dueDay} onChange={(e) => setDueDay(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums" />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium">Save Loan</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {loans.map((loan) => {
          const calc = calculateEMI(loan.principal, loan.annualRate, loan.tenureMonths);
          const remPrincipal = calculateRemainingPrincipal(loan);
          const pending = Math.max(0, loan.tenureMonths - loan.paidInstallments);
          const progress = Math.round((loan.paidInstallments / loan.tenureMonths) * 100);
          const extra = extraByLoan[loan.id] ?? 2000;
          const early = calculateEarlyRepayment(remPrincipal, loan.annualRate, calc.emi, extra);
          const estCompletion = estimateLoanCompletionDate(loan);

          return (
            <div key={loan.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{loan.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {loan.loanType}{loan.lender ? ` · ${loan.lender}` : ''} · {loan.annualRate}% p.a. · Due {loan.dueDay}th monthly
                  </p>
                </div>
                <button
                  onClick={() => onDeleteLoan(loan.id)}
                  aria-label={`Delete ${loan.name}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Monthly EMI</p>
                  <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">{formatINR(calc.emi)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Remaining</p>
                  <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">{formatINR(remPrincipal)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Total Interest</p>
                  <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">{formatINR(calc.totalInterest)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Est. Closure</p>
                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">{formatDateIN(estCompletion)}</p>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5 tabular-nums">
                  <span>{loan.paidInstallments} paid · {pending} pending</span>
                  <span>{progress}% repaid</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-[#14B8A6]" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Early Repayment Calculator */}
              {pending > 0 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <Calculator className="w-3.5 h-3.5 text-[#6D5DFB]" />
                      Early Repayment Simulator (+{formatINR(extra)}/mo)
                    </span>
                    <span className="font-mono text-teal-700 dark:text-[#14B8A6] tabular-nums">
                      Save {early.monthsSaved} mo · {formatINR(early.interestSaved)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25000}
                    step={500}
                    value={extra}
                    onChange={(e) => setExtraByLoan((prev) => ({ ...prev, [loan.id]: Number(e.target.value) }))}
                    aria-label={`Extra monthly payment for ${loan.name}`}
                    className="w-full accent-[#6D5DFB]"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => onPayEMI(loan, calc.emi)}
                      className="px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90"
                    >
                      Record EMI Payment ({formatINR(calc.emi)})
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
