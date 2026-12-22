import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, Search, RefreshCw, Loader2, AlertCircle, CheckCircle2, Undo2, ChevronLeft, ChevronRight, Settings2 } from 'lucide-react';
import { adminVtuService } from '../../services/api';

/* Admin → Bill Payments: every airtime / data / electricity / TV / WAEC / betting payment.
   "Checking" (review) payments had an unclear reply from WhogoPay — press Re-check to ask WhogoPay,
   or check the WhogoPay dashboard, then Refund (money back to the user's wallet) or mark Completed. */

const naira = (n: number) => `₦${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const STATUS_CLS: Record<string, string> = {
  completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  processing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  review: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  failed: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  refunded: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300',
};
const STATUSES = ['all', 'review', 'pending', 'completed', 'failed', 'refunded'];
const TYPES = [
  ['', 'All services'],
  ['airtime', 'Airtime'],
  ['data', 'Data'],
  ['electricity', 'Electricity'],
  ['cable', 'Cable TV'],
  ['exam', 'WAEC'],
  ['betting', 'Betting'],
];

export const BillPayments: React.FC = () => {
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await adminVtuService.get({ status, type: type || undefined, search: q || undefined, page });
      setData(res.data);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not load bill payments.');
    } finally {
      setLoading(false);
    }
  }, [status, type, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (o: any, resolution: 'refund' | 'complete') => {
    const ok = window.confirm(
      resolution === 'refund'
        ? `Refund ${naira(o.amount)} to ${o.username}'s wallet for ${o.ref}?\n\nOnly do this if WhogoPay did NOT deliver it.`
        : `Mark ${o.ref} as completed?\n\nOnly do this if WhogoPay delivered it.`
    );
    if (!ok) return;
    setBusyId(o.id);
    setMsg(null);
    try {
      const res = await adminVtuService.resolve(o.id, resolution);
      setMsg({ tone: 'ok', text: `${o.ref}: ${res.data?.message || 'Done.'}` });
      load();
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not update.' });
    } finally {
      setBusyId(null);
    }
  };

  /** Ask WhogoPay for the latest status (completes or refunds automatically when it is final) */
  const recheck = async (o: any) => {
    setBusyId(o.id);
    setMsg(null);
    try {
      const res = await adminVtuService.recheck(o.id);
      setMsg({ tone: 'ok', text: `${o.ref}: ${res.data?.message || 'Checked.'}` });
      load();
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not check.' });
    } finally {
      setBusyId(null);
    }
  };

  const stats = data?.stats;
  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.limit || 25))) : 1;

  return (
    <div className="space-y-6 px-4 pb-8 sm:px-6 lg:px-8">
      {/* header */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-white dark:bg-brand dark:text-white">
          <Receipt className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">Bills Orders</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Airtime, data, electricity, TV, WAEC and betting paid through WhogoPay.</p>
        </div>
        <Link to="/admin/service-provider/bills" className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 dark:border-white/10 dark:text-zinc-200">
          <Settings2 className="h-4 w-4" /> Settings
        </Link>
        <button type="button" onClick={load} aria-label="Refresh" className="rounded-xl border border-zinc-200 p-2 text-zinc-700 active:scale-95 dark:border-white/10 dark:text-zinc-200">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* stats (last 30 days) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Payments (30d)', stats ? stats.orders.toLocaleString() : '—'],
          ['Sales (30d)', stats ? naira(stats.revenue) : '—'],
          ['Profit (30d)', stats ? naira(stats.profit) : '—'],
          ['Need checking', stats ? String(stats.review + stats.pending) : '—'],
        ].map(([k, v], i) => (
          <div key={k} className={`rounded-3xl border p-4 ${i === 3 && stats && stats.review + stats.pending > 0 ? 'border-amber-500/40 bg-amber-500/[0.06]' : 'border-zinc-200 bg-white dark:border-white/5 dark:bg-[#111113]'}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">{k}</p>
            <p className="mt-1 truncate text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{v}</p>
          </div>
        ))}
      </div>

      {/* filters */}
      <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200 bg-white p-4 dark:border-white/5 dark:bg-[#111113] lg:flex-row lg:items-center">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold capitalize ${
                status === s ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'bg-zinc-100 text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300'
              }`}
            >
              {s === 'review' ? 'Checking' : s}
            </button>
          ))}
        </div>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
          aria-label="Service"
        >
          {TYPES.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setQ(search.trim());
            setPage(1);
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, phone, meter, smartcard, reference…"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
          />
        </form>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </p>
      )}

      {/* list */}
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-white/5 dark:bg-[#111113]">
        {err ? (
          <p className="flex items-center justify-center gap-2 p-10 text-sm text-rose-500">
            <AlertCircle className="h-4 w-4" /> {err}
          </p>
        ) : loading && !data ? (
          <div className="flex justify-center p-10">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
          </div>
        ) : !data?.orders?.length ? (
          <p className="p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">No bill payments found.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {data.orders.map((o: any) => (
              <li key={o.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-900 dark:text-white">{o.ref}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS_CLS[o.status] || STATUS_CLS.pending}`}>{o.status === 'review' ? 'Checking' : o.status}</span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{new Date(o.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-zinc-900 dark:text-white">{o.title}</p>
                  <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                    <Link to={`/admin/edit-user?code=${encodeURIComponent(o.username)}`} className="font-semibold underline underline-offset-2">
                      {o.username}
                    </Link>
                    {o.customerName ? ` · ${o.customerName}` : ''}
                    {o.requestId ? ` · Req ${o.requestId}` : ''}
                    {o.providerRef ? ` · WhogoPay ref ${o.providerRef}` : ''}
                  </p>
                  {(o.token || o.pins?.length > 0) && (
                    <p className="mt-1 break-all font-mono text-[11px] text-zinc-700 dark:text-zinc-300">{o.token ? `Token: ${o.token}` : `PINs: ${o.pins.join(' · ')}`}</p>
                  )}
                  {o.error && <p className="mt-1 truncate text-[11px] text-rose-500">{o.error}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">{naira(o.amount)}</p>
                    <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      Cost {naira(o.cost)}
                      {o.refunded ? ` · refunded ${naira(o.refundAmount)}` : ''}
                    </p>
                  </div>
                  {['review', 'pending', 'processing'].includes(o.status) && !o.refunded && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => recheck(o)}
                        title="Ask WhogoPay for the latest status"
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Re-check
                      </button>
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => resolve(o, 'complete')}
                        className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white active:scale-95 disabled:opacity-40 dark:bg-brand dark:text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Delivered
                      </button>
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => resolve(o, 'refund')}
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
                      >
                        {busyId === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />} Refund
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page" className="rounded-xl border border-zinc-200 p-2 disabled:opacity-40 dark:border-white/10">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            Page {page} of {pages}
          </span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page" className="rounded-xl border border-zinc-200 p-2 disabled:opacity-40 dark:border-white/10">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default BillPayments;
