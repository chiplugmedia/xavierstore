import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Share, SquarePlus, X } from 'lucide-react';

/**
 * "Install Xavierstore App" card.
 * - Chrome / Edge / Android: uses the browser's install prompt (beforeinstallprompt).
 * - iPhone / iPad Safari: no install prompt exists, so it shows the two Share → Add to Home Screen steps.
 * - Hidden inside the native (Capacitor) app and when already installed.
 * - "Not now" hides it for 7 days.
 * Brand: black / white / silver, no blur, no hover effects.
 */

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const SNOOZE_KEY = 'logtek_install_snooze';
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 4000;

const isNativeApp = () => Boolean((window as any).Capacitor?.isNativePlatform?.());
const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIos = () => {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
};
const isIosSafari = () => isIos() && !/crios|fxios|edgios|opios/i.test(navigator.userAgent);
const snoozed = () => {
  try {
    const t = Number(localStorage.getItem(SNOOZE_KEY) || 0);
    return t > 0 && Date.now() - t < SNOOZE_MS;
  } catch {
    return false;
  }
};

export const InstallPrompt: React.FC = () => {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [mode, setMode] = useState<'prompt' | 'ios' | null>(null);

  useEffect(() => {
    if (isNativeApp()) return;

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if (isInstalled() || snoozed()) return;

    let timer: number | undefined;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMode('prompt'), SHOW_DELAY_MS);
    };
    const onInstalled = () => {
      setMode(null);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if (isIosSafari()) timer = window.setTimeout(() => setMode('ios'), SHOW_DELAY_MS);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  const notNow = () => {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now()));
    } catch {}
    setMode(null);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    setDeferred(null);
    setMode(null);
    if (outcome === 'dismissed') notNow();
  };

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          key="install"
          role="dialog"
          aria-label="Install Xavierstore App"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-[9998] mx-auto max-w-sm sm:inset-x-auto sm:right-5 sm:bottom-5"
        >
          <div className="relative rounded-2xl border border-black/10 bg-white p-4 text-[#09090B] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)] dark:border-white/10 dark:bg-[#111113] dark:text-white">
            <button
              type="button"
              onClick={notNow}
              aria-label="Close"
              className="absolute right-3 top-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#71717A] active:scale-95 dark:text-[#A1A1AA]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3.5 pr-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4F4F5] text-[#09090B] dark:bg-[#1C1C1F] dark:text-[#E4E4E7]">
                <Download className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold tracking-tight">Install Xavierstore App</p>
                {mode === 'prompt' ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                    Add to your home screen for quick access &amp; a better experience.
                  </p>
                ) : (
                  <ol className="mt-1.5 space-y-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    <li className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#09090B] dark:text-white">1.</span> Tap
                      <Share className="h-3.5 w-3.5 text-[#09090B] dark:text-white" />
                      <span className="font-semibold text-[#09090B] dark:text-white">Share</span> below
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#09090B] dark:text-white">2.</span> Choose
                      <SquarePlus className="h-3.5 w-3.5 text-[#09090B] dark:text-white" />
                      <span className="font-semibold text-[#09090B] dark:text-white">Add to Home Screen</span>
                    </li>
                  </ol>
                )}

                <div className="mt-3.5 flex items-center gap-2">
                  {mode === 'prompt' && (
                    <button
                      type="button"
                      onClick={install}
                      className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white active:scale-95 dark:bg-brand dark:text-white"
                    >
                      Install
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={notNow}
                    className="cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold text-[#71717A] active:scale-95 dark:text-[#A1A1AA]"
                  >
                    {mode === 'prompt' ? 'Not now' : 'Got it'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
