import React, { useRef, useState } from 'react';
import { Download, LogIn, LogOut, Moon, Smartphone, Sun, Trash2, Upload } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserPreferences } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  preferences: UserPreferences;
  user: User | null;
  onUpdate: (patch: Partial<UserPreferences>) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => void;
  onResetAllData: () => void;
  onOpenTicket: (subject: string, message: string) => void;
}

export function SettingsView({
  preferences,
  user,
  onUpdate,
  onSignInGoogle,
  onSignOut,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  onOpenTicket,
}: Props) {
  const [name, setName] = useState(preferences.displayName);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [ticketSent, setTicketSent] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1_000_000) return;
    const reader = new FileReader();
    reader.onload = () => onUpdate({ photoUrl: String(reader.result || '') });
    reader.readAsDataURL(file);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onImportBackup(String(reader.result || ''));
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
          Settings & Security
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your profile, language, appearance, privacy consent, and backups
        </p>
      </div>

      {/* Account & Cloud Sync */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={preferences.photoUrl || '/src/assets/images/default_user_avatar_1798208431069.jpg'}
              alt="Profile avatar"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {user ? user.displayName || preferences.displayName : preferences.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user ? `${user.email} · Cloud synced` : 'Local-only guest mode'}
              </p>
              <button
                onClick={() => photoRef.current?.click()}
                className="text-xs font-medium text-[#6D5DFB] hover:underline mt-1"
              >
                Change photo
              </button>
              <input ref={photoRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </div>
          </div>

          {user ? (
            <button
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          ) : (
            <button
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-sm font-medium"
            >
              <LogIn className="w-4 h-4" /> Sign in with Google
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="prof-name" className="block text-xs text-slate-500 mb-1">Display Name</label>
            <input
              id="prof-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button
            onClick={() => onUpdate({ displayName: name.trim() || preferences.displayName })}
            className="px-4 py-2 rounded-xl bg-[#14B8A6] text-white text-sm font-medium"
          >
            Save Profile
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Security notice: Kharcha 2.0 never asks for or stores bank passwords, UPI PINs, card CVVs, or OTPs.
        </p>
      </div>

      {/* Appearance & Language */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-white">Language / भाषा</p>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              onClick={() => onUpdate({ language: 'en' })}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium ${preferences.language === 'en' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              English
            </button>
            <button
              onClick={() => onUpdate({ language: 'hi' })}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium ${preferences.language === 'hi' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              हिंदी (Hindi)
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-white">Theme Mode</p>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              onClick={() => onUpdate({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium ${preferences.theme === 'light' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}
            >
              <Sun className="w-3.5 h-3.5" /> Light
            </button>
            <button
              onClick={() => onUpdate({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium ${preferences.theme === 'dark' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600'}`}
            >
              <Moon className="w-3.5 h-3.5" /> Dark
            </button>
          </div>
        </div>
      </div>

      {/* Install Mobile App / Android APK */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#6D5DFB]" />
              <h3 className="font-display text-base font-semibold">Mobile App Install &amp; Android APK</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kharcha 2.0 includes a PWA manifest, adaptive icons, and offline caching — install it directly on Android/iOS or wrap your published HTTPS URL into a signed <strong>.apk</strong> / <strong>.aab</strong> via PWABuilder.
            </p>
          </div>
          <PWAInstallButton language={preferences.language} variant="button" />
        </div>
        <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal list-inside pt-2 border-t border-slate-100 dark:border-slate-800">
          <li>Publish Kharcha 2.0 to get a live public HTTPS URL.</li>
          <li>Open <strong>pwabuilder.com</strong>, enter your URL, and select <strong>Package for stores → Android</strong>.</li>
          <li>Download the generated <strong>.apk</strong> (direct sideload install) or <strong>.aab</strong> (Google Play Store upload).</li>
        </ol>
      </div>

      {/* Privacy & Notification Preferences */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="font-display text-base font-semibold">Privacy & Notification Preferences</h3>
        <label className="flex items-center justify-between text-sm py-1 cursor-pointer">
          <span>Bill & EMI due date reminders</span>
          <input type="checkbox" checked={preferences.billReminders} onChange={(e) => onUpdate({ billReminders: e.target.checked })} className="rounded text-[#6D5DFB]" />
        </label>
        <label className="flex items-center justify-between text-sm py-1 cursor-pointer">
          <span>Weekly spending digest alerts</span>
          <input type="checkbox" checked={preferences.emailAlerts} onChange={(e) => onUpdate({ emailAlerts: e.target.checked })} className="rounded text-[#6D5DFB]" />
        </label>
        <label className="flex items-center justify-between text-sm py-1 cursor-pointer">
          <span>Anonymous usage analytics consent</span>
          <input type="checkbox" checked={preferences.analyticsConsent} onChange={(e) => onUpdate({ analyticsConsent: e.target.checked })} className="rounded text-[#6D5DFB]" />
        </label>
      </div>

      {/* Help & Support Ticket */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ticketSubject.trim() || !ticketMsg.trim()) return;
          onOpenTicket(ticketSubject.trim(), ticketMsg.trim());
          setTicketSubject('');
          setTicketMsg('');
          setTicketSent(true);
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-3"
      >
        <h3 className="font-display text-base font-semibold">Help & Support</h3>
        <input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        <textarea value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} rows={2} placeholder="Describe your question or feedback (do not include sensitive bank details)..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        <div className="flex items-center justify-between">
          {ticketSent ? <span className="text-xs text-teal-600">Support ticket submitted.</span> : <span />}
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium">Submit Ticket</button>
        </div>
      </form>

      {/* Backup & Account Deletion */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-base font-semibold">Backup, Data Export & Reset</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={onExportBackup} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>
          <button onClick={() => importRef.current?.click()} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
            <Upload className="w-4 h-4" /> Restore Backup
          </button>
          <input ref={importRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-rose-700 dark:text-rose-400">Delete Local Data / Reset Account</p>
            <p className="text-xs text-slate-500">This removes all locally cached transactions and preferences.</p>
          </div>
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-medium">
              <Trash2 className="w-3.5 h-3.5" /> Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 text-xs text-slate-500">Cancel</button>
              <button onClick={() => { onResetAllData(); setConfirmDelete(false); }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium">
                Confirm Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
