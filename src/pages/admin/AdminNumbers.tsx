import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, PlugZap, RefreshCw, Save, Search, Smartphone, Undo2 } from 'lucide-react';
import { adminNumbersService } from '../../services/api';

/**
 * Admin → Service Provider → Buy Number (5sim.net)
 * API key, ₦ per $1, markup, on/off, 5sim balance; number orders with re-check and refund.
 */

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const btn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40';
const btnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const naira = (n: any) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const when = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const STATUS: Record<string, { label: string; cls: string }> = {
  processing: { label: 'Buying', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  waiting: { label: 'Waiting for code', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  completed: { label: 'Code received', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  refunded: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
  review: { label: 'Needs review', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
};

export const AdminNumbers: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loadErr, setLoadErr] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [rate, setRate] = useState('');
  const [markup, setMarkup] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(
    async (fillForm = false) => {
      try {
        const r = await adminNumbersService.get({ status, search: search.trim() || undefined, page });
        const d = r.data?.settings ? r.data : r.data?.data;
        if (!d?.settings) throw new Error('Unexpected reply from the server.');
        setData(d);
        setLoadErr('');
        if (fillForm) {
          setRate(d.settings.usdRate ? String(d.settings.usdRate) : '');
          setMarkup(String(d.settings.markup ?? 30));
          setEnabled(!!d.settings.enabled);
        }
      } catch (e) {
        setLoadErr(errText(e, 'Could not load Buy Number settings.'));
      }
    },
    [status, search, page]
  );

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!data) return;
    const t = setTimeout(() => load(false), search ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search, page]);

  const run = async (key: string, fn: () => Promise<any>, after = true) => {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setMsg({ tone: 'ok', text: r.data?.message || 'Done.' });
      if (after) await load(key === 'save');
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Something went wrong.') });
    } finally {
      setBusy('');
    }
  };

  const save = () =>
    run('save', async () => {
      const r = await adminNumbersService.save({
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        usdRate: rate,
        markup,
        enabled,
      });
      setApiKey('');
      return r;
    });

  const s = data?.settings;
  const pages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;
  const sample = Number(rate) > 0 ? Math.ceil(0.3 * Number(rate) * (1 + (Number(markup) || 0) / 100)) : 0;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <Smartphone className="h-6 w-6 text-brand" /> Buy Number · 5sim
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Virtual numbers for SMS codes from 5sim.net. 5sim prices are in US dollars; users pay in naira from their wallet.
        </p>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </div>
      )}

      {!data && loadErr ? (
        <div className={`${card} flex flex-col items-center py-12 text-center`}>
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-3 max-w-md text-sm text-zinc-600 dark:text-zinc-300">{loadErr}</p>
          <button type="button" onClick={() => load(true)} className={`${btn} mt-4`}>
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : (
        <>
          <div className={card}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Connection</h2>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  s.live ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                }`}
              >
                {s.live ? 'Live: users can buy' : !s.hasApiKey ? 'Add the API key' : !s.usdRate ? 'Set the ₦ rate' : 'Switched off'}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={label}>
                  <KeyRound className="mr-1 inline h-3.5 w-3.5" /> 5sim API key
                </span>
                <input
                  className={input}
                  type="password"
                  autoComplete="off"
                  placeholder={
                    s.hasApiKey ? `Saved (${s.apiKeyHint})${s.keySource === 'env' ? ' from the server .env file' : ''}. Paste a new key to replace it.` : 'Paste your 5sim API key'
                  }
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <span className="mt-1 block text-[11px] text-zinc-500">On 5sim.net: Profile → API keys. Stored encrypted.</span>
              </label>
              <label className="block">
                <span className={label}>Naira per $1</span>
                <input className={input} inputMode="decimal" placeholder="e.g. 1600" value={rate} onChange={(e) => setRate(e.target.value)} />
              </label>
              <label className="block">
                <span className={label}>Your markup (%)</span>
                <input className={input} inputMode="decimal" value={markup} onChange={(e) => setMarkup(e.target.value)} />
              </label>
            </div>
            {sample > 0 && <p className="mt-2 text-xs text-zinc-500">Example: a $0.30 number sells for {naira(sample)}.</p>}

            <label className="mt-4 flex items-center gap-2 text-sm font-bold text-zinc-800 dark:text-zinc-200">
              <input type="checkbox" className="h-4 w-4" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
              Let users buy numbers
            </label>

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={!!busy} className={btn}>
                {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
              </button>
              <button type="button" onClick={() => run('test', () => adminNumbersService.test(), false)} disabled={!!busy || !s.hasApiKey} className={`${btnGhost} px-4 py-2.5 text-sm`}>
                {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />} Test &amp; show 5sim balance
              </button>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              Keep your 5sim balance topped up: when it runs out, purchases fail and users are refunded automatically.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Orders (30 days)', String(data.stats.orders)],
              ['Sales (30 days)', naira(data.stats.revenue)],
              ['Profit (30 days)', naira(data.stats.profit)],
              ['Needs review', String(data.stats.review)],
            ].map(([k, v]) => (
              <div key={k} className={`${card} !p-4`}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{k}</p>
                <p className="mt-1 text-lg font-black text-zinc-900 dark:text-white">{v}</p>
              </div>
            ))}
          </div>

          <div className={card}>
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Number orders</h2>
              <select
                className={`${input} sm:w-48`}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All orders</option>
                <option value="waiting">Waiting for code</option>
                <option value="completed">Code received</option>
                <option value="refunded">Refunded</option>
                <option value="review">Needs review</option>
              </select>
              <div className="relative sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  className={`${input} pl-9`}
                  placeholder="User, app, phone…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {data.orders.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">No number orders yet.</p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/5">
                {data.orders.map((o: any) => {
                  const st = STATUS[o.status] || STATUS.processing;
                  const canRefund = !o.refunded && !o.code && o.status !== 'refunded';
                  return (
                    <div key={o.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                          {o.title} {o.phone ? <span className="font-mono font-semibold text-zinc-500">+{String(o.phone).replace(/^\+/, '')}</span> : null}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {o.ref} · {o.username} · {naira(o.amount)} (cost {naira(o.cost)}) · {when(o.createdAt)}
                          {o.code ? ` · code ${o.code}` : ''}
                          {o.error ? ` · ${o.error}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                        {(o.status === 'waiting' || o.status === 'review') && o.providerId && (
                          <button type="button" disabled={!!busy} onClick={() => run(`re${o.id}`, () => adminNumbersService.recheck(o.id))} className={btnGhost}>
                            {busy === `re${o.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Re-check
                          </button>
                        )}
                        {canRefund && (o.status === 'review' || o.status === 'waiting') && (
                          <button
                            type="button"
                            disabled={!!busy}
                            onClick={() => {
                              if (window.confirm(`Refund ${naira(o.amount)} to ${o.username}? Only do this if 5sim did not charge for this number.`))
                                run(`rf${o.id}`, () => adminNumbersService.refund(o.id));
                            }}
                            className={`${btnGhost} border-rose-500/40 text-rose-600 dark:text-rose-400`}
                          >
                            {busy === `rf${o.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />} Refund
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {pages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3 text-sm">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={btnGhost}>
                  Previous
                </button>
                <span className="text-zinc-500">
                  Page {page} of {pages}
                </span>
                <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={btnGhost}>
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminNumbers;
