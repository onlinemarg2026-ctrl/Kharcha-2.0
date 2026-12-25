import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CreditCard,
  Globe,
  HandCoins,
  LayoutDashboard,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  TrendingDown,
  TrendingUp,
  Undo2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';
import {
  clearLocalStore,
  deleteUserSubdoc,
  fetchUserCloudBundle,
  loadLocalStore,
  saveLocalStore,
  syncUserProfileToCloud,
  upsertUserSubdoc,
} from './lib/storage';
import {
  ADMIN_EMAIL,
  DEFAULT_AD_CONFIG,
  type AdConfig,
  type Announcement,
  type AppSection,
  type AuditLogEntry,
  type BillReminder,
  type CategoryBudget,
  type CustomCategory,
  type CustomReminder,
  type FamilyGroup,
  type LoanRecord,
  type SavingsGoal,
  type SupportTicket,
  type Transaction,
  type TransactionType,
  type UdhaarEntry,
  type UserPreferences,
} from './types';
import {
  createDefaultPreferences,
  createSeedAnnouncements,
  createSeedAuditLogs,
  createSeedBills,
  createSeedBudgets,
  createSeedCustomCategories,
  createSeedFamilyGroup,
  createSeedGoals,
  createSeedLoans,
  createSeedReminders,
  createSeedTickets,
  createSeedTransactions,
  createSeedUdhaar,
} from './utils/seedData';
import { getTodayISO, makeId } from './utils/finance';
import { exportFullBackupJSON } from './utils/exports';
import { t } from './utils/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TransactionModal } from './components/TransactionModal';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { BillsView } from './components/BillsView';
import { LoansView } from './components/LoansView';
import { UdhaarView } from './components/UdhaarView';
import { GoalsView } from './components/GoalsView';
import { AnalyticsView } from './components/AnalyticsView';
import { CalendarView } from './components/CalendarView';
import { FamilyView } from './components/FamilyView';
import { PlansView } from './components/PlansView';
import { SettingsView } from './components/SettingsView';
import { AdminView } from './components/AdminView';
import { AdBannerSlot } from './components/AdBannerSlot';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const AD_CONFIG_STORAGE_KEY = 'kharcha_ad_config_v1';

function loadAdConfig(): AdConfig {
  try {
    const raw = localStorage.getItem(AD_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_AD_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdConfig>;
    return {
      adsEnabled: typeof parsed.adsEnabled === 'boolean' ? parsed.adsEnabled : DEFAULT_AD_CONFIG.adsEnabled,
      adsenseClientId: typeof parsed.adsenseClientId === 'string' ? parsed.adsenseClientId : '',
      slots: {
        dashboard: {
          enabled: typeof parsed.slots?.dashboard?.enabled === 'boolean' ? parsed.slots.dashboard.enabled : true,
          slotId: typeof parsed.slots?.dashboard?.slotId === 'string' ? parsed.slots.dashboard.slotId : '',
        },
        reports: {
          enabled: typeof parsed.slots?.reports?.enabled === 'boolean' ? parsed.slots.reports.enabled : true,
          slotId: typeof parsed.slots?.reports?.slotId === 'string' ? parsed.slots.reports.slotId : '',
        },
        udhaar: {
          enabled: typeof parsed.slots?.udhaar?.enabled === 'boolean' ? parsed.slots.udhaar.enabled : true,
          slotId: typeof parsed.slots?.udhaar?.slotId === 'string' ? parsed.slots.udhaar.slotId : '',
        },
      },
      sponsor: {
        enabled: typeof parsed.sponsor?.enabled === 'boolean' ? parsed.sponsor.enabled : false,
        title: typeof parsed.sponsor?.title === 'string' ? parsed.sponsor.title : '',
        description: typeof parsed.sponsor?.description === 'string' ? parsed.sponsor.description : '',
        url: typeof parsed.sponsor?.url === 'string' ? parsed.sponsor.url : '',
        ctaLabel: typeof parsed.sponsor?.ctaLabel === 'string' ? parsed.sponsor.ctaLabel : 'Learn More',
      },
    };
  } catch {
    return DEFAULT_AD_CONFIG;
  }
}

function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
      <rect width="36" height="36" rx="10" fill="#172554" />
      <path d="M11 11h14M11 15.5h14M18 11c3.2 0 5.5 1.8 5.5 4.5S21.2 20 18 20h-4.5l7.2 7" stroke="#14B8A6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25.5" cy="11" r="2.2" fill="#6D5DFB" />
    </svg>
  );
}

function DailyKharchaApp() {
  const initialLocal = useMemo(() => loadLocalStore(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(
    () => ({ ...createDefaultPreferences(), ...(initialLocal?.preferences || {}) }),
  );
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => initialLocal?.transactions || createSeedTransactions('local_user'),
  );
  const [budgets, setBudgets] = useState<CategoryBudget[]>(
    () => initialLocal?.budgets || createSeedBudgets('local_user'),
  );
  const [bills, setBills] = useState<BillReminder[]>(
    () => initialLocal?.bills || createSeedBills('local_user'),
  );
  const [loans, setLoans] = useState<LoanRecord[]>(
    () => initialLocal?.loans || createSeedLoans('local_user'),
  );
  const [udhaar, setUdhaar] = useState<UdhaarEntry[]>(
    () => initialLocal?.udhaar || createSeedUdhaar('local_user'),
  );
  const [goals, setGoals] = useState<SavingsGoal[]>(
    () => initialLocal?.goals || createSeedGoals('local_user'),
  );
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(
    () => initialLocal?.customCategories || createSeedCustomCategories('local_user'),
  );
  const [reminders, setReminders] = useState<CustomReminder[]>(() => createSeedReminders());
  const [familyGroup, setFamilyGroup] = useState<FamilyGroup>(() =>
    createSeedFamilyGroup('local_user', preferences.displayName),
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => createSeedAnnouncements());
  const [tickets, setTickets] = useState<SupportTicket[]>(() => createSeedTickets('local_user'));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => createSeedAuditLogs('admin'));
  const [adConfig, setAdConfig] = useState<AdConfig>(() => loadAdConfig());

  const [section, setSection] = useState<AppSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [deletedTx, setDeletedTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState('');

  const ownerId = user?.uid || 'local_user';
  const lang = preferences.language;
  const isAdminUser = Boolean(user?.email && user.email === ADMIN_EMAIL && user.emailVerified);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3200);
  };

  // Sync Tailwind v4 dark class on documentElement
  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.theme === 'dark');
  }, [preferences.theme]);

  // Persist local store cleanly
  useEffect(() => {
    saveLocalStore({
      preferences,
      transactions,
      budgets,
      bills,
      loans,
      udhaar,
      goals,
      customCategories,
    });
  }, [preferences, transactions, budgets, bills, loans, udhaar, goals, customCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(AD_CONFIG_STORAGE_KEY, JSON.stringify(adConfig));
    } catch {
      // Ignore storage quota errors safely.
    }
  }, [adConfig]);

  // Firebase connection test + auth state listener
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const bundle = await fetchUserCloudBundle(nextUser.uid);
          if (bundle.profile) {
            setPreferences((prev) => ({ ...prev, ...bundle.profile }));
          } else {
            await syncUserProfileToCloud(
              nextUser.uid,
              {
                ...preferences,
                displayName: nextUser.displayName || preferences.displayName,
                photoUrl: nextUser.photoURL || preferences.photoUrl,
              },
              true,
            );
          }
          if (bundle.transactions.length > 0) setTransactions(bundle.transactions);
          if (bundle.budgets.length > 0) setBudgets(bundle.budgets);
          if (bundle.bills.length > 0) setBills(bundle.bills);
          if (bundle.loans.length > 0) setLoans(bundle.loans);
          if (bundle.udhaar.length > 0) setUdhaar(bundle.udhaar);
          if (bundle.goals.length > 0) setGoals(bundle.goals);
          if (bundle.customCategories.length > 0) setCustomCategories(bundle.customCategories);
        } catch (err) {
          console.error('Cloud load note:', err);
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in and connected to cloud sync');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google Sign-In cancelled');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    notify('Signed out. Local mode remains active.');
  };

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    if (user) void syncUserProfileToCloud(user.uid, next);
  };

  const openQuickTx = (type: TransactionType) => {
    setEditingTx(null);
    setTxModalType(type);
    setTxModalOpen(true);
    setFabOpen(false);
  };

  const handleSaveTx = (tx: Transaction, isEdit: boolean) => {
    setTransactions((prev) =>
      isEdit ? prev.map((x) => (x.id === tx.id ? tx : x)) : [tx, ...prev],
    );
    if (user) void upsertUserSubdoc(user.uid, 'transactions', tx as unknown as { id: string } & Record<string, unknown>, !isEdit);
    notify(isEdit ? 'Transaction updated' : 'Transaction added');
  };

  const handleDeleteTx = (tx: Transaction) => {
    setTransactions((prev) => prev.filter((x) => x.id !== tx.id));
    setDeletedTx(tx);
    if (user) void deleteUserSubdoc(user.uid, 'transactions', tx.id);
    notify(`Deleted "${tx.title}"`);
    setTimeout(() => setDeletedTx((cur) => (cur?.id === tx.id ? null : cur)), 6500);
  };

  const handleUndoDelete = () => {
    if (!deletedTx) return;
    handleSaveTx(deletedTx, false);
    setDeletedTx(null);
  };

  const handleMarkBillPaid = (bill: BillReminder) => {
    const paidDate = getTodayISO();
    const updated: BillReminder = {
      ...bill,
      status: 'paid',
      paidDate,
      history: [{ date: paidDate, amount: bill.amount }, ...(bill.history || [])],
    };
    setBills((prev) => prev.map((b) => (b.id === bill.id ? updated : b)));
    if (user) void upsertUserSubdoc(user.uid, 'bills', updated as unknown as { id: string } & Record<string, unknown>, false);
    handleSaveTx(
      {
        id: makeId('tx'),
        ownerId,
        type: 'expense',
        amount: bill.amount,
        category: bill.category.includes('Electricity') ? 'Electricity' : bill.category.includes('Rent') ? 'Rent' : 'Other',
        date: paidDate,
        paymentMethod: 'UPI',
        title: `Paid: ${bill.name}`,
      },
      false,
    );
  };

  const handlePayEMI = (loan: LoanRecord, emiAmount: number) => {
    const updated: LoanRecord = {
      ...loan,
      paidInstallments: Math.min(loan.tenureMonths, loan.paidInstallments + 1),
    };
    setLoans((prev) => prev.map((l) => (l.id === loan.id ? updated : l)));
    if (user) void upsertUserSubdoc(user.uid, 'loans', updated as unknown as { id: string } & Record<string, unknown>, false);
    handleSaveTx(
      {
        id: makeId('tx'),
        ownerId,
        type: 'expense',
        amount: emiAmount,
        category: 'EMI',
        date: getTodayISO(),
        paymentMethod: 'Bank Transfer',
        title: `EMI: ${loan.name}`,
      },
      false,
    );
  };

  const handleUdhaarPayment = (entry: UdhaarEntry, payAmount: number) => {
    const nextSettled = Math.min(entry.amount, entry.settledAmount + payAmount);
    const status: UdhaarEntry['status'] =
      nextSettled >= entry.amount ? 'settled' : nextSettled > 0 ? 'partial' : 'pending';
    const updated: UdhaarEntry = {
      ...entry,
      settledAmount: nextSettled,
      status,
      payments: [...(entry.payments || []), { date: getTodayISO(), amount: payAmount }],
    };
    setUdhaar((prev) => prev.map((u) => (u.id === entry.id ? updated : u)));
    if (user) void upsertUserSubdoc(user.uid, 'udhaar', updated as unknown as { id: string } & Record<string, unknown>, false);
    notify(status === 'settled' ? `Settled ledger with ${entry.personName}` : `Recorded ₹${payAmount} payment`);
  };

  const navItems: Array<{ id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: t(lang, 'dashboard'), icon: LayoutDashboard },
    { id: 'expenses', label: t(lang, 'expenses'), icon: TrendingDown },
    { id: 'income', label: t(lang, 'income'), icon: TrendingUp },
    { id: 'budgets', label: t(lang, 'budgets'), icon: Wallet },
    { id: 'bills', label: t(lang, 'bills'), icon: Receipt },
    { id: 'loans', label: t(lang, 'loans'), icon: HandCoins },
    { id: 'udhaar', label: t(lang, 'udhaar'), icon: BookOpen },
    { id: 'goals', label: t(lang, 'goals'), icon: Target },
    { id: 'analytics', label: t(lang, 'analytics'), icon: BarChart3 },
    { id: 'calendar', label: t(lang, 'calendar'), icon: Calendar },
    { id: 'family', label: t(lang, 'family'), icon: Users },
    { id: 'plans', label: t(lang, 'plans'), icon: CreditCard },
    { id: 'settings', label: t(lang, 'settings'), icon: Settings },
    { id: 'admin', label: t(lang, 'admin'), icon: ShieldCheck },
  ];

  const activeAnnouncement = announcements.find((a) => a.active);

  return (
    <div className="min-h-screen flex bg-[#F5F7FC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
          <BrandMark />
          <span className="font-display text-lg font-semibold tracking-tight text-[#172554] dark:text-white whitespace-nowrap">
            {t(lang, 'appName')}
          </span>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#172554] text-white dark:bg-[#6D5DFB]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-500">
          <PWAInstallButton language={lang} variant="sidebar" />
          {authReady && user ? (
            <p className="truncate">{user.email}</p>
          ) : (
            <button onClick={handleSignInGoogle} className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium hover:bg-slate-200 dark:hover:bg-slate-700">
              {t(lang, 'signInGoogle')}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display font-semibold text-[#172554] dark:text-white">{t(lang, 'appName')}</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} aria-label="Close navigation menu" className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setSection(item.id); setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      section === item.id
                        ? 'bg-[#172554] text-white dark:bg-[#6D5DFB]'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
              {navItems.find((i) => i.id === section)?.label || t(lang, 'appName')}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => updatePreferences({ language: lang === 'en' ? 'hi' : 'en' })}
              aria-label="Switch language between English and Hindi"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
            <button
              onClick={() => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => openQuickTx('expense')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D5DFB] text-white text-xs font-medium hover:bg-[#5c4ee8] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> {t(lang, 'quickAdd')}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12 max-w-[1440px] w-full mx-auto space-y-5">
          {activeAnnouncement && section === 'dashboard' && (
            <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span>
                <strong className="font-medium text-slate-900 dark:text-white">{activeAnnouncement.title}:</strong>{' '}
                {activeAnnouncement.message}
              </span>
              <button
                onClick={() => setAnnouncements((prev) => prev.map((a) => (a.id === activeAnnouncement.id ? { ...a, active: false } : a)))}
                className="text-slate-400 hover:text-slate-700 shrink-0"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {section === 'dashboard' && (
            <>
              <DashboardView
                transactions={transactions}
                bills={bills}
                udhaar={udhaar}
                preferences={preferences}
                language={lang}
                onNavigate={setSection}
                onEditTx={(tx) => { setEditingTx(tx); setTxModalType(tx.type); setTxModalOpen(true); }}
                onDeleteTx={handleDeleteTx}
                onQuickAdd={openQuickTx}
              />
              <AdBannerSlot
                placement="dashboard"
                adConfig={adConfig}
                isPremium={preferences.plan === 'premium'}
                language={lang}
                onUpgrade={() => setSection('plans')}
              />
            </>
          )}

          {section === 'expenses' && (
            <TransactionsView
              mode="expense"
              transactions={transactions}
              customCategories={customCategories}
              ownerId={ownerId}
              language={lang}
              onAdd={openQuickTx}
              onEdit={(tx) => { setEditingTx(tx); setTxModalType(tx.type); setTxModalOpen(true); }}
              onDelete={handleDeleteTx}
              onAddCategory={(cat) => {
                setCustomCategories((p) => [...p, cat]);
                if (user) void upsertUserSubdoc(user.uid, 'categories', cat as unknown as { id: string } & Record<string, unknown>, true);
              }}
            />
          )}

          {section === 'income' && (
            <TransactionsView
              mode="income"
              transactions={transactions}
              customCategories={customCategories}
              ownerId={ownerId}
              language={lang}
              onAdd={openQuickTx}
              onEdit={(tx) => { setEditingTx(tx); setTxModalType(tx.type); setTxModalOpen(true); }}
              onDelete={handleDeleteTx}
              onAddCategory={(cat) => {
                setCustomCategories((p) => [...p, cat]);
                if (user) void upsertUserSubdoc(user.uid, 'categories', cat as unknown as { id: string } & Record<string, unknown>, true);
              }}
            />
          )}

          {section === 'budgets' && (
            <BudgetsView
              transactions={transactions}
              budgets={budgets}
              preferences={preferences}
              ownerId={ownerId}
              onUpdateLimits={updatePreferences}
              onUpsertBudget={(b, isNew) => {
                setBudgets((prev) => (isNew ? [...prev, b] : prev.map((x) => (x.id === b.id ? b : x))));
                if (user) void upsertUserSubdoc(user.uid, 'budgets', b as unknown as { id: string } & Record<string, unknown>, isNew);
                notify('Budget updated');
              }}
              onDeleteBudget={(id) => {
                setBudgets((prev) => prev.filter((x) => x.id !== id));
                if (user) void deleteUserSubdoc(user.uid, 'budgets', id);
              }}
            />
          )}

          {section === 'bills' && (
            <BillsView
              bills={bills}
              ownerId={ownerId}
              onAddBill={(b) => {
                setBills((p) => [...p, b]);
                if (user) void upsertUserSubdoc(user.uid, 'bills', b as unknown as { id: string } & Record<string, unknown>, true);
                notify('Bill added');
              }}
              onMarkPaid={handleMarkBillPaid}
              onDeleteBill={(id) => {
                setBills((p) => p.filter((x) => x.id !== id));
                if (user) void deleteUserSubdoc(user.uid, 'bills', id);
              }}
            />
          )}

          {section === 'loans' && (
            <LoansView
              loans={loans}
              ownerId={ownerId}
              onAddLoan={(l) => {
                setLoans((p) => [...p, l]);
                if (user) void upsertUserSubdoc(user.uid, 'loans', l as unknown as { id: string } & Record<string, unknown>, true);
                notify('Loan added');
              }}
              onPayEMI={handlePayEMI}
              onDeleteLoan={(id) => {
                setLoans((p) => p.filter((x) => x.id !== id));
                if (user) void deleteUserSubdoc(user.uid, 'loans', id);
              }}
            />
          )}

          {section === 'udhaar' && (
            <>
              <UdhaarView
                entries={udhaar}
                ownerId={ownerId}
                onAdd={(u) => {
                  setUdhaar((p) => [u, ...p]);
                  if (user) void upsertUserSubdoc(user.uid, 'udhaar', u as unknown as { id: string } & Record<string, unknown>, true);
                  notify('Udhaar entry added');
                }}
                onRecordPayment={handleUdhaarPayment}
                onDelete={(id) => {
                  setUdhaar((p) => p.filter((x) => x.id !== id));
                  if (user) void deleteUserSubdoc(user.uid, 'udhaar', id);
                }}
              />
              <AdBannerSlot
                placement="udhaar"
                adConfig={adConfig}
                isPremium={preferences.plan === 'premium'}
                language={lang}
                onUpgrade={() => setSection('plans')}
              />
            </>
          )}

          {section === 'goals' && (
            <GoalsView
              goals={goals}
              ownerId={ownerId}
              onAddGoal={(g) => {
                setGoals((p) => [...p, g]);
                if (user) void upsertUserSubdoc(user.uid, 'goals', g as unknown as { id: string } & Record<string, unknown>, true);
                notify('Goal created');
              }}
              onContribute={(g, amt) => {
                const updated = { ...g, savedAmount: g.savedAmount + amt };
                setGoals((p) => p.map((x) => (x.id === g.id ? updated : x)));
                if (user) void upsertUserSubdoc(user.uid, 'goals', updated as unknown as { id: string } & Record<string, unknown>, false);
                notify(`Added ₹${amt} to ${g.title}`);
              }}
              onDeleteGoal={(id) => {
                setGoals((p) => p.filter((x) => x.id !== id));
                if (user) void deleteUserSubdoc(user.uid, 'goals', id);
              }}
            />
          )}

          {section === 'analytics' && (
            <>
              <AnalyticsView transactions={transactions} />
              <AdBannerSlot
                placement="reports"
                adConfig={adConfig}
                isPremium={preferences.plan === 'premium'}
                language={lang}
                onUpgrade={() => setSection('plans')}
              />
            </>
          )}

          {section === 'calendar' && (
            <CalendarView
              bills={bills}
              loans={loans}
              goals={goals}
              reminders={reminders}
              onAddReminder={(r) => setReminders((p) => [...p, r])}
              onDeleteReminder={(id) => setReminders((p) => p.filter((x) => x.id !== id))}
            />
          )}

          {section === 'family' && (
            <FamilyView
              group={familyGroup}
              currentUid={ownerId}
              currentName={preferences.displayName}
              onUpdateGroup={setFamilyGroup}
            />
          )}

          {section === 'plans' && (
            <PlansView
              preferences={preferences}
              onChangePlan={(plan) => {
                updatePreferences({ plan });
                notify(plan === 'premium' ? 'Premium preview activated' : 'Switched to Free plan');
              }}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              preferences={preferences}
              user={user}
              onUpdate={updatePreferences}
              onSignInGoogle={handleSignInGoogle}
              onSignOut={handleSignOut}
              onExportBackup={() =>
                exportFullBackupJSON({ preferences, transactions, budgets, bills, loans, udhaar, goals, customCategories })
              }
              onImportBackup={(raw) => {
                try {
                  const data = JSON.parse(raw);
                  if (Array.isArray(data.transactions)) setTransactions(data.transactions);
                  if (Array.isArray(data.budgets)) setBudgets(data.budgets);
                  if (Array.isArray(data.bills)) setBills(data.bills);
                  if (Array.isArray(data.loans)) setLoans(data.loans);
                  if (Array.isArray(data.udhaar)) setUdhaar(data.udhaar);
                  if (Array.isArray(data.goals)) setGoals(data.goals);
                  if (data.preferences) updatePreferences(data.preferences);
                  notify('Backup restored');
                } catch {
                  notify('Invalid backup JSON file');
                }
              }}
              onResetAllData={() => {
                clearLocalStore();
                setTransactions([]);
                setBudgets([]);
                setBills([]);
                setLoans([]);
                setUdhaar([]);
                setGoals([]);
                notify('Local data cleared');
              }}
              onOpenTicket={(subject, message) => {
                setTickets((p) => [
                  { id: makeId('tkt'), userId: ownerId, subject, message, category: 'support', status: 'open', createdAt: getTodayISO() },
                  ...p,
                ]);
              }}
            />
          )}

          {section === 'admin' && (
            <AdminView
              isAdminAuthorized={isAdminUser}
              announcements={announcements}
              tickets={tickets}
              auditLogs={auditLogs}
              actorUid={ownerId}
              adConfig={adConfig}
              onUpdateAdConfig={(next) => {
                setAdConfig(next);
                notify('Ad monetization settings updated');
              }}
              onAddAnnouncement={(ann) => setAnnouncements((p) => [ann, ...p])}
              onToggleAnnouncement={(id) =>
                setAnnouncements((p) => p.map((a) => (a.id === id ? { ...a, active: !a.active } : a)))
              }
              onUpdateTicketStatus={(id, status) =>
                setTickets((p) => p.map((tk) => (tk.id === id ? { ...tk, status } : tk)))
              }
              onAddAudit={(log) => setAuditLogs((p) => [log, ...p])}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation (56px <= 15% of 844px) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 h-14 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {[
          { id: 'dashboard' as AppSection, label: 'Home', icon: LayoutDashboard },
          { id: 'expenses' as AppSection, label: 'Expenses', icon: TrendingDown },
          { id: 'bills' as AppSection, label: 'Bills', icon: Receipt },
          { id: 'udhaar' as AppSection, label: 'Udhaar', icon: BookOpen },
          { id: 'goals' as AppSection, label: 'Goals', icon: PiggyBank },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium ${
                active ? 'text-[#6D5DFB]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating + Quick Actions Button */}
      <div className="fixed bottom-18 lg:bottom-6 right-5 z-40 flex flex-col items-end gap-2">
        {fabOpen && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 flex flex-col min-w-[175px]">
            <button onClick={() => openQuickTx('expense')} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'addExpense')}</button>
            <button onClick={() => openQuickTx('income')} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'addIncome')}</button>
            <button onClick={() => openQuickTx('transfer')} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'transfer')}</button>
            <button onClick={() => { setSection('udhaar'); setFabOpen(false); }} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'addUdhaar')}</button>
            <button onClick={() => { setSection('bills'); setFabOpen(false); }} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'addBill')}</button>
            <button onClick={() => { setSection('loans'); setFabOpen(false); }} className="px-3 py-2 text-left text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{t(lang, 'addEmi')}</button>
          </div>
        )}
        <button
          onClick={() => setFabOpen((v) => !v)}
          aria-label="Quick add menu"
          className="w-13 h-13 rounded-full bg-[#6D5DFB] text-white shadow-lg hover:bg-[#5c4ee8] transition-transform active:scale-95 flex items-center justify-center"
        >
          <Plus className={`w-6 h-6 transition-transform ${fabOpen ? 'rotate-45' : ''}`} />
        </button>
      </div>

      {/* Undo Delete & Toast */}
      {(toast || deletedTx) && (
        <div className="fixed bottom-18 lg:bottom-6 left-4 right-20 sm:right-auto lg:left-72 z-40 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#172554] text-white text-xs shadow-lg">
          <span className="truncate">{toast || `Deleted "${deletedTx?.title}"`}</span>
          {deletedTx && (
            <button onClick={handleUndoDelete} className="inline-flex items-center gap-1 font-semibold text-[#14B8A6] hover:underline shrink-0">
              <Undo2 className="w-3.5 h-3.5" /> {t(lang, 'undo')}
            </button>
          )}
        </div>
      )}

      <OfflineIndicator />

      {txModalOpen && (
        <TransactionModal
          open={txModalOpen}
          onClose={() => { setTxModalOpen(false); setEditingTx(null); }}
          onSave={handleSaveTx}
          initialType={txModalType}
          editingTx={editingTx}
          existingTransactions={transactions}
          customCategories={customCategories}
          ownerId={ownerId}
          language={lang}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DailyKharchaApp />
    </ErrorBoundary>
  );
}
