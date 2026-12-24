import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Search, UserX } from 'lucide-react';
import { adminGuestOrdersService } from '../../services/api';

/**
 * Admin → Guest Orders: eSIM, social media accounts and flight tickets bought without an account
 * (email + card through Bachs). Each paid guest order is placed through the internal "guest_checkout"
 * account, so it also appears in the usual pages (eSIM / flight orders to approve, Users Orders for accounts).
 * When an order could not be completed, refund the buyer in the Bachs dashboard, then mark it refunded here.
 */

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const naira = (n: any) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const when = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const STATUS: Record<string, { label: string; cls: string }> = {
  awaiting_payment: { label: 'Awaiting payment', cls: 'bg-zinc-500/10 text-zinc-500' },
  processing: { label: 'Processing', cls: 'bg-brand/10 text-brand' },
  pending: { label: 'Pending approval', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  delivered: { label: 'Delivered', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  review: { label: 'Under review', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  refund_due: { label: 'Refund due', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  refunded: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
  expired: { label: 'Not paid', cls: 'bg-zinc-500/10 text-zinc-400' },
};
const FILTERS: [string, string][] = [
  ['all', 'All paid & open'],
  ['fulfilled', 'Placed'],
  ['refund_due', 'Refund due'],
  ['refunded', 'Refunded'],
  ['awaiting_payment', 'Awaiting payment'],
  ['expired', 'Not paid'],
];
const APPROVE: Record<string, string> = { esim: '/admin/gifts-flights/esim', flight: '/admin/gifts-flights/flights', log: '/admin/orders' };

export const AdminGuestOrders: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminGuestOrdersService.get({ status, search: search.trim() || undefined, page });
      setData(r.data);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not load guest orders.') });
    }
  }, [status, search, page]);

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const markRefunded = async (o: any) => {
    const note = window.prompt(`You refunded ${naira(o.amount)} to ${o.email} in the Bachs dashboard?\nOptional note for the buyer (e.g. refund reference):`, '');
    if (note === null) return;
    setBusy(o.id);
    try {
      const r = await adminGuestOrdersService.markRefunded(o.id, note);
      setMsg({ tone: 'ok', text: `${o.ref}: ${r.data?.message || 'Marked as refunded.'}` });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not update.') });
    } finally {
      setBusy(null);
    }
  };

  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.limit || 25))) : 1;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <UserX className="h-6 w-6 text-brand" /> Guest Orders
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          eSIM, social media accounts and flight tickets bought without an account (email + card). eSIM and flight orders are approved on the{' '}
          <Link to="/admin/gifts-flights/esim" className="font-semibold text-brand underline">
            Gifts, Flights &amp; eSIM
          </Link>{' '}
          page as usual, marked “Guest”.
        </p>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </p>
      )}

      {data?.stats && (
        <div className="grid grid-cols-3 gap-3">
          {[
            ['Paid (30 days)', String(data.stats.paid)],
            ['Sales (30 days)', naira(data.stats.revenue)],
            ['Refund due', String(data.stats.refundDue)],
          ].map(([k, v]) => (
            <div key={k} className={`${card} !p-4`}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{k}</p>
              <p className={`mt-1 text-lg font-black ${k === 'Refund due' && Number(v) > 0 ? 'text-rose-600' : 'text-zinc-900 dark:text-white'}`}>{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {FILTERS.map(([k, t]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setStatus(k);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${status === k ? 'border-brand bg-brand text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'}`}
            >
              {t}
            </button>
          ))}
          <label className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Ref, email or item"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
            />
          </label>
        </div>

        {!data ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : data.orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">No guest orders here yet.</p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {data.orders.map((o: any) => {
              const s = STATUS[o.status] || STATUS.processing;
              return (
                <div key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {o.itemName}
                      {o.quantity > 1 ? ` × ${o.quantity}` : ''}
                    </span>
                    <span className="block truncate text-xs text-zinc-500">
                      {o.ref} · {o.serviceLabel} · {o.email} · {naira(o.amount)} · {when(o.createdAt)}
                      {o.orderRef ? ` · order ${o.orderRef}` : ''}
                    </span>
                    {o.error && o.status === 'refund_due' && <span className="block truncate text-xs text-rose-600">{o.error}</span>}
                    {o.refundNote && <span className="block truncate text-xs text-zinc-500">Refund note: {o.refundNote}</span>}
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${s.cls}`}>{s.label}</span>
                  {o.status === 'pending' && (
                    <Link to={APPROVE[o.service]} className="shrink-0 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:border-white/10 dark:text-zinc-200">
                      Approve
                    </Link>
                  )}
                  {o.status === 'refund_due' && (
                    <button
                      type="button"
                      disabled={busy === o.id}
                      onClick={() => markRefunded(o)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/40 px-3 py-1.5 text-xs font-bold text-rose-600 disabled:opacity-40 dark:text-rose-400"
                    >
                      {busy === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />} Mark refunded
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-zinc-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10">
              Previous
            </button>
            <span className="text-zinc-500">
              {page} / {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-zinc-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10">
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminGuestOrders;
