import React, { useState } from 'react';
import { ShieldCheck, Plus, Megaphone } from 'lucide-react';
import type { AdConfig, AdPlacementKey, Announcement, AuditLogEntry, SupportTicket } from '../types';
import { formatDateIN, getTodayISO, makeId } from '../utils/finance';
import { ADSENSE_CLIENT_REGEX, ADSENSE_SLOT_REGEX, getSafeHttpUrl } from './AdBannerSlot';

interface Props {
  isAdminAuthorized: boolean;
  announcements: Announcement[];
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  actorUid: string;
  adConfig: AdConfig;
  onUpdateAdConfig: (next: AdConfig) => void;
  onAddAnnouncement: (ann: Announcement) => void;
  onToggleAnnouncement: (id: string) => void;
  onUpdateTicketStatus: (id: string, status: SupportTicket['status']) => void;
  onAddAudit: (log: AuditLogEntry) => void;
}

export function AdminView({
  isAdminAuthorized,
  announcements,
  tickets,
  auditLogs,
  actorUid,
  adConfig,
  onUpdateAdConfig,
  onAddAnnouncement,
  onToggleAnnouncement,
  onUpdateTicketStatus,
  onAddAudit,
}: Props) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [draftAds, setDraftAds] = useState<AdConfig>(adConfig);
  const [adStatusMsg, setAdStatusMsg] = useState('');
  const [adErrorMsg, setAdErrorMsg] = useState('');
  const [flags, setFlags] = useState({
    receiptOcr: true,
    hindiVoice: true,
    familySharing: true,
    smartInsights: true,
  });

  if (!isAdminAuthorized) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto">
        <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Admin Access Restricted
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Sign in with the verified administrator account to manage announcements, support tickets, feature flags, and audit logs.
        </p>
      </div>
    );
  }

  const toggleFlag = (key: keyof typeof flags) => {
    setFlags((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      onAddAudit({
        id: makeId('aud'),
        actorUid,
        action: `Set ${key} to ${next[key]}`,
        target: 'feature_flags',
        createdAt: getTodayISO(),
      });
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
          Admin Operations Console
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Privacy rule enforced: Admins cannot view or query users&apos; private financial transactions.
        </p>
      </div>

      {/* Platform Aggregate Stats (no private data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Active Announcements</p>
          <p className="font-mono text-2xl font-semibold mt-1 tabular-nums">
            {announcements.filter((a) => a.active).length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Open Support Tickets</p>
          <p className="font-mono text-2xl font-semibold mt-1 tabular-nums">
            {tickets.filter((t) => t.status !== 'resolved').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Enabled Features</p>
          <p className="font-mono text-2xl font-semibold mt-1 tabular-nums">
            {Object.values(flags).filter(Boolean).length} / 4
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Audit Entries</p>
          <p className="font-mono text-2xl font-semibold mt-1 tabular-nums">{auditLogs.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Announcements */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold">App Announcements</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !message.trim()) return;
              onAddAnnouncement({
                id: makeId('ann'),
                title: title.trim(),
                message: message.trim(),
                active: true,
                createdAt: getTodayISO(),
              });
              setTitle('');
              setMessage('');
            }}
            className="space-y-2"
          >
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
            <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message visible to users" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium">
              <Plus className="w-3.5 h-3.5" /> Publish
            </button>
          </form>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {announcements.map((a) => (
              <li key={a.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-slate-500">{a.message}</p>
                </div>
                <button
                  onClick={() => onToggleAnnouncement(a.id)}
                  className="text-xs font-medium text-[#6D5DFB] hover:underline shrink-0"
                >
                  {a.active ? 'Hide' : 'Show'}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Feature Configuration */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Feature Configuration</h3>
          {(
            [
              ['receiptOcr', 'Receipt OCR Scanning'],
              ['hindiVoice', 'Hindi & English Voice Entry'],
              ['familySharing', 'Family Expense Groups'],
              ['smartInsights', 'Smart Spending Insights'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-sm cursor-pointer">
              <span>{label}</span>
              <input type="checkbox" checked={flags[key]} onChange={() => toggleFlag(key)} className="rounded text-[#6D5DFB]" />
            </label>
          ))}
        </div>
      </div>

      {/* Ad Monetization & Placements */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#6D5DFB]" />
              <h3 className="font-display text-base font-semibold">Ad Monetization &amp; Placements</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Connect a real Google AdSense Publisher ID or direct sponsor banner for Free-plan users. Premium users stay 100% ad-free automatically.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
            Status:{' '}
            <strong className="font-medium text-slate-900 dark:text-white">
              {adConfig.adsEnabled ? 'Active' : 'Paused'}
            </strong>
            {' · '}
            {ADSENSE_CLIENT_REGEX.test(adConfig.adsenseClientId.trim())
              ? 'AdSense Connected'
              : adConfig.sponsor.enabled && adConfig.sponsor.title.trim()
                ? 'Sponsor Active'
                : 'Ready / Not Configured'}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAdErrorMsg('');
            setAdStatusMsg('');

            const cleanClient = draftAds.adsenseClientId.trim();
            if (cleanClient && !ADSENSE_CLIENT_REGEX.test(cleanClient)) {
              setAdErrorMsg('AdSense Publisher ID must look like ca-pub-1234567890123456.');
              return;
            }

            const slotKeys: AdPlacementKey[] = ['dashboard', 'reports', 'udhaar'];
            for (const key of slotKeys) {
              const sid = draftAds.slots[key].slotId.trim();
              if (sid && !ADSENSE_SLOT_REGEX.test(sid)) {
                setAdErrorMsg(`Slot ID for "${key}" must be 6–16 digits only.`);
                return;
              }
            }

            if (draftAds.sponsor.enabled) {
              if (!draftAds.sponsor.title.trim()) {
                setAdErrorMsg('Enter a sponsor banner title or turn off Direct Sponsor.');
                return;
              }
              if (!getSafeHttpUrl(draftAds.sponsor.url)) {
                setAdErrorMsg('Sponsor URL must start with https:// or http://.');
                return;
              }
            }

            const normalized: AdConfig = {
              ...draftAds,
              adsenseClientId: cleanClient,
              slots: {
                dashboard: { ...draftAds.slots.dashboard, slotId: draftAds.slots.dashboard.slotId.trim() },
                reports: { ...draftAds.slots.reports, slotId: draftAds.slots.reports.slotId.trim() },
                udhaar: { ...draftAds.slots.udhaar, slotId: draftAds.slots.udhaar.slotId.trim() },
              },
              sponsor: {
                ...draftAds.sponsor,
                title: draftAds.sponsor.title.trim(),
                description: draftAds.sponsor.description.trim(),
                url: draftAds.sponsor.url.trim(),
                ctaLabel: draftAds.sponsor.ctaLabel.trim() || 'Learn More',
              },
            };

            onUpdateAdConfig(normalized);
            setDraftAds(normalized);
            onAddAudit({
              id: makeId('aud'),
              actorUid,
              action: `Updated ad config (enabled=${normalized.adsEnabled}, adsense=${Boolean(cleanClient)}, sponsor=${normalized.sponsor.enabled})`,
              target: 'ad_monetization',
              createdAt: getTodayISO(),
            });
            setAdStatusMsg('Ad settings saved.');
          }}
          className="space-y-4"
        >
          <label className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 text-sm cursor-pointer">
            <span>Enable Ads for Free Users</span>
            <input
              type="checkbox"
              checked={draftAds.adsEnabled}
              onChange={(e) => setDraftAds((prev) => ({ ...prev, adsEnabled: e.target.checked }))}
              className="rounded text-[#6D5DFB]"
            />
          </label>

          <div className="space-y-1.5">
            <label htmlFor="adsense-client-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Google AdSense Publisher ID (public web ID)
            </label>
            <input
              id="adsense-client-id"
              value={draftAds.adsenseClientId}
              onChange={(e) => setDraftAds((prev) => ({ ...prev, adsenseClientId: e.target.value }))}
              placeholder="ca-pub-XXXXXXXXXXXXXXXX"
              className="w-full sm:max-w-md px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                ['dashboard', 'Dashboard Placement'],
                ['reports', 'Reports Placement'],
                ['udhaar', 'Udhaar Khata Placement'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2"
              >
                <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={draftAds.slots[key].enabled}
                    onChange={(e) =>
                      setDraftAds((prev) => ({
                        ...prev,
                        slots: {
                          ...prev.slots,
                          [key]: { ...prev.slots[key], enabled: e.target.checked },
                        },
                      }))
                    }
                    className="rounded text-[#6D5DFB]"
                  />
                </label>
                <input
                  value={draftAds.slots[key].slotId}
                  onChange={(e) =>
                    setDraftAds((prev) => ({
                      ...prev,
                      slots: {
                        ...prev.slots,
                        [key]: { ...prev.slots[key], slotId: e.target.value },
                      },
                    }))
                  }
                  placeholder="AdSense Slot ID (digits)"
                  aria-label={`${label} AdSense Slot ID`}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <label className="flex items-center justify-between text-sm font-medium cursor-pointer">
              <span>Direct Sponsor / Affiliate Banner (Fallback)</span>
              <input
                type="checkbox"
                checked={draftAds.sponsor.enabled}
                onChange={(e) =>
                  setDraftAds((prev) => ({
                    ...prev,
                    sponsor: { ...prev.sponsor, enabled: e.target.checked },
                  }))
                }
                className="rounded text-[#6D5DFB]"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={draftAds.sponsor.title}
                onChange={(e) =>
                  setDraftAds((prev) => ({
                    ...prev,
                    sponsor: { ...prev.sponsor, title: e.target.value },
                  }))
                }
                placeholder="Sponsor headline"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                value={draftAds.sponsor.url}
                onChange={(e) =>
                  setDraftAds((prev) => ({
                    ...prev,
                    sponsor: { ...prev.sponsor, url: e.target.value },
                  }))
                }
                placeholder="https://sponsor-link.example"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                value={draftAds.sponsor.description}
                onChange={(e) =>
                  setDraftAds((prev) => ({
                    ...prev,
                    sponsor: { ...prev.sponsor, description: e.target.value },
                  }))
                }
                placeholder="Short offer description"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <input
                value={draftAds.sponsor.ctaLabel}
                onChange={(e) =>
                  setDraftAds((prev) => ({
                    ...prev,
                    sponsor: { ...prev.sponsor, ctaLabel: e.target.value },
                  }))
                }
                placeholder="Button label (e.g. Open Offer)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          {adErrorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{adErrorMsg}</p>}
          {adStatusMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{adStatusMsg}</p>}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0"
            >
              Save Ad Settings
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Web/PWA uses Google AdSense. For Play Store or App Store native builds, integrate Google AdMob.
            </p>
          </div>
        </form>
      </div>

      {/* Support Tickets */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-semibold">User Support Tickets</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {tickets.map((tk) => (
            <div key={tk.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{tk.subject}</p>
                <p className="text-xs text-slate-500">{tk.message} · {formatDateIN(tk.createdAt)}</p>
              </div>
              <select
                value={tk.status}
                onChange={(e) => onUpdateTicketStatus(tk.id, e.target.value as SupportTicket['status'])}
                aria-label={`Status for ${tk.subject}`}
                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Audit Logs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-semibold">Audit Trail (Append-Only)</h3>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {auditLogs.map((log) => (
            <li key={log.id} className="py-2 flex items-center justify-between gap-3 text-slate-600 dark:text-slate-400">
              <span>{log.action} · {log.target}</span>
              <span className="font-mono tabular-nums">{formatDateIN(log.createdAt)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
