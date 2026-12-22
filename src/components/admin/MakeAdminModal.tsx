import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Crown, KeyRound, Loader2, LogOut, ShieldCheck, ShieldMinus, Users, Wallet, X } from 'lucide-react';

/**
 * Confirmation sheet for granting / removing admin access.
 * Granting asks the admin to type the username, because an admin can do everything.
 */

type Mode = 'promote' | 'demote';

interface Props {
  user: any | null;
  mode: Mode;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const fullName = (u: any) => [u?.firstname, u?.lastname].filter(Boolean).join(' ') || u?.username || '';
const initials = (u: any) =>
  (fullName(u)
    .split(/\s+/)
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2) || '?'
  ).toUpperCase();

const POWERS = [
  { icon: Users, text: 'See, edit, ban and delete every user' },
  { icon: Wallet, text: 'Change wallet balances, refunds and deposits' },
  { icon: KeyRound, text: 'Read and replace payment and supplier API keys' },
  { icon: Crown, text: 'Make other users admin, or remove them' },
];

export const MakeAdminModal: React.FC<Props> = ({ user, mode, busy, onConfirm, onClose }) => {
  const [typed, setTyped] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const promote = mode === 'promote';
  const matches = !promote || typed.trim().toLowerCase() === String(user?.username || '').toLowerCase();

  useEffect(() => {
    setTyped('');
    if (user) setTimeout(() => inputRef.current?.focus(), 250);
  }, [user, mode]);

  useEffect(() => {
    if (!user) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [user, busy, onClose]);

  return createPortal(
    <AnimatePresence>
      {user && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !busy && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="make-admin-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-md overflow-hidden rounded-t-[2rem] bg-white shadow-2xl dark:bg-[#111113] sm:rounded-[2rem]"
          >
            {/* Hero */}
            <div
              className={`relative overflow-hidden px-6 pb-14 pt-6 text-white ${
                promote ? 'bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#1E40AF]' : 'bg-gradient-to-br from-zinc-800 via-zinc-900 to-black'
              }`}
            >
              {/* decorative rings */}
              <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border-[18px] border-white/10" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label="Close"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-[11px] font-black uppercase tracking-[0.25em] text-white/70">{promote ? 'Grant access' : 'Remove access'}</p>
              <h2 id="make-admin-title" className="mt-1 text-2xl font-black leading-tight">
                {promote ? 'Make this user an admin?' : 'Remove admin access?'}
              </h2>

              {/* user → shield */}
              <div className="mt-5 flex items-center gap-3">
                <div className="flex items-center gap-3 rounded-2xl bg-white/15 py-2 pl-2 pr-4 backdrop-blur">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-base font-black text-zinc-900">{initials(user)}</span>
                  <span className="min-w-0">
                    <span className="block max-w-[10rem] truncate text-sm font-bold">{fullName(user)}</span>
                    <span className="block max-w-[10rem] truncate text-xs text-white/75">@{user.username}</span>
                  </span>
                </div>
                <motion.span
                  initial={{ x: -6, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2, repeat: Infinity, repeatType: 'reverse', duration: 0.8 }}
                  aria-hidden="true"
                >
                  <ArrowRight className="h-5 w-5 text-white/80" />
                </motion.span>
                <motion.span
                  initial={{ rotate: -20, scale: 0.6 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 14 }}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg"
                >
                  {promote ? <ShieldCheck className="h-6 w-6 text-[#2563EB]" /> : <ShieldMinus className="h-6 w-6 text-zinc-800" />}
                </motion.span>
              </div>
            </div>

            {/* Body (pulled up over the hero) */}
            <div className="relative -mt-8 rounded-t-[1.75rem] bg-white px-6 pb-6 pt-5 dark:bg-[#111113]">
              {promote ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">They will be able to</p>
                  <ul className="mt-2 space-y-2">
                    {POWERS.map(({ icon: Icon, text }, i) => (
                      <motion.li
                        key={text}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                        className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:bg-white/[0.04] dark:text-zinc-200"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {text}
                      </motion.li>
                    ))}
                  </ul>
                  <label className="mt-4 block">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      Type <b className="font-mono text-zinc-900 dark:text-white">{user.username}</b> to confirm
                    </span>
                    <input
                      ref={inputRef}
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && matches && !busy && onConfirm()}
                      autoComplete="off"
                      spellCheck={false}
                      className={`mt-1 w-full rounded-xl border bg-zinc-50 px-3.5 py-2.5 font-mono text-sm text-zinc-900 outline-none transition-colors dark:bg-white/[0.03] dark:text-white ${
                        typed && !matches ? 'border-rose-300 dark:border-rose-500/40' : matches && typed ? 'border-emerald-400' : 'border-zinc-200 focus:border-[#2563EB] dark:border-white/10'
                      }`}
                    />
                  </label>
                  <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">They are signed out now and get admin access the next time they log in.</p>
                </>
              ) : (
                <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700 dark:bg-white/[0.04] dark:text-zinc-200">
                  <LogOut className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                  <span>
                    <b>@{user.username}</b> becomes a normal user, is signed out on every device, and loses the admin dashboard straight away.
                  </span>
                </div>
              )}

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  className="flex-1 rounded-xl border border-zinc-200 py-3 text-sm font-bold text-zinc-700 transition active:scale-[0.98] disabled:opacity-50 dark:border-white/10 dark:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={busy || !matches}
                  className={`flex flex-[1.4] items-center justify-center gap-2 rounded-xl py-3 text-sm font-black text-white shadow-lg transition active:scale-[0.98] disabled:opacity-40 ${
                    promote ? 'bg-[#2563EB] shadow-[#2563EB]/30 hover:bg-[#1D4ED8]' : 'bg-rose-600 shadow-rose-600/30 hover:bg-rose-700'
                  }`}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : promote ? <ShieldCheck className="h-4 w-4" /> : <ShieldMinus className="h-4 w-4" />}
                  {promote ? 'Make admin' : 'Remove admin'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default MakeAdminModal;
