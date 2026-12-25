import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BillReminder,
  CategoryBudget,
  CustomCategory,
  LoanRecord,
  SavingsGoal,
  Transaction,
  UdhaarEntry,
  UserPreferences,
} from '../types';

const STORAGE_KEY = 'daily_kharcha_local_v1';

export interface LocalStoreData {
  preferences: UserPreferences;
  transactions: Transaction[];
  budgets: CategoryBudget[];
  bills: BillReminder[];
  loans: LoanRecord[];
  udhaar: UdhaarEntry[];
  goals: SavingsGoal[];
  customCategories: CustomCategory[];
}

export function loadLocalStore(): Partial<LocalStoreData> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<LocalStoreData>;
  } catch {
    return null;
  }
}

export function saveLocalStore(data: LocalStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearLocalStore(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// Strip undefined properties and local-only blob previews before writing to Firestore
function sanitizeForFirestore<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || k === 'receiptPreview' || k === 'payments' || k === 'history') continue;
    out[k] = v;
  }
  return out;
}

export async function syncUserProfileToCloud(uid: string, prefs: UserPreferences, isNew = false) {
  const ref = doc(db, 'users', uid);
  const payload = {
    uid,
    displayName: prefs.displayName.slice(0, 100) || 'Kharcha 2.0 User',
    photoUrl: prefs.photoUrl.slice(0, 500) || '',
    language: prefs.language,
    theme: prefs.theme,
    currency: 'INR',
    monthlyBudget: Math.max(0, Number(prefs.monthlyBudget) || 0),
    dailyLimit: Math.max(0, Number(prefs.dailyLimit) || 0),
    weeklyLimit: Math.max(0, Number(prefs.weeklyLimit) || 0),
    plan: prefs.plan,
    analyticsConsent: Boolean(prefs.analyticsConsent),
    emailAlerts: Boolean(prefs.emailAlerts),
    billReminders: Boolean(prefs.billReminders),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await setDoc(ref, { ...payload, createdAt: snap.data().createdAt || serverTimestamp() });
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchUserCloudBundle(uid: string) {
  const loadCol = async <T>(sub: string): Promise<T[]> => {
    const path = `users/${uid}/${sub}`;
    try {
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...d.data() } as T));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    const [transactions, budgets, bills, loans, udhaar, goals, customCategories] = await Promise.all([
      loadCol<Transaction>('transactions'),
      loadCol<CategoryBudget>('budgets'),
      loadCol<BillReminder>('bills'),
      loadCol<LoanRecord>('loans'),
      loadCol<UdhaarEntry>('udhaar'),
      loadCol<SavingsGoal>('goals'),
      loadCol<CustomCategory>('categories'),
    ]);
    return {
      profile: profileSnap.exists() ? (profileSnap.data() as Partial<UserPreferences>) : null,
      transactions,
      budgets,
      bills,
      loans,
      udhaar,
      goals,
      customCategories,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function upsertUserSubdoc(
  uid: string,
  subcollection: 'transactions' | 'budgets' | 'bills' | 'loans' | 'udhaar' | 'goals' | 'categories',
  item: { id: string } & Record<string, unknown>,
  isCreate: boolean,
) {
  const path = `users/${uid}/${subcollection}/${item.id}`;
  const clean = sanitizeForFirestore({ ...item, ownerId: uid });
  try {
    const ref = doc(db, 'users', uid, subcollection, item.id);
    if (subcollection === 'categories') {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp() });
      return;
    }
    if (isCreate) {
      await setDoc(ref, { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      const existingSnap = await getDoc(ref);
      const createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
      await setDoc(ref, { ...clean, createdAt, updatedAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUserSubdoc(
  uid: string,
  subcollection: 'transactions' | 'budgets' | 'bills' | 'loans' | 'udhaar' | 'goals' | 'categories',
  docId: string,
) {
  const path = `users/${uid}/${subcollection}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
