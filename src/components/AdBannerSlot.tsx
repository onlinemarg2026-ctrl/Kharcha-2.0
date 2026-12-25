import React, { useEffect, useRef } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import type { AdConfig, AdPlacementKey, Language } from '../types';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{10,20}$/;
export const ADSENSE_SLOT_REGEX = /^\d{6,16}$/;

export function getSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface Props {
  placement: AdPlacementKey;
  adConfig: AdConfig;
  isPremium: boolean;
  language: Language;
  onUpgrade: () => void;
}

export function AdBannerSlot({
  placement,
  adConfig,
  isPremium,
  language,
  onUpgrade,
}: Props) {
  const insRef = useRef<HTMLModElement | null>(null);
  const slotConfig = adConfig.slots[placement];
  const clientId = adConfig.adsenseClientId.trim();
  const slotId = slotConfig?.slotId?.trim() || '';

  const canRenderAdSense =
    !isPremium &&
    adConfig.adsEnabled &&
    Boolean(slotConfig?.enabled) &&
    ADSENSE_CLIENT_REGEX.test(clientId) &&
    ADSENSE_SLOT_REGEX.test(slotId);

  useEffect(() => {
    if (!canRenderAdSense) return;

    const existingScript = document.getElementById('adsbygoogle-js') as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'adsbygoogle-js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.appendChild(script);
    }

    try {
      const el = insRef.current;
      if (el && !el.getAttribute('data-adsbygoogle-status')) {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch {
      // Ad blockers or offline environments may prevent AdSense initialization safely.
    }
  }, [canRenderAdSense, clientId, slotId]);

  if (isPremium || !adConfig.adsEnabled || !slotConfig?.enabled) {
    return null;
  }

  // Mode A: Real Google AdSense unit
  if (canRenderAdSense) {
    return (
      <section
        aria-label={language === 'hi' ? 'विज्ञापन' : 'Advertisement'}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4"
      >
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mb-2">
          {language === 'hi' ? 'विज्ञापन' : 'Advertisement'}
        </p>
        <div className="min-h-[90px] w-full overflow-hidden rounded-xl">
          <ins
            ref={insRef}
            className="adsbygoogle block w-full"
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </section>
    );
  }

  // Mode B: Direct sponsor / affiliate banner
  const sponsorUrl = adConfig.sponsor.enabled ? getSafeHttpUrl(adConfig.sponsor.url) : null;
  if (adConfig.sponsor.enabled && adConfig.sponsor.title.trim() && sponsorUrl) {
    return (
      <section
        aria-label={language === 'hi' ? 'प्रायोजित संदेश' : 'Sponsored'}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {language === 'hi' ? 'प्रायोजित' : 'Sponsored'}
          </p>
          <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
            {adConfig.sponsor.title.trim()}
          </p>
          {adConfig.sponsor.description.trim() && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
              {adConfig.sponsor.description.trim()}
            </p>
          )}
        </div>
        <a
          href={sponsorUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#172554] dark:bg-[#6D5DFB] text-white text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <span>{adConfig.sponsor.ctaLabel.trim() || (language === 'hi' ? 'देखें' : 'Learn More')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>
    );
  }

  // Mode C: Clean house banner promoting Ad-Free Premium (honest ready state)
  return (
    <section
      aria-label={language === 'hi' ? 'विज्ञापन स्थान' : 'Ad Space'}
      data-testid={`ad-slot-${placement}`}
      className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
          {language === 'hi'
            ? 'विज्ञापन स्थान · AdSense या स्पॉन्सर के लिए तैयार'
            : 'Ad Space · Ready for AdSense / Sponsor'}
        </p>
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 mt-0.5">
          {language === 'hi'
            ? 'खर्चा 2.0 Premium से बिना विज्ञापनों के तेज़ अनुभव पाएं — ₹99/माह'
            : 'Enjoy Kharcha 2.0 100% ad-free with Premium — ₹99/month'}
        </p>
      </div>
      <button
        type="button"
        onClick={onUpgrade}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#172554] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#6D5DFB]" />
        <span>{language === 'hi' ? 'विज्ञापन हटाएं' : 'Go Ad-Free'}</span>
      </button>
    </section>
  );
}
