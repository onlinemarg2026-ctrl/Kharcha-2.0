import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';

interface Props {
  language?: Language;
  variant?: 'sidebar' | 'button';
}

export function PWAInstallButton({ language = 'en', variant = 'button' }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = isInstallable
    ? language === 'hi'
      ? 'ऐप इंस्टॉल करें'
      : 'Install App'
    : isIOS
      ? language === 'hi'
        ? 'iPhone पर इंस्टॉल करें'
        : 'Install on iOS'
      : language === 'hi'
        ? 'Android ऐप / APK गाइड'
        : 'Install / Android APK';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'sidebar'
            ? 'w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#172554] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap'
            : 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{label}</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {isIOS ? 'Install on iPhone / iPad' : 'Install on Android or Convert to APK'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Kharcha 2.0 is ready as an installable app with offline support.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
                  <li>Tap the <strong>Share</strong> button in Safari.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to launch Kharcha 2.0 like a native app.</li>
                </ol>
              ) : (
                <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Option 1 — Direct Install on Android (Instant)
                    </p>
                    <p>
                      Open the published Kharcha 2.0 URL in Chrome on Android, tap the 3-dot menu, and choose <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Option 2 — Download Signed .APK / Play Store .AAB
                    </p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Publish this app to get your public HTTPS URL.</li>
                      <li>Open <strong>pwabuilder.com</strong> in your browser and paste that URL.</li>
                      <li>Click <strong>Package for stores → Android</strong> to download your signed <strong>.apk</strong> (for direct install) or <strong>.aab</strong> (for Google Play Store).</li>
                    </ol>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
