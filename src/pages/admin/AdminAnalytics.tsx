import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  ShoppingBag,
  Coins,
  Wallet,
  UserPlus,
  Receipt,
  Users,
  AlertCircle,
  Table2,
  LineChart,
} from 'lucide-react';
import { adminService } from '../../services/api';
import { useCountUp } from '../../hooks/useCountUp';

/* ------------------------------------------------------------------ */
/* Admin → Analytics                                                    */
/* One series per chart in the brand ink (black / white), so no extra  */
/* colours and never a second y-axis. Tap or arrow-key a bar to read   */
/* it (no hover — brand rule); every chart has a table view.           */
/* ------------------------------------------------------------------ */

type Kpi = { value: number; previous: number };
type Day = { day: string; revenue: number; profit: number; orders: number; deposits: number; signups: number };
type Analytics = {
  days: number;
  kpis: Record<'revenue' | 'profit' | 'orders' | 'avgOrder' | 'deposits' | 'signups' | 'buyers', Kpi>;
  snapshot: { walletBalances: number; users: number };
  series: Day[];
  byProduct: { key: string; label: string; orders: number; revenue: number; profit: number }[];
  byChannel: { label: string; count: number; total: number }[];
  byStatus: { status: string; count: number }[];
  topServices: { product: string; name: string; orders: number; revenue: number; profit: number }[];
  topCustomers: { username: string; orders: number; spent: number }[];
};

const PERIODS = [
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
  { days: 365, label: '1Y' },
];

type Metric = 'revenue' | 'profit' | 'orders' | 'deposits' | 'signups';
const METRICS: { key: Metric; label: string; money: boolean }[] = [
  { key: 'revenue', label: 'Revenue', money: true },
  { key: 'profit', label: 'Profit', money: true },
  { key: 'orders', label: 'Orders', money: false },
  { key: 'deposits', label: 'Deposits', money: true },
  { key: 'signups', label: 'New users', money: false },
];

const naira = (n: number, compact = false) =>
  compact && Math.abs(n) >= 1000
    ? `₦${new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 }).format(n)}`
    : `₦${n.toLocaleString('en-NG', { minimumFractionDigits: compact ? 0 : 2, maximumFractionDigits: compact ? 0 : 2 })}`;
const count = (n: number, compact = false) => (compact && n >= 1000 ? new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : Math.round(n).toLocaleString('en-NG'));
const fmt = (n: number, money: boolean, compact = false) => (money ? naira(n, compact) : count(n, compact));

const card = 'rounded-3xl border border-zinc-200 bg-white dark:border-white/[0.07] dark:bg-[#111113]';

/* ----------------------------- buckets ------------------------------ */

type Bucket = { key: string; label: string; long: string } & Record<Metric, number>;

/** daily for 7/30 days, weekly for 90, monthly for a year — so bars stay readable */
function bucketize(series: Day[], days: number): Bucket[] {
  const fmtDay = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  const add = (b: Bucket, d: Day) => {
    b.revenue += d.revenue;
    b.profit += d.profit;
    b.orders += d.orders;
    b.deposits += d.deposits;
    b.signups += d.signups;
  };
  const empty = (key: string, label: string, long: string): Bucket => ({ key, label, long, revenue: 0, profit: 0, orders: 0, deposits: 0, signups: 0 });

  if (days <= 31) {
    return series.map((d) => {
      const b = empty(d.day, fmtDay(d.day, days <= 7 ? { weekday: 'short' } : { day: 'numeric' }), fmtDay(d.day, { weekday: 'short', day: 'numeric', month: 'short' }));
      add(b, d);
      return b;
    });
  }
  const out: Bucket[] = [];
  if (days <= 92) {
    for (let i = 0; i < series.length; i += 7) {
      const chunk = series.slice(i, i + 7);
      const first = chunk[0].day;
      const last = chunk[chunk.length - 1].day;
      const b = empty(first, fmtDay(first, { day: 'numeric', month: 'short' }), `${fmtDay(first, { day: 'numeric', month: 'short' })} – ${fmtDay(last, { day: 'numeric', month: 'short' })}`);
      chunk.forEach((d) => add(b, d));
      out.push(b);
    }
    return out;
  }
  const byMonth = new Map<string, Bucket>();
  for (const d of series) {
    const k = d.day.slice(0, 7);
    if (!byMonth.has(k)) byMonth.set(k, empty(k, fmtDay(`${k}-01`, { month: 'short' }), fmtDay(`${k}-01`, { month: 'long', year: 'numeric' })));
    add(byMonth.get(k)!, d);
  }
  return [...byMonth.values()];
}

/** 3–4 round gridline values */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0];
  const raw = max / 3;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/* ----------------------------- pieces ------------------------------- */

const Delta: React.FC<{ kpi: Kpi; invert?: boolean }> = ({ kpi }) => {
  const { value, previous } = kpi;
  if (!previous && !value) return <span className="text-[11px] text-zinc-400">No activity</span>;
  if (!previous) return <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">New this period</span>;
  const pct = ((value - previous) / Math.abs(previous)) * 100;
  const flat = Math.abs(pct) < 0.5;
  const up = pct > 0;
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
        flat ? 'text-zinc-500 dark:text-zinc-400' : up ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {flat ? 'No change' : `${up ? '+' : ''}${pct.toFixed(pct > -10 && pct < 10 ? 1 : 0)}%`}
      <span className="font-medium text-zinc-400"> vs prev.</span>
    </span>
  );
};

const KpiTile: React.FC<{ icon: React.ElementType; label: string; kpi: Kpi; money?: boolean; hint?: string; i: number }> = ({ icon: Icon, label, kpi, money, hint, i }) => {
  const v = useCountUp(kpi.value, 900);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`${card} min-w-0 p-4 sm:p-5`}
    >
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </p>
      <p className="mt-1.5 truncate text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white sm:text-2xl" title={fmt(kpi.value, !!money)}>
        {fmt(v, !!money, true)}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2">
        <Delta kpi={kpi} />
      </div>
      {hint && <p className="mt-1 text-[10px] text-zinc-400">{hint}</p>}
    </motion.div>
  );
};

/** Single-series column chart: tap / arrow keys select a bar, the readout shows its value */
const TrendChart: React.FC<{ buckets: Bucket[]; metric: Metric; money: boolean }> = ({ buckets, metric, money }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [sel, setSel] = useState(buckets.length - 1);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setSel(buckets.length - 1), [buckets.length, metric]);

  const H = 220;
  const padL = 52;
  const padB = 26;
  const padT = 10;
  const plotW = w - padL - 4;
  const plotH = H - padB - padT;
  const values = buckets.map((b) => b[metric]);
  const min = Math.min(0, ...values);
  const ticks = niceTicks(Math.max(...values, 0));
  const top = ticks[ticks.length - 1] || 1;
  const range = top - min || 1;
  const y = (v: number) => padT + plotH - ((v - min) / range) * plotH;
  const slot = plotW / Math.max(buckets.length, 1);
  const gap = 2;
  const barW = Math.max(2, slot - gap);
  const labelEvery = Math.ceil(buckets.length / Math.max(1, Math.floor(plotW / 44)));
  const s = buckets[Math.min(sel, buckets.length - 1)];

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSel((i) => Math.min(i + 1, buckets.length - 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSel((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home') setSel(0);
    else if (e.key === 'End') setSel(buckets.length - 1);
  };

  return (
    <div ref={wrapRef} className="w-full min-w-0">
      {/* readout for the selected bar */}
      <div className="mb-2 flex items-baseline justify-between gap-3" aria-live="polite">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{s?.long}</span>
        <span className="text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">{s ? fmt(s[metric], money) : '—'}</span>
      </div>
      <svg
        width={w}
        height={H}
        role="img"
        aria-label={`${METRICS.find((m) => m.key === metric)?.label} per period. Use left and right arrow keys to read each bar.`}
        tabIndex={0}
        onKeyDown={onKey}
        className="block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
      >
        {/* recessive grid + y labels */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - 4} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-white/[0.07]" strokeWidth={1} />
            <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-zinc-400 text-[10px] tabular-nums">
              {fmt(t, money, true)}
            </text>
          </g>
        ))}
        {/* bars: 4px rounded data-end, square at the baseline, 2px gap */}
        {buckets.map((b, i) => {
          const v = b[metric];
          const x = padL + i * slot + gap / 2;
          const y0 = y(Math.max(0, v));
          const h = Math.max(v === 0 ? 0 : 1.5, Math.abs(y(v) - y(0)));
          const r = Math.min(4, barW / 2, h);
          const active = i === sel;
          const path = v >= 0
            ? `M${x},${y0 + h} V${y0 + r} Q${x},${y0} ${x + r},${y0} H${x + barW - r} Q${x + barW},${y0} ${x + barW},${y0 + r} V${y0 + h} Z`
            : `M${x},${y(0)} V${y(0) + h - r} Q${x},${y(0) + h} ${x + r},${y(0) + h} H${x + barW - r} Q${x + barW},${y(0) + h} ${x + barW},${y(0) + h - r} V${y(0)} Z`;
          return (
            <g key={b.key}>
              {/* hit target: the whole column, bigger than the bar */}
              <rect x={padL + i * slot} y={padT} width={slot} height={plotH} fill="transparent" onClick={() => setSel(i)} className="cursor-pointer" />
              <motion.path
                d={path}
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                transition={{ delay: Math.min(i, 30) * 0.012, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: `${x + barW / 2}px ${y(0)}px` }}
                className={`pointer-events-none ${active ? 'fill-zinc-950 dark:fill-white' : 'fill-zinc-400 dark:fill-zinc-500'}`}
              />
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" className={`text-[10px] ${active ? 'fill-zinc-900 font-semibold dark:fill-white' : 'fill-zinc-400'}`}>
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
        <line x1={padL} x2={w - 4} y1={y(0)} y2={y(0)} className="stroke-zinc-300 dark:stroke-white/20" strokeWidth={1} />
      </svg>
    </div>
  );
};

/** Labelled horizontal bars for a breakdown — identity by label, magnitude by length */
const BarList: React.FC<{ rows: { label: string; value: number; sub?: string }[]; money: boolean; empty: string }> = ({ rows, money, empty }) => {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (!rows.length || max <= 0) return <p className="py-6 text-center text-sm text-zinc-500">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold text-zinc-800 dark:text-zinc-100">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              <b className="text-zinc-900 dark:text-white">{fmt(r.value, money)}</b>
              {r.sub && <span className="ml-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">{r.sub}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-brand dark:bg-brand"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }}
              transition={{ delay: i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

const Section: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, subtitle, right, children, className = '' }) => (
  <section className={`${card} min-w-0 p-4 sm:p-6 ${className}`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white">{title}</h2>
        {subtitle && <p className="text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
      </div>
      {right}
    </div>
    {children}
  </section>
);

const STATUS_LABEL: Record<string, string> = {
  completed: 'Completed',
  partial: 'Partly delivered',
  processing: 'Processing',
  pending: 'Pending',
  in_progress: 'In progress',
  waiting: 'Waiting',
  review: 'Needs review',
  failed: 'Failed',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
  refunded: 'Refunded',
  expired: 'Expired',
};

/* ------------------------------- page ------------------------------- */

export const AdminAnalytics: React.FC = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [metric, setMetric] = useState<Metric>('revenue');
  const [table, setTable] = useState(false);
  const [spin, setSpin] = useState(0);

  const load = async (d = days) => {
    setLoading(true);
    setErr('');
    try {
      const res = await adminService.getAnalytics(d);
      setData(res.data?.analytics || null);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const buckets = useMemo(() => (data ? bucketize(data.series, data.days) : []), [data]);
  const m = METRICS.find((x) => x.key === metric)!;
  const periodLabel = days === 365 ? 'last 12 months' : `last ${days} days`;
  const totalStatus = data?.byStatus.reduce((a, b) => a + b.count, 0) || 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 pb-12 pt-4 sm:space-y-6 sm:px-6 sm:pt-6 lg:px-8">
      {/* header + period */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
            <BarChart3 className="h-6 w-6" /> Analytics
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Sales, profit, deposits and sign-ups for the {periodLabel}, compared with the period before.</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <div role="radiogroup" aria-label="Period" className="flex rounded-2xl border border-zinc-200 bg-white p-1 dark:border-white/10 dark:bg-[#111113]">
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                role="radio"
                aria-checked={days === p.days}
                onClick={() => setDays(p.days)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${days === p.days ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Refresh"
            onClick={() => {
              setSpin((k) => k + 1);
              load();
            }}
            className="rounded-xl border border-zinc-200 p-2 text-zinc-700 active:scale-95 dark:border-white/10 dark:text-zinc-200"
          >
            <RefreshCw key={spin} className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {err && (
        <p className="flex items-center gap-2 rounded-2xl bg-rose-500/10 p-4 text-sm font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" /> {err}
        </p>
      )}

      {!data && loading && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className={`${card} block h-[112px] animate-pulse`} />
          ))}
        </div>
      )}

      {data && (
        <div className={`space-y-5 transition-opacity sm:space-y-6 ${loading ? 'opacity-60' : ''}`}>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <KpiTile i={0} icon={Coins} label="Revenue" kpi={data.kpis.revenue} money hint="Shop sales, after refunds" />
            <KpiTile i={1} icon={TrendingUp} label="Est. profit" kpi={data.kpis.profit} money hint="Revenue minus provider cost" />
            <KpiTile i={2} icon={ShoppingBag} label="Orders" kpi={data.kpis.orders} />
            <KpiTile i={3} icon={Receipt} label="Avg. order" kpi={data.kpis.avgOrder} money />
            <KpiTile i={4} icon={Wallet} label="Deposits" kpi={data.kpis.deposits} money hint="Successful wallet top-ups" />
            <KpiTile i={5} icon={UserPlus} label="New users" kpi={data.kpis.signups} />
            <KpiTile i={6} icon={Users} label="Buyers" kpi={data.kpis.buyers} hint="Users who placed an order" />
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.35 }}
              className="dx-accent min-w-0 rounded-3xl p-4 sm:p-5"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-70">Held in wallets now</p>
              <p className="mt-1.5 truncate text-xl font-extrabold tabular-nums sm:text-2xl" title={naira(data.snapshot.walletBalances)}>
                {naira(data.snapshot.walletBalances, true)}
              </p>
              <p className="mt-1 text-[11px] opacity-70">{data.snapshot.users.toLocaleString()} users in total</p>
            </motion.div>
          </div>

          {/* trend */}
          <Section
            title={`${m.label} over time`}
            subtitle={days <= 31 ? 'Per day' : days <= 92 ? 'Per week' : 'Per month'}
            right={
              <div className="flex flex-wrap items-center gap-2">
                <div role="radiogroup" aria-label="Metric" className="flex flex-wrap gap-1">
                  {METRICS.map((x) => (
                    <button
                      key={x.key}
                      type="button"
                      role="radio"
                      aria-checked={metric === x.key}
                      onClick={() => setMetric(x.key)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        metric === x.key ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                      }`}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTable((t) => !t)}
                  aria-pressed={table}
                  className="flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-600 dark:border-white/10 dark:text-zinc-300"
                >
                  {table ? <LineChart className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />} {table ? 'Chart' : 'Table'}
                </button>
              </div>
            }
          >
            {table ? (
              <div className="max-h-80 overflow-auto rounded-xl border border-zinc-100 dark:border-white/[0.06]">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-zinc-50 text-left text-[11px] uppercase tracking-wider text-zinc-500 dark:bg-[#151518] dark:text-zinc-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Period</th>
                      {METRICS.map((x) => (
                        <th key={x.key} className="px-3 py-2 text-right font-semibold">
                          {x.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                    {[...buckets].reverse().map((b) => (
                      <tr key={b.key}>
                        <td className="whitespace-nowrap px-3 py-2 text-zinc-700 dark:text-zinc-200">{b.long}</td>
                        {METRICS.map((x) => (
                          <td key={x.key} className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-zinc-900 dark:text-white">
                            {fmt(b[x.key], x.money)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <TrendChart key={`${data.days}-${metric}`} buckets={buckets} metric={metric} money={m.money} />
            )}
            {!table && <p className="mt-2 text-[11px] text-zinc-400">Tap a bar (or use ← →) to see its value.</p>}
          </Section>

          <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
            <Section title="Revenue by product" subtitle={`Orders and est. profit, ${periodLabel}`}>
              <BarList
                money
                empty="No sales in this period."
                rows={data.byProduct.map((p) => ({ label: p.label, value: p.revenue, sub: `${p.orders.toLocaleString()} orders · ${naira(p.profit, true)} profit` }))}
              />
            </Section>
            <Section title="Deposits by channel" subtitle="Successful top-ups">
              <BarList
                money
                empty="No deposits in this period."
                rows={data.byChannel.map((c) => ({ label: c.label, value: c.total, sub: `${c.count.toLocaleString()}×` }))}
              />
            </Section>
            <Section title="Order status" subtitle={`${totalStatus.toLocaleString()} orders`}>
              <BarList
                money={false}
                empty="No orders in this period."
                rows={data.byStatus.map((s) => ({
                  label: STATUS_LABEL[s.status] || s.status,
                  value: s.count,
                  sub: totalStatus ? `${Math.round((s.count / totalStatus) * 100)}%` : undefined,
                }))}
              />
            </Section>
          </div>

          <div className="grid gap-5 sm:gap-6 lg:grid-cols-5">
            <Section title="Top services" subtitle="By revenue" className="lg:col-span-3">
              {data.topServices.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No sales in this period.</p>
              ) : (
                <div className="-mx-4 overflow-x-auto sm:mx-0">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead className="text-left text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      <tr>
                        <th className="px-4 pb-2 font-semibold sm:px-2">Service</th>
                        <th className="px-2 pb-2 text-right font-semibold">Orders</th>
                        <th className="px-2 pb-2 text-right font-semibold">Revenue</th>
                        <th className="px-4 pb-2 text-right font-semibold sm:px-2">Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                      {data.topServices.map((s, i) => (
                        <tr key={`${s.product}-${s.name}-${i}`}>
                          <td className="max-w-[18rem] px-4 py-2.5 sm:px-2">
                            <span className="block truncate font-semibold text-zinc-900 dark:text-white" title={s.name}>
                              {s.name}
                            </span>
                            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{s.product}</span>
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-zinc-700 dark:text-zinc-200">{s.orders.toLocaleString()}</td>
                          <td className="px-2 py-2.5 text-right font-bold tabular-nums text-zinc-900 dark:text-white">{naira(s.revenue)}</td>
                          <td className={`px-4 py-2.5 text-right tabular-nums sm:px-2 ${s.profit < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-700 dark:text-zinc-200'}`}>{naira(s.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>
            <Section title="Top customers" subtitle="By amount spent" className="lg:col-span-2">
              {data.topCustomers.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No orders in this period.</p>
              ) : (
                <ol className="space-y-2.5">
                  {data.topCustomers.map((c, i) => (
                    <li key={c.username} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">{i + 1}</span>
                      <Link to={`/admin/users?search=${encodeURIComponent(c.username)}`} className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-900 dark:text-white">
                        @{c.username}
                      </Link>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-bold tabular-nums text-zinc-900 dark:text-white">{naira(c.spent)}</span>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{c.orders.toLocaleString()} orders</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalytics;
