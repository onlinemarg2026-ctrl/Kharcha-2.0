import type {
  BillReminder,
  FamilyExpense,
  FamilyMember,
  LoanRecord,
  Transaction,
  UdhaarEntry,
} from '../types';

export function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  return formatINR(amount);
}

export function formatDateIN(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  return `${d}-${m}-${y}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthPrefix(refDate?: string): string {
  return (refDate || getTodayISO()).slice(0, 7);
}

export function daysUntil(isoDate: string, fromIso = getTodayISO()): number {
  const target = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  const base = new Date(`${fromIso.slice(0, 10)}T00:00:00`);
  return Math.round((target.getTime() - base.getTime()) / (1000 * 60 * 60 * 24));
}

export function calculateEMI(principal: number, annualRate: number, tenureMonths: number): {
  emi: number;
  totalPayment: number;
  totalInterest: number;
} {
  if (principal <= 0 || tenureMonths <= 0) {
    return { emi: 0, totalPayment: 0, totalInterest: 0 };
  }
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) {
    const emi = principal / tenureMonths;
    return { emi: Math.round(emi), totalPayment: Math.round(principal), totalInterest: 0 };
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = (principal * monthlyRate * factor) / (factor - 1);
  const totalPayment = emi * tenureMonths;
  const totalInterest = Math.max(0, totalPayment - principal);
  return {
    emi: Math.round(emi),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
  };
}

export function calculateRemainingPrincipal(loan: LoanRecord): number {
  const { principal, annualRate, tenureMonths, paidInstallments } = loan;
  if (paidInstallments >= tenureMonths) return 0;
  if (paidInstallments <= 0) return Math.round(principal);
  const r = annualRate / 12 / 100;
  if (r === 0) {
    return Math.round(principal * (1 - paidInstallments / tenureMonths));
  }
  const factorN = Math.pow(1 + r, tenureMonths);
  const factorP = Math.pow(1 + r, paidInstallments);
  const balance = principal * ((factorN - factorP) / (factorN - 1));
  return Math.max(0, Math.round(balance));
}

export function calculateEarlyRepayment(
  remainingPrincipal: number,
  annualRate: number,
  baseEmi: number,
  extraMonthly: number,
): {
  monthsBase: number;
  monthsWithExtra: number;
  monthsSaved: number;
  interestSaved: number;
} {
  const simulate = (monthlyPay: number) => {
    let balance = remainingPrincipal;
    let months = 0;
    let totalInterest = 0;
    const r = annualRate / 12 / 100;
    while (balance > 1 && months < 600) {
      const interest = balance * r;
      const principalPaid = monthlyPay - interest;
      if (principalPaid <= 0) {
        return { months: 600, totalInterest: Infinity };
      }
      totalInterest += interest;
      balance -= principalPaid;
      months += 1;
    }
    return { months, totalInterest: Math.round(totalInterest) };
  };

  const base = simulate(baseEmi);
  const accelerated = simulate(baseEmi + Math.max(0, extraMonthly));
  return {
    monthsBase: base.months,
    monthsWithExtra: accelerated.months,
    monthsSaved: Math.max(0, base.months - accelerated.months),
    interestSaved:
      Number.isFinite(base.totalInterest) && Number.isFinite(accelerated.totalInterest)
        ? Math.max(0, base.totalInterest - accelerated.totalInterest)
        : 0,
  };
}

export function estimateLoanCompletionDate(loan: LoanRecord, fromIso = getTodayISO()): string {
  const remaining = Math.max(0, loan.tenureMonths - loan.paidInstallments);
  const d = new Date(`${fromIso.slice(0, 10)}T00:00:00`);
  d.setMonth(d.getMonth() + remaining);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(Math.min(loan.dueDay || 1, 28)).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function evaluateBudget(spent: number, limit: number): {
  remaining: number;
  percentUsed: number;
  status: 'safe' | 'warning' | 'over';
} {
  if (limit <= 0) {
    return { remaining: 0, percentUsed: 0, status: 'safe' };
  }
  const remaining = limit - spent;
  const percentUsed = Math.round((spent / limit) * 100);
  const status = percentUsed > 100 ? 'over' : percentUsed >= 80 ? 'warning' : 'safe';
  return { remaining, percentUsed, status };
}

export function findPotentialDuplicate(
  candidate: Pick<Transaction, 'type' | 'amount' | 'category' | 'date' | 'title'>,
  existing: Transaction[],
  excludeId?: string,
): Transaction | undefined {
  const normTitle = candidate.title.trim().toLowerCase();
  return existing.find(
    (tx) =>
      tx.id !== excludeId &&
      tx.type === candidate.type &&
      tx.amount === candidate.amount &&
      tx.date === candidate.date &&
      (tx.category === candidate.category || tx.title.trim().toLowerCase() === normTitle),
  );
}

export function summarizeUdhaar(entries: UdhaarEntry[]): {
  totalGiven: number;
  totalTaken: number;
  netBalance: number;
  pendingCount: number;
  overdueCount: number;
} {
  const today = getTodayISO();
  let totalGiven = 0;
  let totalTaken = 0;
  let pendingCount = 0;
  let overdueCount = 0;

  for (const e of entries) {
    if (e.status === 'settled') continue;
    const pending = Math.max(0, e.amount - e.settledAmount);
    if (pending <= 0) continue;
    pendingCount += 1;
    if (e.dueDate && e.dueDate < today) overdueCount += 1;
    if (e.direction === 'given') totalGiven += pending;
    else totalTaken += pending;
  }

  return {
    totalGiven,
    totalTaken,
    netBalance: totalGiven - totalTaken,
    pendingCount,
    overdueCount,
  };
}

export function computeFinancialSummary(
  transactions: Transaction[],
  bills: BillReminder[],
  udhaar: UdhaarEntry[],
  monthlyBudget: number,
  monthPrefix = getCurrentMonthPrefix(),
) {
  let totalIncomeAll = 0;
  let totalExpensesAll = 0;
  let monthIncome = 0;
  let monthExpenses = 0;
  const today = getTodayISO();
  let todayExpense = 0;

  const categoryTotals: Record<string, number> = {};
  const paymentTotals: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncomeAll += tx.amount;
      if (tx.date.startsWith(monthPrefix)) monthIncome += tx.amount;
    } else if (tx.type === 'expense') {
      totalExpensesAll += tx.amount;
      if (tx.date === today) todayExpense += tx.amount;
      if (tx.date.startsWith(monthPrefix)) {
        monthExpenses += tx.amount;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
        paymentTotals[tx.paymentMethod] = (paymentTotals[tx.paymentMethod] || 0) + tx.amount;
      }
    }
  }

  const totalBalance = totalIncomeAll - totalExpensesAll;
  const monthlySavings = monthIncome - monthExpenses;
  const budgetEval = evaluateBudget(monthExpenses, monthlyBudget);
  const unpaidBills = bills.filter((b) => b.status === 'unpaid');
  const upcomingBillsTotal = unpaidBills.reduce((sum, b) => sum + b.amount, 0);
  const overdueBillsCount = unpaidBills.filter((b) => b.dueDate < today).length;
  const udhaarSummary = summarizeUdhaar(udhaar);

  const topCategories = Object.entries(categoryTotals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalBalance,
    totalIncomeAll,
    totalExpensesAll,
    monthIncome,
    monthExpenses,
    monthlySavings,
    todayExpense,
    budget: budgetEval,
    unpaidBillsCount: unpaidBills.length,
    upcomingBillsTotal,
    overdueBillsCount,
    udhaar: udhaarSummary,
    topCategories,
    paymentTotals,
  };
}

export function calculateFamilySettlements(
  members: FamilyMember[],
  expenses: FamilyExpense[],
): Array<{ uid: string; name: string; paid: number; share: number; net: number }> {
  if (members.length === 0) return [];
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const fairShare = total / members.length;
  const paidBy: Record<string, number> = {};
  for (const e of expenses) {
    paidBy[e.paidByUid] = (paidBy[e.paidByUid] || 0) + e.amount;
  }
  return members.map((m) => {
    const paid = Math.round(paidBy[m.uid] || 0);
    const share = Math.round(fairShare);
    return { uid: m.uid, name: m.name, paid, share, net: paid - share };
  });
}

export function buildCSVCell(val: unknown): string {
  const str = String(val ?? '');
  // Neutralize CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function transactionsToCSV(transactions: Transaction[]): string {
  const headers = ['Date', 'Type', 'Title', 'Category', 'Amount (INR)', 'Payment Method', 'Notes', 'UPI Ref'];
  const rows = transactions.map((tx) => [
    formatDateIN(tx.date),
    tx.type,
    tx.title,
    tx.category,
    tx.amount,
    tx.paymentMethod,
    tx.notes || '',
    tx.upiRef || '',
  ]);
  return [headers, ...rows].map((row) => row.map(buildCSVCell).join(',')).join('\n');
}

export function buildWhatsAppReminderURL(entry: UdhaarEntry): string {
  const pending = Math.max(0, entry.amount - entry.settledAmount);
  const phoneClean = (entry.phone || '').replace(/\D/g, '');
  const phonePrefix = phoneClean.length === 10 ? `91${phoneClean}` : phoneClean;
  const duePart = entry.dueDate ? ` (due on ${formatDateIN(entry.dueDate)})` : '';
  const msg =
    entry.direction === 'given'
      ? `Namaste ${entry.personName}, this is a gentle reminder regarding pending amount of ${formatINR(pending)}${duePart} recorded on Kharcha 2.0. Thank you!`
      : `Namaste ${entry.personName}, confirming my pending payment of ${formatINR(pending)}${duePart}.`;
  return `https://wa.me/${phonePrefix}?text=${encodeURIComponent(msg)}`;
}
