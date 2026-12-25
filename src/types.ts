export type Language = 'en' | 'hi';
export type ThemeMode = 'light' | 'dark';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Bank Transfer'
  | 'Debit Card'
  | 'Credit Card'
  | 'Wallet'
  | 'Other';

export type RecurringFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  paymentMethod: PaymentMethod;
  title: string;
  notes?: string;
  upiRef?: string;
  tags?: string[];
  isRecurring?: boolean;
  recurringFrequency?: RecurringFrequency;
  splitCount?: number;
  hasReceipt?: boolean;
  receiptPreview?: string; // local-only preview data URL (never pushed to Firestore)
}

export interface CategoryBudget {
  id: string;
  ownerId: string;
  category: string;
  limit: number;
  period: 'monthly' | 'weekly' | 'custom';
  autoReset?: boolean;
}

export interface BillReminder {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  frequency: 'once' | 'monthly' | 'quarterly' | 'yearly';
  status: 'unpaid' | 'paid';
  reminderDays?: number[]; // e.g. [7, 3, 1, 0]
  paidDate?: string;
  notes?: string;
  history?: Array<{ date: string; amount: number }>;
}

export type LoanType =
  | 'Personal Loan'
  | 'Home Loan'
  | 'Car Loan'
  | 'Bike Loan'
  | 'Education Loan'
  | 'Other';

export interface LoanRecord {
  id: string;
  ownerId: string;
  name: string;
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  paidInstallments: number;
  dueDay: number; // 1..31
  startDate?: string;
  lender?: string;
}

export interface UdhaarEntry {
  id: string;
  ownerId: string;
  personName: string;
  phone?: string;
  direction: 'given' | 'taken';
  amount: number;
  settledAmount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  status: 'pending' | 'partial' | 'settled';
  notes?: string;
  payments?: Array<{ date: string; amount: number; note?: string }>;
}

export interface SavingsGoal {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD
  color?: string;
}

export interface CustomCategory {
  id: string;
  ownerId: string;
  name: string;
  type: 'expense' | 'income';
  color: string;
}

export interface CustomReminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  frequency: 'once' | 'daily' | 'weekly' | 'monthly';
  notes?: string;
}

export interface FamilyMember {
  uid: string;
  name: string;
  role: 'admin' | 'member';
}

export interface FamilyExpense {
  id: string;
  groupId: string;
  paidByUid: string;
  paidByName: string;
  title: string;
  category: string;
  amount: number;
  date: string;
}

export interface FamilyGroup {
  id: string;
  ownerId: string;
  name: string;
  inviteCode: string;
  monthlyBudget: number;
  memberUids: string[];
  members: FamilyMember[];
  expenses: FamilyExpense[];
}

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  message: string;
  category: 'support' | 'bug' | 'feedback' | 'billing';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  active: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface UserPreferences {
  displayName: string;
  email?: string;
  photoUrl: string;
  language: Language;
  theme: ThemeMode;
  currency: 'INR';
  monthlyBudget: number;
  dailyLimit: number;
  weeklyLimit: number;
  plan: 'free' | 'premium';
  analyticsConsent: boolean;
  emailAlerts: boolean;
  billReminders: boolean;
  reminderSchedule: number[];
}

export interface AIInsightResponse {
  headline: string;
  overspendingRisk: 'low' | 'moderate' | 'high';
  insights: Array<{
    title: string;
    detail: string;
    type: 'tip' | 'warning' | 'saving' | 'pattern';
  }>;
  estimatedMonthlySavingPotential: number;
  disclaimer: string;
}

export type AppSection =
  | 'dashboard'
  | 'expenses'
  | 'income'
  | 'budgets'
  | 'bills'
  | 'loans'
  | 'udhaar'
  | 'goals'
  | 'analytics'
  | 'calendar'
  | 'family'
  | 'plans'
  | 'settings'
  | 'admin';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Grocery',
  'Shopping',
  'Travel',
  'Petrol',
  'Electricity',
  'Mobile Recharge',
  'Internet',
  'Rent',
  'Education',
  'Medical',
  'Entertainment',
  'Insurance',
  'EMI',
  'Personal Care',
  'Other',
];

export const DEFAULT_INCOME_CATEGORIES = [
  'Salary',
  'Business',
  'Freelancing',
  'Rental',
  'Interest',
  'Other Income',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Wallet',
  'Other',
];

export const BILL_TYPES = [
  'Electricity Bill',
  'Water Bill',
  'Mobile Recharge',
  'Broadband',
  'DTH Recharge',
  'Gas Cylinder',
  'House Rent',
  'Credit Card Bill',
  'Insurance Premium',
  'School Fees',
  'Subscription',
  'Other Bill',
];

export const ADMIN_EMAIL = 'onlinemarg2026@gmail.com';

export type AdPlacementKey = 'dashboard' | 'reports' | 'udhaar';

export interface AdSlotConfig {
  enabled: boolean;
  slotId: string;
}

export interface AdSponsorConfig {
  enabled: boolean;
  title: string;
  description: string;
  url: string;
  ctaLabel: string;
}

export interface AdConfig {
  adsEnabled: boolean;
  adsenseClientId: string;
  slots: Record<AdPlacementKey, AdSlotConfig>;
  sponsor: AdSponsorConfig;
}

export const DEFAULT_AD_CONFIG: AdConfig = {
  adsEnabled: true,
  adsenseClientId: '',
  slots: {
    dashboard: { enabled: true, slotId: '' },
    reports: { enabled: true, slotId: '' },
    udhaar: { enabled: true, slotId: '' },
  },
  sponsor: {
    enabled: false,
    title: '',
    description: '',
    url: '',
    ctaLabel: 'Learn More',
  },
};

