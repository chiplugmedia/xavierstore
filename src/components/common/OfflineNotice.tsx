import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CLEAN_BASE_URL } from '../../services/api';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

/**
 * Connection status popup.
 * - Offline: a card pinned to the bottom on phones (thumb reach) and top-centre on larger screens,
 *   with a live "Try again" button. It checks again automatically every 10 s.
 * - Back online: a small pill that disappears after 2.5 s.
 * Brand: black / white / silver, no blur, no hover effects.
 */
export const OfflineNotice: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  const [reconnected, setReconnected] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [stillOffline, setStillOffline] = useState<boolean>(false);
  const hideTimer = useRef<number | undefined>(undefined);

  const showBackOnline = useCallback(() => {
    setIsOffline(false);
    setStillOffline(false);
    setReconnected(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setReconnected(false), 2500);
  }, []);

  useEffect(() => {
    const handleOnline = () => showBackOnline();
    const handleOffline = () => {
      window.clearTimeout(hideTimer.current);
      setReconnected(false);
      setStillOffline(false);
      setIsOffline(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearTimeout(hideTimer.current);
    };
  }, [showBackOnline]);

  const check = useCallback(async (manual: boolean) => {
    if (manual) setIsChecking(true);
    try {
      const controller = new AbortController();
      const t = window.setTimeout(() => controller.abort(), 4000);
      await fetch(`${CLEAN_BASE_URL}/api/health`, { method: 'HEAD', cache: 'no-store', signal: controller.signal });
      window.clearTimeout(t);
      showBackOnline();
    } catch {
      if (manual) setStillOffline(true);
    } finally {
      if (manual) setIsChecking(false);
    }
  }, [showBackOnline]);

  // Quietly re-check every 10 s while offline (some phones never fire the "online" event)
  useEffect(() => {
    if (!isOffline) return;
    const id = window.setInterval(() => { void check(false); }, 10000);
    return () => window.clearInterval(id);
  }, [isOffline, check]);

  return (
    <AnimatePresence>
      {isOffline && (
        <motion.div
          key="offline"
          role="alert"
          aria-live="assertive"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-[9999] mx-auto max-w-md sm:bottom-auto sm:top-4"
        >
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-white text-[#09090B] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)] dark:border-white/10 dark:bg-[#111113] dark:text-white">
            {/* silver hairline */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#A1A1AA] via-[#E4E4E7] to-[#A1A1AA]" />

            <div className="flex items-start gap-3.5 p-4">
              <div className="relative shrink-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
                  <WifiOff className="h-5 w-5" />
                </div>
                <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A1A1AA] opacity-70 motion-reduce:hidden" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-[#71717A] dark:border-[#111113]" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold tracking-tight">You're offline</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  {stillOffline
                    ? 'Still no connection. Check your mobile data or Wi-Fi.'
                    : 'Turn on mobile data or Wi-Fi. We’ll reconnect you automatically.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/5 bg-[#FAFAFA] px-4 py-2.5 dark:border-white/5 dark:bg-[#0B0B0D]">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#A1A1AA]" />
                {isChecking ? 'Checking connection…' : 'Your balance and orders are safe'}
              </span>
              <button
                type="button"
                onClick={() => check(true)}
                disabled={isChecking}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[11px] font-bold text-white transition-transform active:scale-95 disabled:opacity-60 dark:bg-brand dark:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                {isChecking ? 'Checking' : 'Try again'}
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {reconnected && !isOffline && (
        <motion.div
          key="online"
          role="status"
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[9999] flex justify-center"
        >
          <div className="flex items-center gap-2 rounded-full border border-black/10 bg-brand py-1.5 pl-1.5 pr-3.5 text-xs font-semibold text-white shadow-lg dark:border-white/10 dark:bg-brand dark:text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 dark:bg-black/10">
              <Wifi className="h-3.5 w-3.5" />
            </span>
            Back online
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
