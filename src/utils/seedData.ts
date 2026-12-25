import type {
  Announcement,
  AuditLogEntry,
  BillReminder,
  CategoryBudget,
  CustomCategory,
  CustomReminder,
  FamilyGroup,
  LoanRecord,
  SavingsGoal,
  SupportTicket,
  Transaction,
  UdhaarEntry,
  UserPreferences,
} from '../types';
import { getTodayISO } from './finance';

function monthOffsetDate(day: number, monthDelta = 0): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthDelta, day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const safeDay = String(Math.min(day, new Date(y, d.getMonth() + 1, 0).getDate())).padStart(2, '0');
  return `${y}-${m}-${safeDay}`;
}

export function createDefaultPreferences(): UserPreferences {
  return {
    displayName: 'Aarav Sharma',
    photoUrl: '/src/assets/images/default_user_avatar_1798208431069.jpg',
    language: 'en',
    theme: 'light',
    currency: 'INR',
    monthlyBudget: 45000,
    dailyLimit: 1500,
    weeklyLimit: 11000,
    plan: 'free',
    analyticsConsent: true,
    emailAlerts: true,
    billReminders: true,
    reminderSchedule: [7, 3, 1, 0],
  };
}

export function createSeedTransactions(ownerId = 'local_user'): Transaction[] {
  const today = getTodayISO();
  return [
    {
      id: 'tx_seed_sal_cur',
      ownerId,
      type: 'income',
      amount: 85000,
      category: 'Salary',
      date: monthOffsetDate(1, 0),
      time: '09:30',
      paymentMethod: 'Bank Transfer',
      title: 'Monthly Salary',
      notes: 'Net credit after PF and TDS',
      isRecurring: true,
      recurringFrequency: 'monthly',
      tags: ['salary'],
    },
    {
      id: 'tx_seed_fl_cur',
      ownerId,
      type: 'income',
      amount: 14500,
      category: 'Freelancing',
      date: monthOffsetDate(12, 0),
      time: '16:15',
      paymentMethod: 'UPI',
      title: 'UI Consulting Invoice',
      notes: 'Design sprint retainer',
      upiRef: 'UTR432189001',
      tags: ['freelance'],
    },
    {
      id: 'tx_seed_rent',
      ownerId,
      type: 'expense',
      amount: 16500,
      category: 'Rent',
      date: monthOffsetDate(3, 0),
      time: '10:00',
      paymentMethod: 'UPI',
      title: '2BHK Flat Rent',
      notes: 'Paid to landlord Ramesh Gupta',
      upiRef: 'UTR884210345',
      isRecurring: true,
      recurringFrequency: 'monthly',
      tags: ['home', 'fixed'],
    },
    {
      id: 'tx_seed_grocery',
      ownerId,
      type: 'expense',
      amount: 4280,
      category: 'Grocery',
      date: monthOffsetDate(6, 0),
      time: '18:45',
      paymentMethod: 'Debit Card',
      title: 'DMart Monthly Ration',
      notes: 'Atta, rice, dal, cooking oil, dry fruits',
      splitCount: 2,
      tags: ['household'],
    },
    {
      id: 'tx_seed_petrol',
      ownerId,
      type: 'expense',
      amount: 1850,
      category: 'Petrol',
      date: monthOffsetDate(9, 0),
      time: '08:20',
      paymentMethod: 'Credit Card',
      title: 'HP Petrol Pump Refill',
      notes: 'Full tank for daily commute',
      tags: ['commute'],
    },
    {
      id: 'tx_seed_elec',
      ownerId,
      type: 'expense',
      amount: 2140,
      category: 'Electricity',
      date: monthOffsetDate(11, 0),
      time: '14:10',
      paymentMethod: 'UPI',
      title: 'BSES Electricity Bill',
      upiRef: 'UTR993827110',
      tags: ['utility'],
    },
    {
      id: 'tx_seed_food_today',
      ownerId,
      type: 'expense',
      amount: 460,
      category: 'Food',
      date: today,
      time: '13:15',
      paymentMethod: 'UPI',
      title: 'Lunch at Bikanervala',
      notes: 'Thali and lassi',
      upiRef: 'UTR119002431',
      tags: ['dining'],
    },
    {
      id: 'tx_seed_net',
      ownerId,
      type: 'expense',
      amount: 999,
      category: 'Internet',
      date: monthOffsetDate(14, 0),
      time: '11:05',
      paymentMethod: 'UPI',
      title: 'JioFiber Broadband',
      isRecurring: true,
      recurringFrequency: 'monthly',
      tags: ['utility'],
    },
    {
      id: 'tx_seed_med',
      ownerId,
      type: 'expense',
      amount: 1320,
      category: 'Medical',
      date: monthOffsetDate(15, 0),
      time: '19:00',
      paymentMethod: 'Cash',
      title: 'Apollo Pharmacy',
      notes: 'Vitamin supplements and checkup meds',
      tags: ['health'],
    },
    {
      id: 'tx_seed_shop',
      ownerId,
      type: 'expense',
      amount: 3490,
      category: 'Shopping',
      date: monthOffsetDate(17, 0),
      time: '20:30',
      paymentMethod: 'Credit Card',
      title: 'Myntra Winter Jacket',
      tags: ['apparel'],
    },
    // Previous month for comparison charts
    {
      id: 'tx_seed_prev_sal',
      ownerId,
      type: 'income',
      amount: 85000,
      category: 'Salary',
      date: monthOffsetDate(1, -1),
      paymentMethod: 'Bank Transfer',
      title: 'Monthly Salary',
    },
    {
      id: 'tx_seed_prev_rent',
      ownerId,
      type: 'expense',
      amount: 16500,
      category: 'Rent',
      date: monthOffsetDate(3, -1),
      paymentMethod: 'UPI',
      title: '2BHK Flat Rent',
    },
    {
      id: 'tx_seed_prev_groc',
      ownerId,
      type: 'expense',
      amount: 5120,
      category: 'Grocery',
      date: monthOffsetDate(10, -1),
      paymentMethod: 'Debit Card',
      title: 'BigBasket Monthly',
    },
    {
      id: 'tx_seed_prev_travel',
      ownerId,
      type: 'expense',
      amount: 6400,
      category: 'Travel',
      date: monthOffsetDate(18, -1),
      paymentMethod: 'Credit Card',
      title: 'Train Tickets to Jaipur',
    },
    // Two months ago
    {
      id: 'tx_seed_m2_sal',
      ownerId,
      type: 'income',
      amount: 82000,
      category: 'Salary',
      date: monthOffsetDate(1, -2),
      paymentMethod: 'Bank Transfer',
      title: 'Monthly Salary',
    },
    {
      id: 'tx_seed_m2_exp',
      ownerId,
      type: 'expense',
      amount: 34200,
      category: 'Other',
      date: monthOffsetDate(14, -2),
      paymentMethod: 'UPI',
      title: 'Festive & Household Expenses',
    },
    // Three months ago
    {
      id: 'tx_seed_m3_sal',
      ownerId,
      type: 'income',
      amount: 80000,
      category: 'Salary',
      date: monthOffsetDate(1, -3),
      paymentMethod: 'Bank Transfer',
      title: 'Monthly Salary',
    },
    {
      id: 'tx_seed_m3_exp',
      ownerId,
      type: 'expense',
      amount: 29800,
      category: 'Rent',
      date: monthOffsetDate(8, -3),
      paymentMethod: 'UPI',
      title: 'Rent & Monthly Bills',
    },
  ];
}

export function createSeedBudgets(ownerId = 'local_user'): CategoryBudget[] {
  return [
    { id: 'bg_food', ownerId, category: 'Food', limit: 5000, period: 'monthly', autoReset: true },
    { id: 'bg_groc', ownerId, category: 'Grocery', limit: 6500, period: 'monthly', autoReset: true },
    { id: 'bg_rent', ownerId, category: 'Rent', limit: 17000, period: 'monthly', autoReset: true },
    { id: 'bg_petrol', ownerId, category: 'Petrol', limit: 3000, period: 'monthly', autoReset: true },
    { id: 'bg_shop', ownerId, category: 'Shopping', limit: 4000, period: 'monthly', autoReset: true },
    { id: 'bg_elec', ownerId, category: 'Electricity', limit: 2500, period: 'monthly', autoReset: true },
  ];
}

export function createSeedBills(ownerId = 'local_user'): BillReminder[] {
  return [
    {
      id: 'bill_cc',
      ownerId,
      name: 'HDFC Regalia Credit Card',
      category: 'Credit Card Bill',
      amount: 7850,
      dueDate: monthOffsetDate(28, 0),
      frequency: 'monthly',
      status: 'unpaid',
      reminderDays: [7, 3, 1, 0],
      notes: 'Statement cycle 8th to 7th',
      history: [{ date: monthOffsetDate(28, -1), amount: 6420 }],
    },
    {
      id: 'bill_mob',
      ownerId,
      name: 'Airtel Postpaid Family',
      category: 'Mobile Recharge',
      amount: 1199,
      dueDate: monthOffsetDate(26, 0),
      frequency: 'monthly',
      status: 'unpaid',
      reminderDays: [3, 1, 0],
    },
    {
      id: 'bill_gas',
      ownerId,
      name: 'Indane LPG Cylinder',
      category: 'Gas Cylinder',
      amount: 903,
      dueDate: monthOffsetDate(22, 0),
      frequency: 'once',
      status: 'unpaid',
      reminderDays: [3, 1, 0],
    },
    {
      id: 'bill_ins',
      ownerId,
      name: 'Star Health Renewal',
      category: 'Insurance Premium',
      amount: 14500,
      dueDate: monthOffsetDate(10, 1),
      frequency: 'yearly',
      status: 'unpaid',
      reminderDays: [7, 3, 1, 0],
    },
    {
      id: 'bill_net',
      ownerId,
      name: 'JioFiber Broadband',
      category: 'Broadband',
      amount: 999,
      dueDate: monthOffsetDate(14, 0),
      frequency: 'monthly',
      status: 'paid',
      paidDate: monthOffsetDate(14, 0),
      reminderDays: [3, 1],
    },
  ];
}

export function createSeedLoans(ownerId = 'local_user'): LoanRecord[] {
  return [
    {
      id: 'loan_car',
      ownerId,
      name: 'Hyundai i20 Car Loan',
      loanType: 'Car Loan',
      principal: 520000,
      annualRate: 8.9,
      tenureMonths: 60,
      paidInstallments: 18,
      dueDay: 7,
      startDate: '2025-06-07',
      lender: 'SBI Auto Finance',
    },
    {
      id: 'loan_edu',
      ownerId,
      name: 'Postgrad Education Loan',
      loanType: 'Education Loan',
      principal: 300000,
      annualRate: 9.5,
      tenureMonths: 48,
      paidInstallments: 22,
      dueDay: 15,
      startDate: '2025-02-15',
      lender: 'Bank of Baroda',
    },
  ];
}

export function createSeedUdhaar(ownerId = 'local_user'): UdhaarEntry[] {
  return [
    {
      id: 'udh_rahul',
      ownerId,
      personName: 'Rahul Verma',
      phone: '9876543210',
      direction: 'given',
      amount: 8500,
      settledAmount: 3500,
      date: monthOffsetDate(4, 0),
      dueDate: monthOffsetDate(29, 0),
      status: 'partial',
      notes: 'Goa flight tickets share',
      payments: [{ date: monthOffsetDate(10, 0), amount: 3500, note: 'UPI partial return' }],
    },
    {
      id: 'udh_priya',
      ownerId,
      personName: 'Priya Nair',
      phone: '9811223344',
      direction: 'given',
      amount: 2500,
      settledAmount: 0,
      date: monthOffsetDate(13, 0),
      dueDate: monthOffsetDate(20, 0),
      status: 'pending',
      notes: 'Birthday gift pool',
      payments: [],
    },
    {
      id: 'udh_vikas',
      ownerId,
      personName: 'Vikas Patel',
      phone: '9900112233',
      direction: 'taken',
      amount: 3200,
      settledAmount: 0,
      date: monthOffsetDate(15, 0),
      dueDate: monthOffsetDate(30, 0),
      status: 'pending',
      notes: 'Shared dinner & cab',
      payments: [],
    },
  ];
}

export function createSeedGoals(ownerId = 'local_user'): SavingsGoal[] {
  return [
    {
      id: 'goal_emergency',
      ownerId,
      title: 'Emergency Fund (6 Months)',
      category: 'Emergency Fund',
      targetAmount: 250000,
      savedAmount: 142000,
      targetDate: '2027-08-31',
      color: '#14B8A6',
    },
    {
      id: 'goal_ladakh',
      ownerId,
      title: 'Leh-Ladakh Family Trip',
      category: 'Travel',
      targetAmount: 85000,
      savedAmount: 38500,
      targetDate: '2027-05-15',
      color: '#6D5DFB',
    },
    {
      id: 'goal_phone',
      ownerId,
      title: 'New Smartphone Upgrade',
      category: 'Mobile Purchase',
      targetAmount: 65000,
      savedAmount: 24000,
      targetDate: '2027-03-31',
      color: '#172554',
    },
  ];
}

export function createSeedCustomCategories(ownerId = 'local_user'): CustomCategory[] {
  return [
    { id: 'cat_puja', ownerId, name: 'Festival & Puja', type: 'expense', color: '#D97706' },
    { id: 'cat_div', ownerId, name: 'Dividends', type: 'income', color: '#14B8A6' },
  ];
}

export function createSeedReminders(): CustomReminder[] {
  return [
    {
      id: 'rem_sip',
      title: 'Monthly Mutual Fund SIP Debit',
      date: monthOffsetDate(10, 0),
      frequency: 'monthly',
      notes: 'Ensure ₹12,000 balance in savings account',
    },
    {
      id: 'rem_tax',
      title: 'Advance Tax & 80C Review',
      date: monthOffsetDate(15, 1),
      frequency: 'once',
      notes: 'Verify ELSS and health insurance receipts',
    },
  ];
}

export function createSeedFamilyGroup(ownerId = 'local_user', ownerName = 'Aarav Sharma'): FamilyGroup {
  return {
    id: 'fam_sharma_home',
    ownerId,
    name: 'Sharma Household',
    inviteCode: 'KHARCHA-4821',
    monthlyBudget: 35000,
    memberUids: [ownerId, 'mem_neha', 'mem_parents'],
    members: [
      { uid: ownerId, name: ownerName, role: 'admin' },
      { uid: 'mem_neha', name: 'Neha Sharma', role: 'member' },
      { uid: 'mem_parents', name: 'R. K. Sharma', role: 'member' },
    ],
    expenses: [
      {
        id: 'fe_1',
        groupId: 'fam_sharma_home',
        paidByUid: ownerId,
        paidByName: ownerName,
        title: 'Monthly Society Maintenance',
        category: 'Rent',
        amount: 3800,
        date: monthOffsetDate(5, 0),
      },
      {
        id: 'fe_2',
        groupId: 'fam_sharma_home',
        paidByUid: 'mem_neha',
        paidByName: 'Neha Sharma',
        title: 'Fresh Vegetables & Dairy',
        category: 'Grocery',
        amount: 4650,
        date: monthOffsetDate(9, 0),
      },
      {
        id: 'fe_3',
        groupId: 'fam_sharma_home',
        paidByUid: 'mem_parents',
        paidByName: 'R. K. Sharma',
        title: 'Electricity & Water Bill',
        category: 'Electricity',
        amount: 2920,
        date: monthOffsetDate(12, 0),
      },
    ],
  };
}

export function createSeedAnnouncements(): Announcement[] {
  return [
    {
      id: 'ann_welcome',
      title: 'Welcome to Kharcha 2.0',
      message: 'Track expenses in English or Hindi, scan bills, and set smart monthly budgets with complete privacy.',
      active: true,
      createdAt: getTodayISO(),
    },
  ];
}

export function createSeedTickets(userId = 'local_user'): SupportTicket[] {
  return [
    {
      id: 'tkt_seed_1',
      userId,
      subject: 'Question about annual PDF export',
      message: 'Can I filter by UPI reference before exporting my tax summary PDF?',
      category: 'support',
      status: 'open',
      createdAt: getTodayISO(),
    },
  ];
}

export function createSeedAuditLogs(actorUid = 'admin'): AuditLogEntry[] {
  return [
    {
      id: 'aud_1',
      actorUid,
      action: 'Updated feature flag',
      target: 'receipt_ocr_enabled',
      createdAt: getTodayISO(),
    },
  ];
}
