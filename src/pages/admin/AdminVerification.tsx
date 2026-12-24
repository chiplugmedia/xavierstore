import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BadgeCheck, CheckCircle2, Eye, Loader2, RefreshCw, Save, Search, Undo2 } from 'lucide-react';
import { adminVerificationService } from '../../services/api';

/**
 * Admin → Service Provider → Account Verification (Globalgle).
 * Markup + on/off here; the Globalgle API key, webhook and ₦ per $1 live on Admin → Globalgle API.
 */

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const naira = (n: any) => (n === null || n === undefined ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`);
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;

const STATUS_CLS: Record<string, string> = {
  active: 'text-emerald-600 dark:text-emerald-400',
  pending: 'text-amber-600 dark:text-amber-400',
  processing: 'text-amber-600 dark:text-amber-400',
  review: 'text-amber-600 dark:text-amber-400 font-bold',
  rejected: 'text-rose-500',
  refunded: 'text-zinc-500',
  expired: 'text-zinc-500',
};

export const AdminVerification: React.FC = () => {
  const [s, setS] = useState<any>(null);
  const [list, setList] = useState<any>(null);
  const [markup, setMarkup] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [pkgs, setPkgs] = useState<any[] | null>(null);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const apply = (v: any) => {
    setS(v);
    setMarkup(String(v?.markups?.verification ?? ''));
  };

  const load = useCallback(async () => {
    try {
      const r = await adminVerificationService.get({ status, search: search || undefined, page });
      if (!s) apply(r.data?.settings);
      setList(r.data);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not load verification.') });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search, page]);

  useEffect(() => {
    const t = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const act = async (key: string, fn: () => Promise<any>, after?: (r: any) => void) => {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setMsg({ tone: 'ok', text: r.data?.message || 'Done.' });
      after?.(r);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Something went wrong.') });
    } finally {
      setBusy(null);
    }
  };

  const on = !!s?.enabled?.verification;
  const ready = !!s?.hasApiKey && Number(s?.usdRate) > 0;
  const stats = list?.stats;
  const pages = list ? Math.max(1, Math.ceil((list.total || 0) / (list.limit || 25))) : 1;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <ol className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <li>
            <Link to="/admin">Dashboard</Link>
          </li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li>Service Provider</li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li className="font-medium text-zinc-900 dark:text-white">Account Verification</li>
        </ol>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <BadgeCheck className="h-6 w-6 text-brand" /> Account Verification · Globalgle
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Verified badges (blue ticks) through tudowebs.com, paid from users’ wallets. Rejected applications are refunded automatically.</p>
      </div>

      {msg && (
        <p
          className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </p>
      )}

      <div className={card}>
        <div className="mb-4 flex items-center gap-3">
          <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Settings</h2>
          <span className="text-xs font-bold text-zinc-500">{on ? 'ON' : 'OFF'}</span>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Account verification on or off"
            disabled={!s || !!busy || (!on && !ready)}
            onClick={() => act('toggle', () => adminVerificationService.save({ enabled: { verification: !on } }), (r) => apply(r.data?.settings))}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${on ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        </div>
        <p className="mb-4 text-xs text-zinc-500 dark:text-zinc-400">
          Uses the Globalgle API key, webhook and ₦ per $1 from{' '}
          <Link to="/admin/globalgle" className="font-semibold text-brand underline">
            Admin → Globalgle API
          </Link>
          {s ? ` (${s.hasApiKey ? `key ${s.apiKeyHint}` : 'no key yet'}, ${Number(s.usdRate) > 0 ? `₦${s.usdRate} per $1` : 'no rate yet'})` : ''}. Sell price = Globalgle net price × rate + markup.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block w-40">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500">Markup %</span>
            <input type="number" min={0} max={500} step="0.5" value={markup} onChange={(e) => setMarkup(e.target.value)} placeholder="10" className={input} />
          </label>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => act('save', () => adminVerificationService.save({ markups: { verification: markup } }), (r) => apply(r.data?.settings))}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40"
          >
            {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
          <button type="button" disabled={!!busy || !s?.hasApiKey} onClick={() => act('pkgs', () => adminVerificationService.packages(), (r) => setPkgs(r.data?.packages || []))} className={btnGhost}>
            {busy === 'pkgs' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} View packages & prices
          </button>
        </div>
      </div>

      {pkgs && (
        <div className={card}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Packages ({pkgs.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-2 pr-3">Package</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Cost (USD)</th>
                  <th className="py-2 pr-3">Cost (₦)</th>
                  <th className="py-2 pr-3">Sell</th>
                  <th className="py-2">Profit</th>
                </tr>
              </thead>
              <tbody>
                {pkgs.flatMap((p: any) =>
                  p.durations.map((d: any, i: number) => (
                    <tr key={`${p.id}-${d.id}`} className="border-t border-zinc-100 dark:border-white/5">
                      <td className="py-2 pr-3">
                        {i === 0 && (
                          <>
                            <p className="font-semibold text-zinc-900 dark:text-white">{p.name}</p>
                            <p className="text-[11px] text-zinc-500">
                              #{p.id} · asks for: {p.fields.map((f: any) => f.label).join(', ') || 'nothing'}
                            </p>
                          </>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-300">{d.label}</td>
                      <td className="py-2 pr-3">${Number(d.usd).toFixed(2)}</td>
                      <td className="py-2 pr-3">{naira(d.cost)}</td>
                      <td className="py-2 pr-3 font-bold">{naira(d.price)}</td>
                      <td className="py-2 text-emerald-600 dark:text-emerald-400">{d.price !== null ? naira(d.price - d.cost) : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Applications</h2>
          {stats && (
            <span className="text-xs text-zinc-500">
              30 days: {stats.orders} applications · {naira(stats.revenue)} sales · {naira(stats.profit)} profit · {stats.open} open
            </span>
          )}
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="User, package, handle, Globalgle id"
              className={`${input} pl-9`}
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${input} w-auto`}
          >
            {['all', 'processing', 'review', 'pending', 'active', 'rejected', 'refunded', 'expired'].map((x) => (
              <option key={x} value={x}>
                {x === 'all' ? 'All statuses' : x}
              </option>
            ))}
          </select>
        </div>
        {!list ? (
          <p className="text-sm text-zinc-500">Loading…</p>
        ) : list.orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">No applications yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/5">
            {list.orders.map((o: any) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {o.packageName} <span className="font-normal text-zinc-500">· {o.duration}</span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    {o.ref} · @{o.username} ·{' '}
                    {Object.entries(o.info || {})
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(', ')}
                    {o.providerId ? ` · Globalgle #${o.providerId}` : ''} · {new Date(o.createdAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Paid {naira(o.amount)} · cost ${Number(o.costUsd).toFixed(2)} ({naira(o.cost)}) · <span className={STATUS_CLS[o.status] || ''}>{o.status}</span>
                    {o.refunded ? ` · refunded ${naira(o.refundAmount)}` : ''}
                    {o.rejectionReason ? ` · ${o.rejectionReason}` : ''}
                    {o.error && !o.rejectionReason ? ` · ${o.error}` : ''}
                  </p>
                </div>
                {!o.refunded && ['processing', 'review', 'pending'].includes(o.status) && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => act(`r${o.id}`, () => adminVerificationService.recheck(o.id), load)}
                      className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-white/10 dark:text-zinc-200"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Re-check
                    </button>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        window.confirm(`Refund ${naira(o.amount)} to @${o.username}? Only do this if Globalgle did NOT take this application.`) &&
                        act(`f${o.id}`, () => adminVerificationService.refund(o.id), load)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-white/10 dark:text-zinc-200"
                    >
                      <Undo2 className="h-3.5 w-3.5" /> Refund
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="mt-3 flex items-center justify-end gap-2 text-xs">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={btnGhost}>
              Prev
            </button>
            <span>
              {page} / {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className={btnGhost}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminVerification;
