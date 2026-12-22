import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, Cpu, Eye, KeyRound, Loader2, PlugZap, RefreshCw, Save, Search, Undo2, Webhook } from 'lucide-react';
import { adminEsimService } from '../../services/api';

/**
 * Admin → Service Provider → eSIM (Globalgle / tudowebs.com).
 * API key, webhook secret, ₦ per $1, markup, on/off; plan prices; orders with re-check and refund.
 */

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const naira = (n: any) => (n === null || n === undefined ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`);
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;

const KIND_LABEL: Record<string, string> = { renew: 'Renewal', reissue: 'New QR', plan_change: 'Plan change', travel: 'Travel' };

const STATUS_CLS: Record<string, string> = {
  booked: 'text-sky-600 dark:text-sky-400',
  cancelled: 'text-zinc-500',
  delivered: 'text-emerald-600 dark:text-emerald-400',
  processing: 'text-amber-600 dark:text-amber-400',
  review: 'text-amber-600 dark:text-amber-400 font-bold',
  refunded: 'text-zinc-500',
  rejected: 'text-zinc-500',
  expired: 'text-zinc-500',
};

export const AdminEsim: React.FC = () => {
  const [s, setS] = useState<any>(null);
  const [list, setList] = useState<any>(null);
  const [apiKey, setApiKey] = useState('');
  const [hook, setHook] = useState('');
  const [rate, setRate] = useState('');
  const [markup, setMarkup] = useState('');
  const [tMarkup, setTMarkup] = useState('');
  const [reissue, setReissue] = useState('');
  const [tCountry, setTCountry] = useState('');
  const [travel, setTravel] = useState<any | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [plans, setPlans] = useState<any[] | null>(null);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const apply = (v: any) => {
    setS(v);
    setApiKey('');
    setHook('');
    setRate(v?.usdRate ? String(v.usdRate) : '');
    setMarkup(String(v?.markups?.esim ?? ''));
    setTMarkup(String(v?.markups?.travel ?? ''));
    setReissue(v?.reissueUsd !== undefined ? String(v.reissueUsd) : '');
  };

  const load = useCallback(async () => {
    try {
      const r = await adminEsimService.get({ status, search: search || undefined, page });
      if (!s) apply(r.data?.settings);
      setList(r.data);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not load eSIM.') });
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

  const save = () =>
    act(
      'save',
      () =>
        adminEsimService.save({
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(hook.trim() ? { webhookSecret: hook.trim() } : {}),
          usdRate: rate,
          reissueUsd: reissue,
          markups: { esim: markup, travel: tMarkup },
        }),
      (r) => apply(r.data?.settings)
    );

  const toggle = (k: 'esim' | 'travel') => act(`toggle-${k}`, () => adminEsimService.save({ enabled: { [k]: !s?.enabled?.[k] } }), (r) => apply(r.data?.settings));
  const loadTravel = () => act('travel', () => adminEsimService.travelPlans(tCountry.trim().toUpperCase()), (r) => setTravel(r.data));

  const loadPlans = () => act('plans', () => adminEsimService.plans(), (r) => setPlans(r.data?.plans || []));

  const on = !!s?.enabled?.esim;
  const tOn = !!s?.enabled?.travel;
  const canOn = !!s?.hasApiKey && s?.usdRate > 0;
  const Switch = ({ k, v, label: l }: { k: 'esim' | 'travel'; v: boolean; label: string }) => (
    <span className="flex items-center gap-2">
      <span className="text-xs font-bold text-zinc-500">
        {l} {v ? 'ON' : 'OFF'}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={v}
        aria-label={`${l} on or off`}
        disabled={!s || !!busy || (!v && !canOn)}
        onClick={() => toggle(k)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${v ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${v ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </span>
  );
  const stats = list?.stats;
  const pages = list ? Math.max(1, Math.ceil((list.total || 0) / (list.limit || 25))) : 1;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <ol className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <li><Link to="/admin">Dashboard</Link></li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li>Service Provider</li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li className="font-medium text-zinc-900 dark:text-white">eSIM</li>
        </ol>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <Cpu className="h-6 w-6 text-brand" /> eSIM · Globalgle
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">eSIM lines and data plans from tudowebs.com (Globalgle Developers), paid from users’ wallets.</p>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </p>
      )}

      {/* Settings */}
      <div className={card}>
        <div className="mb-4 flex items-center gap-3">
          <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Connection</h2>
          <Switch k="esim" v={on} label="Lines" />
          <Switch k="travel" v={tOn} label="Travel" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className={label}>
              <KeyRound className="mr-1 inline h-3.5 w-3.5" /> API key
            </span>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={s?.hasApiKey ? `Saved: ${s.apiKeyHint} — type to replace` : 'gg_live_… (Globalgle → API Keys)'} className={`${input} font-mono`} autoComplete="new-password" spellCheck={false} />
          </label>
          <label className="block">
            <span className={label}>₦ per $1</span>
            <input type="number" min={0} step="any" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 1600" className={input} />
          </label>
          <label className="block">
            <span className={label}>Markup % · lines</span>
            <input type="number" min={0} max={500} step="0.5" value={markup} onChange={(e) => setMarkup(e.target.value)} placeholder="10" className={input} />
          </label>
          <label className="block">
            <span className={label}>Markup % · travel data</span>
            <input type="number" min={0} max={500} step="0.5" value={tMarkup} onChange={(e) => setTMarkup(e.target.value)} placeholder="10" className={input} />
          </label>
          <label className="block">
            <span className={label}>New QR (reissue) cost, USD</span>
            <input type="number" min={0} step="any" value={reissue} onChange={(e) => setReissue(e.target.value)} placeholder="2.5" className={input} />
          </label>
          <label className="block sm:col-span-2">
            <span className={label}>
              <Webhook className="mr-1 inline h-3.5 w-3.5" /> Webhook signing secret
            </span>
            <input type="password" value={hook} onChange={(e) => setHook(e.target.value)} placeholder={s?.hasWebhookSecret ? `Saved: ${s.webhookSecretHint} — type to replace` : 'whsec_… (from the webhook you add below)'} className={`${input} font-mono`} autoComplete="new-password" spellCheck={false} />
          </label>
        </div>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Sell price = Globalgle net price (USD) × your ₦ rate + markup. Update the rate when the dollar moves. Globalgle has no price check for a new QR, so users pay
          the reissue cost above + the lines markup; set it to what Globalgle charges you.
        </p>
        {s?.webhookUrl && (
          <div className="mt-4 rounded-2xl border border-dashed border-zinc-300 p-3 text-xs text-zinc-600 dark:border-white/15 dark:text-zinc-300">
            <p className="mb-1.5 font-bold uppercase tracking-wider text-zinc-500">Webhook URL</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-100 px-2.5 py-1.5 font-mono text-[11px] dark:bg-white/[0.05]">{s.webhookUrl}</code>
              <button type="button" onClick={() => navigator.clipboard?.writeText(s.webhookUrl)} className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-bold dark:border-white/10">
                <Copy className="h-3.5 w-3.5" /> Copy
              </button>
            </div>
            <p className="mt-1.5">Add it in the Globalgle dashboard → Webhooks (all events, or the esim.order ones), then paste its whsec_ secret above.</p>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={!!busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40">
            {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
          <button type="button" onClick={() => act('test', () => adminEsimService.test())} disabled={!!busy || !s?.hasApiKey} className={btnGhost}>
            {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />} Test connection
          </button>
          <button type="button" onClick={loadPlans} disabled={!!busy || !s?.hasApiKey} className={btnGhost}>
            {busy === 'plans' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} View plans & prices
          </button>
        </div>
      </div>

      {/* Plans */}
      {plans && (
        <div className={card}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Plans ({plans.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Cost (USD)</th>
                  <th className="py-2 pr-3">Cost (₦)</th>
                  <th className="py-2 pr-3">Sell</th>
                  <th className="py-2">Profit</th>
                </tr>
              </thead>
              <tbody>
                {plans.flatMap((p: any) =>
                  p.durations.map((d: any, i: number) => (
                    <tr key={`${p.id}-${d.id}`} className={`border-t border-zinc-100 dark:border-white/5 ${p.hidden ? 'opacity-50' : ''}`}>
                      <td className="py-2 pr-3">
                        {i === 0 && (
                          <>
                            <p className="font-semibold text-zinc-900 dark:text-white">{p.name}</p>
                            <p className="text-[11px] text-zinc-500">
                              #{p.id} · {p.country}
                              {p.allowance ? ` · ${p.allowance}` : ''}
                              {p.hidden ? ' · hidden (needs IMEI screenshot)' : ''}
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

      {/* Travel prices */}
      <div className={card}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Travel data prices</h2>
          <input value={tCountry} onChange={(e) => setTCountry(e.target.value)} maxLength={2} placeholder="Country code (FR)" className={`${input} w-40 uppercase`} />
          <button type="button" onClick={loadTravel} disabled={!!busy || !s?.hasApiKey} className={btnGhost}>
            {busy === 'travel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} View
          </button>
        </div>
        {travel && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Cost (USD)</th>
                  <th className="py-2 pr-3">Cost (₦)</th>
                  <th className="py-2 pr-3">Sell</th>
                  <th className="py-2">Profit</th>
                </tr>
              </thead>
              <tbody>
                {travel.plans.map((p: any) => (
                  <tr key={p.code} className={`border-t border-zinc-100 dark:border-white/5 ${p.hidden ? 'opacity-50' : ''}`}>
                    <td className="py-2 pr-3">
                      <p className="font-semibold text-zinc-900 dark:text-white">{p.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {p.code} · {p.data} · {p.days} days{p.hidden ? ' · top-up (hidden)' : ''}
                      </p>
                    </td>
                    <td className="py-2 pr-3">${Number(p.usd).toFixed(2)}</td>
                    <td className="py-2 pr-3">{naira(p.cost)}</td>
                    <td className="py-2 pr-3 font-bold">{naira(p.price)}</td>
                    <td className="py-2 text-emerald-600 dark:text-emerald-400">{p.price !== null ? naira(p.price - p.cost) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {travel.plans.length === 0 && <p className="py-4 text-center text-sm text-zinc-500">No travel plans for this country.</p>}
            {travel.totalPages > 1 && <p className="mt-2 text-xs text-zinc-500">Showing page 1 of {travel.totalPages}.</p>}
          </div>
        )}
      </div>

      {/* Orders */}
      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Orders</h2>
          {stats && (
            <span className="text-xs text-zinc-500">
              30 days: {stats.orders} orders · {naira(stats.revenue)} sales · {naira(stats.profit)} profit · {stats.open} open
            </span>
          )}
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="User, plan, IMEI, order id" className={`${input} pl-9`} />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${input} w-auto`}>
            {['all', 'processing', 'review', 'booked', 'delivered', 'refunded', 'cancelled', 'rejected', 'expired'].map((x) => (
              <option key={x} value={x}>{x === 'all' ? 'All statuses' : x}</option>
            ))}
          </select>
        </div>
        {!list ? (
          <p className="text-sm text-zinc-500">Loading…</p>
        ) : list.orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">No eSIM orders yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/5">
            {list.orders.map((o: any) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {KIND_LABEL[o.kind] ? <span className="mr-1 rounded-md bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand">{KIND_LABEL[o.kind]}</span> : null}
                    {o.planName} <span className="font-normal text-zinc-500">· {o.duration}</span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    {o.ref}
                    {o.parentRef ? ` → ${o.parentRef}` : ''} · @{o.username}
                    {o.imei ? ` · IMEI ${o.imei}` : ''}
                    {o.note ? ` · ${o.note}` : ''}
                    {o.providerOrderId ? ` · Globalgle #${o.providerOrderId}` : ''} · {new Date(o.createdAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Paid {naira(o.amount)} · cost ${Number(o.costUsd).toFixed(2)} ({naira(o.cost)}) · <span className={STATUS_CLS[o.status] || ''}>{o.status}</span>
                    {o.refunded ? ` · refunded ${naira(o.refundAmount)}` : ''}
                    {o.error ? ` · ${o.error}` : ''}
                  </p>
                </div>
                {!o.refunded && ['processing', 'review'].includes(o.status) && (
                  <div className="flex gap-1.5">
                    <button type="button" disabled={!!busy} onClick={() => act(`r${o.id}`, () => adminEsimService.recheck(o.id), load)} className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-white/10 dark:text-zinc-200">
                      <RefreshCw className="h-3.5 w-3.5" /> Re-check
                    </button>
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => window.confirm(`Refund ${naira(o.amount)} to @${o.username}? Only do this if Globalgle did NOT deliver this eSIM.`) && act(`f${o.id}`, () => adminEsimService.refund(o.id), load)}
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
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={btnGhost}>Prev</button>
            <span>{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className={btnGhost}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminEsim;
