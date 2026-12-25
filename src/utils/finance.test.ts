import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCSVCell,
  calculateEarlyRepayment,
  calculateEMI,
  calculateFamilySettlements,
  calculateRemainingPrincipal,
  computeFinancialSummary,
  evaluateBudget,
  findPotentialDuplicate,
  formatDateIN,
  formatINR,
  summarizeUdhaar,
} from './finance';

test('formats INR with Indian numbering commas', () => {
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(25000), '₹25,000');
  assert.equal(formatINR(0), '₹0');
});

test('formats ISO dates to Indian DD-MM-YYYY format', () => {
  assert.equal(formatDateIN('2026-12-25'), '25-12-2026');
  assert.equal(formatDateIN('2026-01-05'), '05-01-2026');
});

test('calculates EMI accurately for standard and zero-interest loans', () => {
  const std = calculateEMI(500000, 10, 60);
  assert.ok(std.emi > 10600 && std.emi < 10650, `Unexpected EMI: ${std.emi}`);
  assert.ok(std.totalInterest > 135000);

  const zero = calculateEMI(120000, 0, 12);
  assert.equal(zero.emi, 10000);
  assert.equal(zero.totalInterest, 0);
});

test('calculates remaining principal and early repayment savings', () => {
  const rem = calculateRemainingPrincipal({
    id: 'l1',
    ownerId: 'u1',
    name: 'Bike Loan',
    loanType: 'Bike Loan',
    principal: 100000,
    annualRate: 12,
    tenureMonths: 24,
    paidInstallments: 6,
    dueDay: 5,
  });
  assert.ok(rem > 70000 && rem < 80000);

  const early = calculateEarlyRepayment(rem, 12, 4707, 1500);
  assert.ok(early.monthsSaved >= 4);
  assert.ok(early.interestSaved > 0);
});

test('evaluates monthly budget status thresholds', () => {
  assert.deepEqual(evaluateBudget(12500, 25000), { remaining: 12500, percentUsed: 50, status: 'safe' });
  assert.equal(evaluateBudget(21000, 25000).status, 'warning');
  assert.equal(evaluateBudget(27000, 25000).status, 'over');
});

test('detects potential duplicate transactions', () => {
  const existing = [
    {
      id: 't1',
      ownerId: 'u1',
      type: 'expense' as const,
      amount: 450,
      category: 'Food',
      date: '2026-12-25',
      paymentMethod: 'UPI' as const,
      title: 'Haldiram Dinner',
    },
  ];
  assert.ok(
    findPotentialDuplicate(
      { type: 'expense', amount: 450, category: 'Food', date: '2026-12-25', title: 'Dinner' },
      existing,
    ),
  );
  assert.equal(
    findPotentialDuplicate(
      { type: 'expense', amount: 550, category: 'Food', date: '2026-12-25', title: 'Lunch' },
      existing,
    ),
    undefined,
  );
});

test('summarizes udhaar receivables and payables excluding settled entries', () => {
  const res = summarizeUdhaar([
    { id: 'u1', ownerId: 'o', personName: 'Rahul', direction: 'given', amount: 5000, settledAmount: 1500, date: '2026-12-01', dueDate: '2026-12-10', status: 'partial' },
    { id: 'u2', ownerId: 'o', personName: 'Amit', direction: 'taken', amount: 2000, settledAmount: 0, date: '2026-12-12', status: 'pending' },
    { id: 'u3', ownerId: 'o', personName: 'Priya', direction: 'given', amount: 3000, settledAmount: 3000, date: '2026-11-01', status: 'settled' },
  ]);
  assert.equal(res.totalGiven, 3500);
  assert.equal(res.totalTaken, 2000);
  assert.equal(res.netBalance, 1500);
  assert.equal(res.pendingCount, 2);
});

test('computes dashboard summary accurately', () => {
  const s = computeFinancialSummary(
    [
      { id: '1', ownerId: 'o', type: 'income', amount: 65000, category: 'Salary', date: '2026-12-01', paymentMethod: 'Bank Transfer', title: 'Salary' },
      { id: '2', ownerId: 'o', type: 'expense', amount: 15000, category: 'Rent', date: '2026-12-02', paymentMethod: 'UPI', title: 'Flat Rent' },
      { id: '3', ownerId: 'o', type: 'expense', amount: 5000, category: 'Grocery', date: '2026-12-10', paymentMethod: 'UPI', title: 'DMart' },
    ],
    [{ id: 'b1', ownerId: 'o', name: 'Electricity', category: 'Electricity Bill', amount: 2400, dueDate: '2026-12-28', frequency: 'monthly', status: 'unpaid' }],
    [],
    40000,
    '2026-12',
  );
  assert.equal(s.totalBalance, 45000);
  assert.equal(s.monthIncome, 65000);
  assert.equal(s.monthExpenses, 20000);
  assert.equal(s.monthlySavings, 45000);
  assert.equal(s.budget.remaining, 20000);
  assert.equal(s.upcomingBillsTotal, 2400);
});

test('computes family settlements cleanly and guards CSV formula injection', () => {
  const settles = calculateFamilySettlements(
    [
      { uid: 'a', name: 'Aarav', role: 'admin' },
      { uid: 'b', name: 'Neha', role: 'member' },
    ],
    [
      { id: 'e1', groupId: 'g1', paidByUid: 'a', paidByName: 'Aarav', title: 'Grocery', category: 'Grocery', amount: 3000, date: '2026-12-05' },
      { id: 'e2', groupId: 'g1', paidByUid: 'b', paidByName: 'Neha', title: 'WiFi', category: 'Internet', amount: 1000, date: '2026-12-06' },
    ],
  );
  assert.equal(settles[0].net, 1000);
  assert.equal(settles[1].net, -1000);
  assert.equal(buildCSVCell('=CMD|calc'), `"'=CMD|calc"`);
});
