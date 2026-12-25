import React from 'react';
import { Check } from 'lucide-react';
import type { UserPreferences } from '../types';

interface Props {
  preferences: UserPreferences;
  onChangePlan: (plan: 'free' | 'premium') => void;
}

export function PlansView({ preferences, onChangePlan }: Props) {
  const isPremium = preferences.plan === 'premium';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
          Plans & Subscription
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Transparent pricing. Your essential financial records always stay accessible even if you cancel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-500">For individuals & everyday tracking</p>
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-1">Free Plan</h3>
              <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
                ₹0 <span className="font-sans text-sm font-normal text-slate-500">/ forever</span>
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Basic daily expense & income tracking',
                'Monthly budget & spending indicators',
                'Bill reminders & Digital Udhaar Khata',
                'CSV exports & standard financial reports',
                'Up to 3 active savings goals',
                'Ad-supported experience',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#14B8A6] shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={() => onChangePlan('free')}
            disabled={!isPremium}
            className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-60 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {isPremium ? 'Cancel & Switch to Free' : 'Current Active Plan'}
          </button>
        </div>

        <div className="bg-[#172554] text-white rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-indigo-200">For families & power savers</p>
              <h3 className="font-display text-xl font-semibold mt-1">Premium Plan</h3>
              <p className="font-mono text-3xl font-semibold mt-2 tabular-nums">
                ₹99 <span className="font-sans text-sm font-normal text-indigo-200">/ month</span>
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-indigo-100">
              {[
                'Unlimited custom income & expense categories',
                'Advanced PDF, Excel & annual comparison reports',
                'Family household expense sharing & settlements',
                'Smart spending insights & receipt OCR scanning',
                'Unlimited savings goals & recurring automations',
                '100% Ad-Free experience',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#14B8A6] shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={() => onChangePlan('premium')}
            disabled={isPremium}
            className="w-full py-2.5 rounded-xl bg-[#6D5DFB] text-white text-sm font-medium disabled:opacity-75 hover:bg-[#5c4ee8] transition-colors"
          >
            {isPremium ? 'Premium Active' : 'Activate Premium Preview'}
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Note: Live payment processing is not enabled in this preview. Switching plans updates your app tier locally/in profile without charging any card or UPI account.
      </p>
    </div>
  );
}
