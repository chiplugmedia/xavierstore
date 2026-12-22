import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Wallet, Plus, X, Loader2, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { dashboardService } from '../../services/api';
import { Modal, DialogTitle } from '@/components/ui/dialog';

/* Shared building blocks for the dashboard "service" pages (Buy Number, Pay Bills…) */

export const formatNaira = (v: number) =>
  `₦${v.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const cardCls = 'rounded-3xl border border-zinc-200 dark:border-white/[0.07] bg-white dark:bg-[#111113]';

export const fieldCls =
  'w-full rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all focus:border-brand dark:focus:border-brand focus:ring-4 focus:ring-brand/5 dark:focus:ring-brand/5';

/** Wallet balance from the dashboard stats endpoint */
export const useWalletBalance = () => {
  const [balance, setBalance] = useState<number | null>(null);
  const reload = async () => {
    try {
      const res = await dashboardService.getStats();
      const data = res.data?.data || res.data;
      setBalance(Number(data?.availableBalance || 0));
    } catch {
      setBalance((b) => b ?? 0);
    }
  };
  useEffect(() => {
    reload();
  }, []);
  return { balance, reload };
};

export const PageHeader: React.FC<{
  icon: React.ElementType;
  title: string;
  subtitle: string;
  onRefresh?: () => Promise<void> | void;
}> = ({ icon: Icon, title, subtitle, onRefresh }) => {
  const [spinKey, setSpinKey] = useState(0);
  const [busy, setBusy] = useState(false);
  return (
    <header className="dx-reveal flex items-start justify-between gap-3" style={{ ['--d' as any]: '0ms' }}>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <span className="relative shrink-0">
          <span className="dx-pulse-ring absolute inset-0 rounded-2xl" />
          <span className="dx-accent dx-float relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl shadow-xl shadow-black/20">
            <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
          </span>
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-[clamp(1.35rem,5vw,2rem)] font-extrabold tracking-tight">
            <span className="dx-gradient-text">{title}</span>
          </h1>
          <p className="truncate text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        </div>
      </div>
      {onRefresh && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setSpinKey((k) => k + 1);
            await onRefresh();
            setBusy(false);
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 sm:px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-white transition-all active:scale-95 disabled:opacity-60"
        >
          <RefreshCw key={spinKey} className={`h-4 w-4 ${spinKey ? 'dx-spin-once' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      )}
    </header>
  );
};

export const WalletCard: React.FC<{ balance: number | null; spend?: number; delay?: number }> = ({ balance, spend = 0, delay = 200 }) => {
  const insufficient = balance !== null && spend > balance;
  return (
    <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: `${delay}ms` }}>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
        <Wallet className="h-3.5 w-3.5" /> Wallet balance
      </p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <p className="truncate text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">
          {balance === null ? <span className="inline-block h-7 w-32 animate-pulse rounded-md bg-zinc-100 dark:bg-white/[0.06]" /> : formatNaira(balance)}
        </p>
        <Link
          to="/dashboard/deposit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand dark:bg-brand px-4 py-2 text-xs font-bold text-white dark:text-white transition-transform active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </Link>
      </div>
      {balance !== null && spend > 0 && (
        <p className={`mt-1 text-[11px] font-medium ${insufficient ? 'text-rose-500' : 'text-zinc-500 dark:text-zinc-400'}`}>
          {insufficient ? 'Not enough for this purchase' : `${formatNaira(balance - spend)} left after purchase`}
        </p>
      )}
    </section>
  );
};

/** Numbered step heading that flips to a check when done */
export const StepTitle: React.FC<{ n: number; done?: boolean; title: string; extra?: React.ReactNode }> = ({ n, done, title, extra }) => (
  <div className="mb-3 flex items-center gap-2.5">
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-500 ${
        done ? 'dx-accent' : 'border border-zinc-300 dark:border-white/15 text-zinc-500 dark:text-zinc-400'
      }`}
    >
      {done ? '✓' : n}
    </span>
    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{title}</h3>
    {extra && <span className="ml-auto truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{extra}</span>}
  </div>
);

/** True for the backend's "not enough money" error (used when the shown balance was out of date) */
export const isInsufficientError = (msg?: string | null) => !!msg && /insufficient|not enough (money|funds|balance)|fund your wallet/i.test(msg);

const REDIRECT_SECONDS = 5;

/**
 * "Insufficient Funds" notice shown when a user tries to buy without enough balance.
 * Explains the shortfall, then takes them to Add Funds (pre-filled with what's missing)
 * after a short countdown — or straight away with the button. Cancel keeps them here.
 */
export const InsufficientFundsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  balance: number | null;
  total: number;
}> = ({ open, onClose, balance, total }) => {
  const navigate = useNavigate();
  const [left, setLeft] = useState(REDIRECT_SECONDS);
  const shortfall = Math.max(0, total - (balance || 0));
  // Deposit minimum is ₦100 — round the suggestion up to a whole naira
  const suggest = Math.max(100, Math.ceil(shortfall));
  const go = () => navigate(`/dashboard/deposit?amount=${suggest}`);

  useEffect(() => {
    if (!open) return;
    setLeft(REDIRECT_SECONDS);
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (open && left <= 0) go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, left]);

  return (
    <Modal open={open} onClose={onClose} titleInChildren zIndex={90} className="text-center sm:max-w-sm dark:bg-[#111113]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
          <Wallet className="h-7 w-7" />
        </span>
        <DialogTitle className="mt-4 text-xl font-extrabold tracking-tight">Insufficient Funds</DialogTitle>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">You don’t have enough in your wallet for this purchase.</p>

        <dl className="mt-5 space-y-2 rounded-2xl bg-zinc-50 p-4 text-left text-sm dark:bg-white/[0.03]">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500 dark:text-zinc-400">Your balance</dt>
            <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">{formatNaira(balance || 0)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500 dark:text-zinc-400">This purchase</dt>
            <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">{formatNaira(total)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-zinc-200 pt-2 dark:border-white/[0.06]">
            <dt className="font-semibold text-zinc-900 dark:text-white">You need</dt>
            <dd className="font-extrabold tabular-nums text-rose-600 dark:text-rose-400">{formatNaira(shortfall)}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={go}
          className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold active:scale-95"
        >
          <Plus className="h-4 w-4" /> Deposit now <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
          Taking you to Add Funds in {Math.max(0, left)}s…
        </p>
        <div className="mx-auto mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear dark:bg-brand"
            style={{ width: `${(Math.max(0, left) / REDIRECT_SECONDS) * 100}%` }}
          />
        </div>
        <button type="button" onClick={onClose} className="mt-4 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
          Cancel, stay here
        </button>
    </Modal>
  );
};

/** Result of a purchase: 'ok' locks the sheet and can show a follow-up action, 'err' lets the user retry. */
export type ConfirmResult = { tone: 'ok' | 'err' | 'info'; text: string; action?: React.ReactNode };

/**
 * Bottom sheet (mobile) / centered dialog (desktop) used to confirm a purchase.
 * `onConfirm` resolves to a message (string = success) or a ConfirmResult.
 */
export const ConfirmSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  header: React.ReactNode;
  rows: [string, React.ReactNode][];
  total: number;
  balance: number | null;
  cta: string;
  ctaIcon: React.ElementType;
  onConfirm: () => Promise<string | ConfirmResult>;
}> = ({ open, onClose, header, rows, total, balance, cta, ctaIcon: CtaIcon, onConfirm }) => {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const [nsf, setNsf] = useState(false);
  const msg = result?.text ?? null;
  const locked = result?.tone === 'ok';

  useEffect(() => {
    if (open) setResult(null);
  }, [open]);

  const insufficient = balance !== null && total > balance;

  return (
    <>
    <Modal open={open} onClose={onClose} dismissible={!busy} srTitle={cta} zIndex={70} className="dark:bg-[#111113]">
        <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15 sm:hidden" />

        {header}

        <dl className="mt-5 space-y-2.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] p-4 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{k}</dt>
              <dd className="min-w-0 truncate text-right font-semibold text-zinc-900 dark:text-white">{v}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 border-t border-zinc-200 dark:border-white/[0.06] pt-2.5">
            <dt className="font-semibold text-zinc-900 dark:text-white">Total</dt>
            <dd className="text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(total)}</dd>
          </div>
        </dl>

        {msg && (
          <p
            className={`dx-reveal mt-4 flex items-start gap-2 rounded-2xl border p-3 text-xs ${
              result?.tone === 'err'
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                : result?.tone === 'info'
                ? 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
            }`}
          >
            {result?.tone === 'err' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
            {msg}
          </p>
        )}

        {locked ? (
          result?.action || (
            <button
              type="button"
              onClick={onClose}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200 py-4 text-sm font-bold text-zinc-900 active:scale-95 dark:border-white/10 dark:text-white"
            >
              Done
            </button>
          )
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              // not enough money: say so first, then send them to Add Funds
              if (insufficient) return setNsf(true);
              setBusy(true);
              setResult(null);
              try {
                const r = await onConfirm();
                const res = typeof r === 'string' ? ({ tone: 'ok', text: r } as ConfirmResult) : r;
                if (res.tone === 'err' && isInsufficientError(res.text)) setNsf(true);
                else setResult(res);
              } catch (e: any) {
                if (isInsufficientError(e?.message)) setNsf(true);
                else setResult({ tone: 'err', text: e?.message || 'Something went wrong. Please try again.' });
              } finally {
                setBusy(false);
              }
            }}
            className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CtaIcon className="h-4 w-4" />}
            {busy ? 'Processing…' : cta}
          </button>
        )}
    </Modal>
    <InsufficientFundsModal open={nsf} onClose={() => setNsf(false)} balance={balance} total={total} />
    </>
  );
};
