import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Globe2,
  Loader2,
  Plane,
  QrCode,
  RefreshCw,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import { esimService } from '../../services/api';

/**
 * Dashboard → eSIM
 *  - Lines & plans: pick a plan, check the phone (IMEI), pay from the wallet; later renew, get a new QR, or change plan.
 *  - Travel data: data-only eSIMs by country, delivered at once (QR, ICCID, APN, data left).
 */

type Duration = { id: string; label: string; days: number; price: number };
type Plan = { id: string; name: string; country: string; allowance: string | null; oneTime: boolean; renewable: boolean; durations: Duration[] };
type Check = { id: number; status: string; supported: boolean | null; deviceName: string | null; message: string | null };
type TravelPlan = { code: string; name: string; data: string; days: number; countries: { code: string; name: string }[]; price: number };
type Msg = { tone: 'ok' | 'err'; text: string } | null;
type Sheet =
  | { type: 'buy'; plan: Plan }
  | { type: 'renew'; line: any; plan: Plan }
  | { type: 'reissue'; line: any }
  | { type: 'change'; line: any }
  | { type: 'travel'; plan: TravelPlan };

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const gb = (b: number) => `${(b / 1073741824).toFixed(b >= 10737418240 ? 0 : 2)} GB`;

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const sub = 'mb-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500';
const payBtn = 'mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-black text-white active:scale-[0.98] disabled:opacity-40';
const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2.5 text-xs font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';

const STATUS: Record<string, { label: string; cls: string }> = {
  processing: { label: 'Preparing', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  review: { label: 'Checking', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  booked: { label: 'Booked', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  delivered: { label: 'Ready', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  expired: { label: 'Expired', cls: 'bg-zinc-500/10 text-zinc-500' },
  rejected: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
  refunded: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
  cancelled: { label: 'Cancelled', cls: 'bg-zinc-500/10 text-zinc-500' },
};
const KIND: Record<string, string> = { renew: 'Renewal', reissue: 'New QR', plan_change: 'Plan change', travel: 'Travel data' };
const DONE_LABEL: Record<string, string> = { renew: 'Done', plan_change: 'Done' };

const COUNTRIES: [string, string][] = [
  ['', 'All countries'],
  ['US', 'United States'],
  ['GB', 'United Kingdom'],
  ['CA', 'Canada'],
  ['FR', 'France'],
  ['DE', 'Germany'],
  ['ES', 'Spain'],
  ['IT', 'Italy'],
  ['NL', 'Netherlands'],
  ['TR', 'Turkey'],
  ['AE', 'United Arab Emirates'],
  ['SA', 'Saudi Arabia'],
  ['QA', 'Qatar'],
  ['EG', 'Egypt'],
  ['GH', 'Ghana'],
  ['KE', 'Kenya'],
  ['ZA', 'South Africa'],
  ['NG', 'Nigeria'],
  ['IN', 'India'],
  ['CN', 'China'],
  ['JP', 'Japan'],
  ['TH', 'Thailand'],
  ['MY', 'Malaysia'],
  ['SG', 'Singapore'],
  ['AU', 'Australia'],
  ['BR', 'Brazil'],
  ['MX', 'Mexico'],
];

const Note: React.FC<{ msg: Msg }> = ({ msg }) =>
  msg ? (
    <p
      className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
        msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
      }`}
    >
      {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
      {/insufficient/i.test(msg.text) && (
        <Link to="/dashboard/deposit" className="ml-auto underline">
          Fund wallet
        </Link>
      )}
    </p>
  ) : null;

const Modal: React.FC<{ onClose: () => void; title: string; subtitle?: string; children: React.ReactNode }> = ({ onClose, title, subtitle, children }) => (
  <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 dark:bg-[#111113] sm:rounded-3xl">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-black text-zinc-900 dark:text-white">{title}</p>
          {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const DurationPicker: React.FC<{ durations: Duration[]; value: string; onChange: (id: string) => void }> = ({ durations, value, onChange }) =>
  durations.length > 1 ? (
    <div className="mb-4">
      <p className={sub}>Duration</p>
      <div className="grid grid-cols-2 gap-2">
        {durations.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onChange(d.id)}
            className={`rounded-xl border p-3 text-left text-sm ${
              d.id === value ? 'border-brand bg-brand/5 font-bold text-zinc-900 dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
            }`}
          >
            {d.label}
            <span className="block text-xs font-black text-brand">{naira(d.price)}</span>
          </button>
        ))}
      </div>
    </div>
  ) : null;

export const Esim: React.FC = () => {
  const [data, setData] = useState<{ enabled: boolean; travel: boolean; reissuePrice: number; plans: Plan[] } | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const [tab, setTab] = useState<'lines' | 'travel'>('lines');
  const [q, setQ] = useState('');

  // travel catalogue
  const [country, setCountry] = useState('');
  const [tPage, setTPage] = useState(1);
  const [travel, setTravel] = useState<{ plans: TravelPlan[]; page: number; totalPages: number } | null>(null);
  const [tErr, setTErr] = useState('');

  // the open sheet + its state
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [durationId, setDurationId] = useState('');
  const [imei, setImei] = useState('');
  const [check, setCheck] = useState<Check | null>(null);
  const [targetId, setTargetId] = useState('');
  const [quote, setQuote] = useState<any | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const poll = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [open, setOpen] = useState<any | null>(null); // eSIM details
  const [detailMsg, setDetailMsg] = useState<Msg>(null);

  const loadOrders = useCallback(
    () =>
      esimService
        .orders()
        .then((r) => {
          const list = r.data?.orders || [];
          setOrders(list);
          setOpen((cur: any) => (cur ? list.find((o: any) => o.id === cur.id) || cur : cur));
        })
        .catch(() => {}),
    []
  );

  useEffect(() => {
    esimService
      .plans()
      .then((r) => {
        const d = { enabled: !!r.data?.enabled, travel: !!r.data?.travel, reissuePrice: Number(r.data?.reissuePrice) || 0, plans: r.data?.plans || [] };
        setData(d);
        if (!d.enabled && d.travel) setTab('travel');
      })
      .catch((e) => setLoadErr(errText(e, 'Could not load eSIM plans.')));
    loadOrders();
    return () => {
      if (poll.current) clearTimeout(poll.current);
    };
  }, [loadOrders]);

  useEffect(() => {
    if (tab !== 'travel' || !data?.travel) return;
    setTravel(null);
    setTErr('');
    esimService
      .travelPlans(country, tPage)
      .then((r) => setTravel({ plans: r.data?.plans || [], page: r.data?.page || 1, totalPages: r.data?.totalPages || 1 }))
      .catch((e) => setTErr(errText(e, 'Could not load travel plans.')));
  }, [tab, country, tPage, data?.travel]);

  // keep "Preparing" eSIMs fresh
  useEffect(() => {
    if (!orders.some((o) => o.status === 'processing')) return;
    const t = setTimeout(loadOrders, 15000);
    return () => clearTimeout(t);
  }, [orders, loadOrders]);

  const plans = data?.plans || [];
  const planById = (id: string) => plans.find((p) => p.id === id) || null;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return plans.filter((p) => !t || `${p.name} ${p.country} ${p.allowance || ''}`.toLowerCase().includes(t));
  }, [plans, q]);
  const childrenOf = (id: number) => orders.filter((o) => o.parentId === id);

  /* ---------------- sheets ---------------- */

  const openSheet = (s: Sheet) => {
    if (poll.current) clearTimeout(poll.current);
    setSheet(s);
    setCheck(null);
    setQuote(null);
    setMsg(null);
    setBusy(null);
    setTargetId('');
    if (s.type === 'buy' || s.type === 'renew') setDurationId(s.plan.durations[0]?.id || '');
    else setDurationId('');
  };
  const closeSheet = () => {
    if (busy === 'pay') return;
    if (poll.current) clearTimeout(poll.current);
    setSheet(null);
  };

  const pollCheck = (id: number, tries = 0) => {
    poll.current = setTimeout(async () => {
      try {
        const r = await esimService.getCheck(id);
        const c: Check = r.data?.check;
        setCheck(c);
        if (c.status === 'pending' && tries < 40) pollCheck(id, tries + 1);
        else setBusy(null);
      } catch (e) {
        setMsg({ tone: 'err', text: errText(e, 'Could not read the phone check.') });
        setBusy(null);
      }
    }, 3000);
  };

  const runCheck = async (planId: string) => {
    setBusy('check');
    setMsg(null);
    setCheck(null);
    try {
      const r = await esimService.checkImei(imei.replace(/\D/g, ''), planId);
      const c: Check = r.data?.check;
      setCheck(c);
      if (c.status === 'pending') pollCheck(c.id);
      else setBusy(null);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not check this phone.') });
      setBusy(null);
    }
  };

  const passed = !!check && check.status === 'passed' && check.supported === true;
  const failed = !!check && check.status !== 'pending' && !passed;

  const finish = async (r: any, fallback: string) => {
    setMsg({ tone: 'ok', text: r.data?.message || fallback });
    await loadOrders();
    setTimeout(() => {
      setSheet(null);
      if (r.data?.order) {
        setDetailMsg(null);
        setOpen(r.data.order);
      }
    }, 900);
  };

  const pay = async (fn: () => Promise<any>, fallbackOk: string, fallbackErr: string) => {
    setBusy('pay');
    setMsg(null);
    try {
      await finish(await fn(), fallbackOk);
    } catch (e: any) {
      setMsg({ tone: 'err', text: errText(e, fallbackErr) });
      if (e?.response?.data?.code === 'PRICE_CHANGED' || e?.data?.code === 'PRICE_CHANGED') setQuote(null);
    } finally {
      setBusy(null);
    }
  };

  const getQuote = async (lineId: number) => {
    setBusy('quote');
    setMsg(null);
    setQuote(null);
    try {
      const r = await esimService.quoteChange(lineId, targetId, durationId);
      setQuote(r.data?.quote);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not price this change.') });
    } finally {
      setBusy(null);
    }
  };

  const copy = (t: string) => navigator.clipboard?.writeText(t).catch(() => {});

  const phoneCheck = (planId: string) => (
    <>
      <div className="flex gap-2">
        <input
          value={imei}
          onChange={(e) => {
            setImei(e.target.value);
            setCheck(null);
          }}
          inputMode="numeric"
          maxLength={20}
          placeholder="15-digit IMEI (dial *#06#)"
          className={`${input} font-mono`}
          disabled={busy !== null}
        />
        <button
          type="button"
          onClick={() => runCheck(planId)}
          disabled={busy !== null || imei.replace(/\D/g, '').length !== 15}
          className="shrink-0 rounded-xl border border-zinc-200 px-4 text-sm font-bold text-zinc-800 disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
        >
          {busy === 'check' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}
        </button>
      </div>
      {check?.status === 'pending' && (
        <p className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking your phone… this can take a minute.
        </p>
      )}
      {passed && (
        <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> {check?.deviceName || 'Your phone'} supports this eSIM.
        </p>
      )}
      {failed && (
        <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-rose-500">
          <AlertCircle className="h-4 w-4" /> {check?.message || 'This phone does not support this eSIM.'}
        </p>
      )}
    </>
  );

  const priceRow = (label: string, price: number | null) => (
    <div className="flex items-center justify-between rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03]">
      <span className="text-sm text-zinc-600 dark:text-zinc-300">{label}</span>
      <span className="text-xl font-black text-zinc-900 dark:text-white">{price === null ? '—' : price > 0 ? naira(price) : 'Free'}</span>
    </div>
  );

  /* ---------------- render ---------------- */

  const lineActions = (o: any) => {
    if (o.kind !== 'new' || o.refunded) return null;
    const plan = planById(o.planId);
    const canRenew = !!plan && plan.renewable && !plan.oneTime && ['delivered', 'expired'].includes(o.status);
    const active = o.status === 'delivered';
    if (!canRenew && !active) return null;
    return (
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button type="button" disabled={!canRenew} onClick={() => plan && openSheet({ type: 'renew', line: o, plan })} className={ghost}>
          <CalendarPlus className="h-4 w-4" /> Renew
        </button>
        <button type="button" disabled={!active} onClick={() => openSheet({ type: 'reissue', line: o })} className={ghost}>
          <QrCode className="h-4 w-4" /> New QR
        </button>
        <button type="button" disabled={!active} onClick={() => openSheet({ type: 'change', line: o })} className={ghost}>
          <ArrowLeftRight className="h-4 w-4" /> Change plan
        </button>
      </div>
    );
  };

  const target = planById(targetId);
  const targetDur = target?.durations.find((d) => d.id === durationId) || null;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <Cpu className="h-6 w-6 text-brand" /> eSIM
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Get a mobile line or travel data on your phone without a physical SIM. Paid from your wallet.</p>
      </div>

      {/* My eSIMs */}
      {orders.length > 0 && (
        <div className={card}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">My eSIMs</h2>
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {orders.map((o) => {
              const s = STATUS[o.status] || STATUS.processing;
              const label = o.status === 'delivered' && DONE_LABEL[o.kind] ? DONE_LABEL[o.kind] : s.label;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setDetailMsg(null);
                    setOpen(o);
                  }}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    {o.kind === 'travel' ? <Plane className="h-5 w-5" /> : o.kind === 'new' ? <Smartphone className="h-5 w-5" /> : <RefreshCw className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {KIND[o.kind] && o.kind !== 'travel' ? `${KIND[o.kind]} · ` : ''}
                      {o.planName}
                    </span>
                    <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {o.ref}
                      {o.parentRef ? ` → ${o.parentRef}` : ''} · {o.duration || ''} {o.location ? `· ${o.location}` : ''}
                      {o.note ? ` · ${o.note}` : ''}
                    </span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${s.cls}`}>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Catalogue */}
      <div className={card}>
        {data?.travel && data.enabled && (
          <div className="mb-4 inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-white/[0.05]">
            {(
              [
                ['lines', 'Lines & plans', Smartphone],
                ['travel', 'Travel data', Plane],
              ] as const
            ).map(([k, l, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold ${tab === k ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/10 dark:text-white' : 'text-zinc-500'}`}
              >
                <Icon className="h-4 w-4" /> {l}
              </button>
            ))}
          </div>
        )}

        {tab === 'lines' ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Plans</h2>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search country or plan" className={`${input} pl-9`} />
              </div>
            </div>
            {loadErr ? (
              <p className="text-sm text-rose-500">{loadErr}</p>
            ) : !data ? (
              <p className="flex items-center gap-2 text-sm text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
              </p>
            ) : !data.enabled ? (
              <p className="rounded-2xl bg-zinc-50 p-6 text-center text-sm text-zinc-500 dark:bg-white/[0.03]">eSIM is coming soon.</p>
            ) : shown.length === 0 ? (
              <p className="text-sm text-zinc-500">No plans match your search.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((p) => {
                  const from = Math.min(...p.durations.map((d) => d.price));
                  return (
                    <div key={p.id} className="flex flex-col rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
                          <Globe2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-zinc-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {p.country}
                            {p.allowance ? ` · ${p.allowance}` : ''}
                            {p.oneTime ? ' · One-time' : p.renewable ? ' · Renewable' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex items-end justify-between">
                        <span className="text-xs text-zinc-500">
                          {p.durations.length > 1 ? 'From ' : ''}
                          <b className="text-lg font-black text-zinc-900 dark:text-white">{naira(from)}</b>
                        </span>
                        <button type="button" onClick={() => openSheet({ type: 'buy', plan: p })} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white active:scale-95">
                          Buy
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Travel data eSIMs</h2>
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setTPage(1);
                }}
                className={`${input} w-full sm:w-64`}
                aria-label="Country"
              >
                {COUNTRIES.map(([c, n]) => (
                  <option key={c} value={c}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            {tErr ? (
              <p className="text-sm text-rose-500">{tErr}</p>
            ) : !travel ? (
              <p className="flex items-center gap-2 text-sm text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading travel plans…
              </p>
            ) : travel.plans.length === 0 ? (
              <p className="text-sm text-zinc-500">No travel plans for this country yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {travel.plans.map((p) => (
                  <div key={p.code} className="flex flex-col rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
                        <Plane className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-zinc-900 dark:text-white">{p.name}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {p.data} · {p.days} days · {p.countries.length > 3 ? `${p.countries.length} countries` : p.countries.map((c) => c.name).join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <b className="text-lg font-black text-zinc-900 dark:text-white">{naira(p.price)}</b>
                      <button type="button" onClick={() => openSheet({ type: 'travel', plan: p })} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white active:scale-95">
                        Buy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {travel && travel.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-end gap-2 text-xs">
                <button type="button" disabled={tPage <= 1} onClick={() => setTPage(tPage - 1)} className={ghost} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span>
                  {travel.page} / {travel.totalPages}
                </span>
                <button type="button" disabled={tPage >= travel.totalPages} onClick={() => setTPage(tPage + 1)} className={ghost} aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ---------- Buy a line ---------- */}
      {sheet?.type === 'buy' &&
        (() => {
          const plan = sheet.plan;
          const dur = plan.durations.find((d) => d.id === durationId) || null;
          return (
            <Modal onClose={closeSheet} title={plan.name} subtitle={`${plan.country}${plan.allowance ? ` · ${plan.allowance}` : ''}`}>
              <DurationPicker durations={plan.durations} value={durationId} onChange={setDurationId} />
              <p className={sub}>1 · Check your phone</p>
              {phoneCheck(plan.id)}
              <p className={`${sub} mt-5`}>2 · Pay from wallet</p>
              {priceRow(dur?.label || '', dur ? dur.price : null)}
              <Note msg={msg} />
              <button
                type="button"
                onClick={() => check && dur && pay(() => esimService.buy({ planId: plan.id, durationId: dur.id, imeiCheckId: check.id }), 'eSIM ordered.', 'Could not complete the order.')}
                disabled={!passed || !dur || busy !== null}
                className={payBtn}
              >
                {busy === 'pay' && <Loader2 className="h-4 w-4 animate-spin" />} {passed ? `Pay ${dur ? naira(dur.price) : ''}` : 'Check your phone first'}
              </button>
            </Modal>
          );
        })()}

      {/* ---------- Renew ---------- */}
      {sheet?.type === 'renew' &&
        (() => {
          const dur = sheet.plan.durations.find((d) => d.id === durationId) || null;
          return (
            <Modal onClose={closeSheet} title="Renew eSIM" subtitle={`${sheet.line.ref} · ${sheet.line.planName}`}>
              <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-300">Adds more time to the same eSIM. Nothing to scan again.</p>
              <DurationPicker durations={sheet.plan.durations} value={durationId} onChange={setDurationId} />
              {priceRow(dur?.label || '', dur ? dur.price : null)}
              <Note msg={msg} />
              <button type="button" disabled={!dur || busy !== null} onClick={() => dur && pay(() => esimService.renew(sheet.line.id, dur.id), 'eSIM renewed.', 'Could not renew.')} className={payBtn}>
                {busy === 'pay' && <Loader2 className="h-4 w-4 animate-spin" />} Pay {dur ? naira(dur.price) : ''}
              </button>
            </Modal>
          );
        })()}

      {/* ---------- New QR (reissue) ---------- */}
      {sheet?.type === 'reissue' && (
        <Modal onClose={closeSheet} title="New QR code" subtitle={`${sheet.line.ref} · ${sheet.line.planName}`}>
          <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-300">
            Lost the QR, deleted the eSIM or changed phone? Get a new QR for the same line. <b>The old QR stops working.</b>
          </p>
          <p className={sub}>1 · Check the phone it will go on</p>
          {phoneCheck(sheet.line.planId)}
          <p className={`${sub} mt-5`}>2 · Pay from wallet</p>
          {priceRow('New QR code', data?.reissuePrice ?? null)}
          <Note msg={msg} />
          <button
            type="button"
            disabled={!passed || busy !== null}
            onClick={() => check && pay(() => esimService.reissue(sheet.line.id, check.id), 'New QR ordered.', 'Could not issue a new QR.')}
            className={payBtn}
          >
            {busy === 'pay' && <Loader2 className="h-4 w-4 animate-spin" />} {passed ? (data?.reissuePrice ? `Pay ${naira(data.reissuePrice)}` : 'Get new QR') : 'Check the phone first'}
          </button>
        </Modal>
      )}

      {/* ---------- Change plan ---------- */}
      {sheet?.type === 'change' && (
        <Modal onClose={closeSheet} title="Change plan" subtitle={`${sheet.line.ref} · now on ${sheet.line.planName}`}>
          <p className={sub}>New plan</p>
          <select
            value={targetId}
            onChange={(e) => {
              setTargetId(e.target.value);
              setDurationId(planById(e.target.value)?.durations[0]?.id || '');
              setQuote(null);
              setMsg(null);
            }}
            className={`${input} mb-4`}
          >
            <option value="">Choose a plan…</option>
            {plans
              .filter((p) => p.id !== sheet.line.planId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.country}
                  {p.allowance ? ` · ${p.allowance}` : ''}
                </option>
              ))}
          </select>
          {target && (
            <DurationPicker
              durations={target.durations}
              value={durationId}
              onChange={(id) => {
                setDurationId(id);
                setQuote(null);
              }}
            />
          )}
          {!quote ? (
            <button type="button" disabled={!target || !targetDur || busy !== null} onClick={() => getQuote(sheet.line.id)} className={payBtn}>
              {busy === 'quote' && <Loader2 className="h-4 w-4 animate-spin" />} See price
            </button>
          ) : (
            <>
              <div className="space-y-1.5 rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">
                <p>
                  {quote.planName} · {quote.durationLabel}
                </p>
                {quote.keptDays > 0 && <p>Days kept from your current plan: {quote.keptDays}</p>}
                {quote.addedDays > 0 && <p>Days added: {quote.addedDays}</p>}
                {quote.totalDays > 0 && (
                  <p className="font-bold text-zinc-900 dark:text-white">
                    Total: {quote.totalDays} days{quote.expiresAt ? ` · until ${new Date(quote.expiresAt).toLocaleDateString()}` : ''}
                  </p>
                )}
                {quote.mode !== 'now' && (
                  <p className="text-sky-600 dark:text-sky-400">
                    This change is booked to start {quote.chargedOn ? `on ${new Date(quote.chargedOn).toLocaleDateString()}` : 'when your current plan ends'}. You pay now and can cancel for a refund
                    before then.
                  </p>
                )}
              </div>
              <div className="mt-3">
                {priceRow('To pay', quote.price)}
              </div>
            </>
          )}
          <Note msg={msg} />
          {quote && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => pay(() => esimService.changePlan(sheet.line.id, quote.planId, quote.durationId, quote.price), 'Plan changed.', 'Could not change plan.')}
              className={payBtn}
            >
              {busy === 'pay' && <Loader2 className="h-4 w-4 animate-spin" />} {quote.price > 0 ? `Pay ${naira(quote.price)}` : 'Confirm change'}
            </button>
          )}
        </Modal>
      )}

      {/* ---------- Travel ---------- */}
      {sheet?.type === 'travel' && (
        <Modal onClose={closeSheet} title={sheet.plan.name} subtitle={`${sheet.plan.data} · ${sheet.plan.days} days`}>
          <p className={sub}>Works in</p>
          <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-300">{sheet.plan.countries.map((c) => c.name).join(', ')}</p>
          <p className="mb-4 text-xs text-zinc-500">Data only (no calls or SMS). Your phone must support eSIM. You get the QR code straight away.</p>
          {priceRow(sheet.plan.data, sheet.plan.price)}
          <Note msg={msg} />
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => pay(() => esimService.buyTravel(sheet.plan.code, country, tPage), 'Travel eSIM ready.', 'Could not complete the order.')}
            className={payBtn}
          >
            {busy === 'pay' && <Loader2 className="h-4 w-4 animate-spin" />} Pay {naira(sheet.plan.price)}
          </button>
        </Modal>
      )}

      {/* ---------- eSIM details ---------- */}
      {open && !sheet && (
        <Modal onClose={() => setOpen(null)} title={`${KIND[open.kind] && open.kind !== 'travel' ? `${KIND[open.kind]} · ` : ''}${open.planName}`} subtitle={`${open.ref}${open.parentRef ? ` → ${open.parentRef}` : ''} · ${naira(open.amount)}`}>
          {open.status === 'booked' ? (
            <div className="rounded-2xl bg-sky-500/10 p-4 text-sm text-sky-700 dark:text-sky-300">
              <p className="font-bold">Plan change booked</p>
              <p className="mt-1 text-xs">{open.note || 'It starts when your current plan ends.'}</p>
              <button
                type="button"
                disabled={busy !== null}
                onClick={async () => {
                  if (!window.confirm(`Cancel this plan change? ${naira(open.amount)} goes back to your wallet.`)) return;
                  setBusy('cancel');
                  setDetailMsg(null);
                  try {
                    const r = await esimService.cancelChange(open.id);
                    setDetailMsg({ tone: 'ok', text: r.data?.message || 'Cancelled.' });
                    if (r.data?.order) setOpen(r.data.order);
                    loadOrders();
                  } catch (e) {
                    setDetailMsg({ tone: 'err', text: errText(e, 'Could not cancel.') });
                  } finally {
                    setBusy(null);
                  }
                }}
                className={`${ghost} mt-3`}
              >
                {busy === 'cancel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Cancel booking
              </button>
            </div>
          ) : open.status === 'delivered' && (open.kind === 'renew' || open.kind === 'plan_change') ? (
            <p className="rounded-2xl bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              {open.kind === 'renew' ? `${open.parentRef} was renewed for ${open.duration}.` : `${open.parentRef} now runs on ${open.planName} (${open.duration}).`} Nothing to scan again.
            </p>
          ) : open.status === 'delivered' ? (
            <div className="space-y-3">
              {open.qrUrl && (
                <div className="flex flex-col items-center rounded-2xl bg-white p-4 ring-1 ring-zinc-200">
                  <img src={open.qrUrl} alt="eSIM QR code" className="h-56 w-56 object-contain" />
                  <p className="mt-2 flex items-center gap-1 text-xs text-zinc-500">
                    <QrCode className="h-3.5 w-3.5" /> Settings → Mobile data → Add eSIM → scan
                  </p>
                </div>
              )}
              {open.activationCode && (
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wider text-zinc-500">Activation code</p>
                  <div className="flex items-center gap-2">
                    <code className="min-w-0 flex-1 break-all rounded-xl bg-zinc-100 px-3 py-2 font-mono text-xs dark:bg-white/[0.06] dark:text-zinc-200">{open.activationCode}</code>
                    <button type="button" onClick={() => copy(open.activationCode)} aria-label="Copy activation code" className="rounded-xl border border-zinc-200 p-2 dark:border-white/10">
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
              <p className="text-xs text-zinc-500">
                {open.phoneNumber ? `Number ${open.phoneNumber} · ` : ''}
                {open.location ? `${open.location} · ` : ''}
                {open.iccid ? `ICCID ${open.iccid} · ` : ''}
                {open.apn ? `APN ${open.apn} · ` : ''}
                {open.expiresAt ? `Expires ${new Date(open.expiresAt).toLocaleDateString()}` : ''}
              </p>
              {open.note && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{open.note}</p>}
              {open.kind === 'travel' && (
                <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03]">
                  {open.usage ? (
                    <>
                      <p className="text-sm font-bold text-zinc-900 dark:text-white">{open.usage.remaining || gb(open.usage.remainingBytes)} left</p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.min(100, (open.usage.usedBytes / Math.max(1, open.usage.usedBytes + open.usage.remainingBytes)) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        {gb(open.usage.usedBytes)} used · checked {new Date(open.usage.at).toLocaleTimeString()}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-zinc-500">See how much data is left.</p>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={async () => {
                      setBusy('usage');
                      setDetailMsg(null);
                      try {
                        const r = await esimService.usage(open.id);
                        if (r.data?.order) setOpen(r.data.order);
                      } catch (e) {
                        setDetailMsg({ tone: 'err', text: errText(e, 'Could not read data usage.') });
                      } finally {
                        setBusy(null);
                      }
                    }}
                    className={`${ghost} mt-3`}
                  >
                    {busy === 'usage' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Check data left
                  </button>
                </div>
              )}
            </div>
          ) : open.refunded ? (
            <p className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">
              {open.status === 'cancelled' ? 'Cancelled.' : 'This order could not be completed.'} {naira(open.refundAmount || open.amount)} was refunded to your wallet.
            </p>
          ) : open.status === 'expired' ? (
            <p className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">This eSIM has expired.</p>
          ) : (
            <div className="rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
              <p className="flex items-center gap-2 font-bold">
                <Loader2 className="h-4 w-4 animate-spin" /> Your eSIM is being prepared
              </p>
              <p className="mt-1 text-xs">It usually takes a few minutes. The QR code will show here when it’s ready.</p>
              <button
                type="button"
                onClick={async () => {
                  const r = await esimService.order(open.id).catch(() => null);
                  if (r?.data?.order) setOpen(r.data.order);
                  loadOrders();
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold underline"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
          )}

          {lineActions(open)}

          {open.kind === 'new' && childrenOf(open.id).length > 0 && (
            <div className="mt-4">
              <p className={sub}>History</p>
              <ul className="space-y-1 text-xs text-zinc-500">
                {childrenOf(open.id).map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setOpen(c)} className="underline-offset-2 hover:underline">
                      {new Date(c.createdAt).toLocaleDateString()} · {KIND[c.kind] || c.kind} · {c.planName} · {naira(c.amount)} · {(STATUS[c.status] || STATUS.processing).label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Note msg={detailMsg} />
        </Modal>
      )}
    </div>
  );
};

export default Esim;
