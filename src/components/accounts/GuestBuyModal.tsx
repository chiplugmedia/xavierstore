import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, Minus, Plus, Wallet, X } from 'lucide-react';
import { guestService } from '../../services/api';
import { ProductIcon, formatNaira, maxQty, type Listing } from './AccountCard';

/**
 * Public website → Buy Social Media Account: buy without an account.
 * The buyer gives an email, picks a quantity and pays by card; the login details are shown on the
 * order page they come back to, and emailed to them. Signed-in users can still pay from the wallet.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const GuestBuyModal: React.FC<{ listing: Listing; onClose: () => void }> = ({ listing: l, onClose }) => {
  const most = maxQty(l);
  const [qty, setQty] = useState(l.min);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const total = l.price * qty;
  const valid = EMAIL_RE.test(email.trim());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return setErr('Enter a valid email: your login details are sent there.');
    setBusy(true);
    setErr('');
    try {
      const r = await guestService.checkout({ service: 'log', email: email.trim(), sku: l.id, quantity: qty });
      if (!r.data?.checkoutUrl) throw new Error('The payment page could not be opened. Please try again.');
      window.location.href = r.data.checkoutUrl;
    } catch (e2: any) {
      setErr(e2?.response?.data?.error || e2?.message || 'Could not start the payment.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={busy ? undefined : onClose} role="dialog" aria-modal="true" aria-label={`Buy ${l.title}`}>
      <form onSubmit={pay} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#111113] sm:rounded-3xl sm:p-6">
        <div className="flex items-start gap-3">
          <ProductIcon listing={l} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand">Buy without an account</p>
            <h3 className="font-bold leading-snug text-zinc-900 dark:text-white">{l.fullName || l.title}</h3>
          </div>
          <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            <Mail className="h-4 w-4 text-brand" /> Your email <span className="text-rose-500">*</span>
          </span>
          <input
            type="email"
            inputMode="email"
            autoFocus
            required
            maxLength={160}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
          />
          <span className="mt-1 block text-[11px] text-zinc-500">Your login details and order link are sent here.</span>
        </label>

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-brand-50 p-4 dark:bg-brand/10">
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Total</p>
            <p className="text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(total)}</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{formatNaira(l.price)} each</p>
          </div>
          <div className="flex items-center gap-1 rounded-2xl border border-brand/20 bg-white p-1 dark:bg-transparent">
            <button type="button" aria-label="Fewer" disabled={qty <= l.min} onClick={() => setQty((q) => Math.max(l.min, q - 1))} className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-700 disabled:opacity-30 dark:text-zinc-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">{qty}</span>
            <button type="button" aria-label="More" disabled={qty >= most} onClick={() => setQty((q) => Math.min(most, q + 1))} className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-700 disabled:opacity-30 dark:text-zinc-200">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {err && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          </p>
        )}

        <button type="submit" disabled={busy || !valid} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] disabled:opacity-40 disabled:shadow-none">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Pay {formatNaira(total)} by card <ArrowRight className="h-4 w-4" />
        </button>
        <Link to="/dashboard/buy-account" className="flex items-center justify-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          <Wallet className="h-3.5 w-3.5" /> Have an account? Log in and pay from your wallet
        </Link>
      </form>
    </div>
  );
};

export default GuestBuyModal;
