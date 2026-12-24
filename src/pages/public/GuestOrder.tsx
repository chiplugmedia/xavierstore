import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Clock, Copy, Eye, EyeOff, KeyRound, Loader2, Mail, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import { guestService } from '../../services/api';

/**
 * /guest/order/:ref?t=<token> — a guest's order (no account). The secure payment page sends the buyer
 * here; it confirms the payment, then shows the order: login details for accounts, or Pending until
 * our team emails the eSIM / ticket. The same link is in their email.
 */

type View = {
  ref: string;
  email: string;
  service: 'esim' | 'flight' | 'log';
  serviceLabel: string;
  itemName: string;
  quantity: number;
  amount: number;
  createdAt: string;
  status: string;
  message: string;
  credentials: string[];
  details: { label: string; value: string }[];
  deliveredTo: string;
  orderRef: string | null;
};

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const LIVE = ['awaiting_payment', 'processing', 'review'];

const BADGE: Record<string, { label: string; cls: string; icon: React.ElementType }> = {
  awaiting_payment: { label: 'Confirming payment', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', icon: Loader2 },
  processing: { label: 'Processing', cls: 'bg-brand/10 text-brand dark:text-brand-300', icon: Loader2 },
  pending: { label: 'Pending', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', icon: Clock },
  delivered: { label: 'Delivered', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', icon: CheckCircle2 },
  review: { label: 'Under review', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', icon: ShieldAlert },
  refund_due: { label: 'Refund in progress', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', icon: RotateCcw },
  refunded: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500', icon: RotateCcw },
  expired: { label: 'Not paid', cls: 'bg-zinc-500/10 text-zinc-500', icon: XCircle },
};

export const GuestOrder: React.FC = () => {
  const { ref = '' } = useParams();
  const [sp] = useSearchParams();
  const token = sp.get('t') || '';
  const cancelled = sp.get('cancelled') === '1';
  const [o, setO] = useState<View | null>(null);
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await guestService.order(ref, token);
      setO(r.data?.order || null);
      setErr('');
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not load this order.');
    }
  }, [ref, token]);

  useEffect(() => {
    load();
  }, [load]);

  // keep checking while the payment or delivery is in progress
  const live = !!o && LIVE.includes(o.status) && !(cancelled && o.status === 'awaiting_payment');
  useEffect(() => {
    if (!live) return;
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [live, load]);

  const copy = (k: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(k);
    setTimeout(() => setCopied((c) => (c === k ? null : c)), 1500);
  };

  const shop = o?.service === 'log' ? '/services/accounts' : o?.service === 'flight' ? '/services/flights' : '/services/esim';
  const b = o ? BADGE[o.status] || BADGE.processing : null;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
      {!o && !err ? (
        <div className="flex flex-col items-center py-24 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="mt-3 text-sm text-zinc-500">Loading your order…</p>
        </div>
      ) : !o ? (
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#111113]">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{err}</p>
          <Link to="/" className="mt-5 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white">
            Go to the home page
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand to-brand-400 p-6 text-white shadow-lg shadow-brand/20 sm:p-8">
            <span className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <p className="relative text-xs font-bold uppercase tracking-wider text-white/80">
              {o.serviceLabel} · {o.ref}
            </p>
            <h1 className="relative mt-1 text-2xl font-black leading-tight sm:text-3xl">
              {o.itemName}
              {o.quantity > 1 ? ` × ${o.quantity}` : ''}
            </h1>
            <div className="relative mt-4 flex flex-wrap items-center gap-3">
              <span className="text-2xl font-extrabold tabular-nums">{naira(o.amount)}</span>
              {b && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand">
                  <b.icon className={`h-3.5 w-3.5 ${LIVE.includes(o.status) ? 'animate-spin [animation-duration:2s]' : ''}`} /> {b.label}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#111113] sm:p-6">
            {cancelled && o.status === 'awaiting_payment' ? (
              <p className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-200">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> You left the payment page before paying, so nothing was charged.
              </p>
            ) : (
              <p className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${b?.cls || ''}`}>
                {b && <b.icon className="mt-0.5 h-4 w-4 shrink-0" />} <span>{o.message}</span>
              </p>
            )}

            {o.credentials.length > 0 && (
              <div className="space-y-2 rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
                    <KeyRound className="h-4 w-4 text-brand" /> Login details
                  </p>
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide' : 'Show'} className="rounded-lg p-1.5 text-zinc-500">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {o.credentials.map((c, i) => {
                  const [login, ...rest] = c.split('|');
                  return (
                    <div key={i} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.04]">
                      <span className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-zinc-900 dark:text-white">
                        {login}
                        {rest.length > 0 && <span className="text-zinc-500"> | {show ? rest.join('|') : '••••••••'}</span>}
                      </span>
                      <button type="button" onClick={() => copy(`c${i}`, c)} aria-label="Copy" className="shrink-0 rounded-lg p-1.5 text-zinc-500">
                        {copied === `c${i}` ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  );
                })}
                <p className="pt-1 text-[11px] text-zinc-500">Change the password and recovery email right after you log in.</p>
              </div>
            )}

            {o.details.length > 0 && (
              <div className="space-y-1.5 rounded-2xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.03]">
                {o.details.map((d, i) => (
                  <div key={`${d.label}-${i}`} className="flex gap-3">
                    <span className="w-28 shrink-0 text-zinc-500">{d.label}</span>
                    <span className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">{d.value}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> {o.email}
              </span>
              <span>Ordered {new Date(o.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-[11px] text-zinc-500">Keep this page’s link: it is how you get back to this order. We also emailed it to you.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Link to={shop} className="flex items-center justify-center rounded-2xl bg-brand py-3 text-sm font-bold text-white shadow-lg shadow-brand/25">
              {o.status === 'expired' || (cancelled && o.status === 'awaiting_payment') ? 'Try again' : 'Buy something else'}
            </Link>
            <Link to="/register" className="flex items-center justify-center rounded-2xl border border-brand/30 py-3 text-sm font-semibold text-brand dark:text-brand-300">
              Create a free account
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestOrder;
