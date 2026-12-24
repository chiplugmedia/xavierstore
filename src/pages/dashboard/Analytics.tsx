import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Wallet, ShoppingCart, TrendingUp, CalendarCheck, Rocket, ShoppingBag, Smartphone, Receipt, Table2, ArrowRight, AlertCircle, Clock, Cpu, PlaneTakeoff, Gift, BadgeCheck, AudioLines } from 'lucide-react';
import { shopService } from '../../services/api';
import { PageHeader, cardCls, formatNaira } from '../../components/dashboard/ServiceKit';

/* ------------------------------------------------------------------ */
/* Analytics: what the user spent and ordered over the last N days     */
/* ------------------------------------------------------------------ */

type Range = 7 | 30 | 90;
type Metric = 'spent' | 'orders';
type Product = 'smm' | 'log' | 'number' | 'vtu' | 'esim' | 'flight' | 'gift' | 'verify' | 'voice';

interface Point {
  day: string;
  orders: number;
  spent: number;
}
interface Data {
  days: number;
  totals: { spent: number; orders: number; avg: number; activeDays: number; open: number };
  products: Partial<Record<Product, { orders: number; spent: number }>>;
  series: Point[];
}

const PRODUCTS: { id: Product; label: string; icon: React.ElementType; to: string }[] = [
  { id: 'smm', label: 'Boost Orders', icon: Rocket, to: '/dashboard/boost' },
  { id: 'log', label: 'Account Purchases', icon: ShoppingBag, to: '/dashboard/buy-account' },
  { id: 'number', label: 'Number Purchases', icon: Smartphone, to: '/dashboard/buy-number' },
  { id: 'vtu', label: 'Bill Payments', icon: Receipt, to: '/dashboard/pay-bills' },
  { id: 'esim', label: 'eSIM', icon: Cpu, to: '/dashboard/esim' },
  { id: 'flight', label: 'Flight Tickets', icon: PlaneTakeoff, to: '/dashboard/flights' },
  { id: 'gift', label: 'Sending of Gifts', icon: Gift, to: '/dashboard/gifts' },
  { id: 'verify', label: 'Account Verification', icon: BadgeCheck, to: '/dashboard/verification' },
  { id: 'voice', label: 'Voice Notes', icon: AudioLines, to: '/dashboard/voice-notes' },
];

const dayLabel = (iso: string, long = false) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-NG', long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });

const compactNaira = (v: number) =>
  v >= 1_000_000 ? `₦${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` : v >= 1000 ? `₦${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : `₦${Math.round(v)}`;

/** Round the axis top up to a clean number so gridlines land on tidy values */
const niceMax = (v: number) => {
  if (v <= 0) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

/* ------------------------------ chart ------------------------------ */

/**
 * Single-series daily bar chart. Tap/click a bar to read its value (no hover effects).
 * Bars: thin, 4px rounded tops anchored to the baseline, a gap between neighbours.
 */
const DailyBars: React.FC<{ series: Point[]; metric: Metric }> = ({ series, metric }) => {
  const W = 720;
  const H = 240;
  const pad = { l: 44, r: 8, t: 12, b: 26 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const values = series.map((p) => (metric === 'spent' ? p.spent : p.orders));
  const top = niceMax(Math.max(0, ...values));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const slot = plotW / Math.max(1, series.length);
  const barW = Math.max(2, Math.min(22, slot - 2)); // ≥2px gap between bars

  // start on the latest day that has activity
  const lastActive = useMemo(() => {
    for (let i = values.length - 1; i >= 0; i--) if (values[i] > 0) return i;
    return values.length - 1;
  }, [values]);
  const [sel, setSel] = useState<number>(lastActive);
  useEffect(() => setSel(lastActive), [lastActive]);

  const fmt = (v: number) => (metric === 'spent' ? formatNaira(v) : `${v.toLocaleString()} order${v === 1 ? '' : 's'}`);
  const axis = (v: number) => (metric === 'spent' ? compactNaira(v) : Number.isInteger(v) ? String(v) : v.toFixed(1));
  const labelEvery = series.length <= 7 ? 1 : series.length <= 30 ? 6 : 15;
  const cur = series[sel];

  return (
    <div>
      {/* read-out for the selected day */}
      <div className="mb-3 flex items-end justify-between gap-3">
        <div aria-live="polite">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">{cur ? dayLabel(cur.day, true) : ''}</p>
          <p className="text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{cur ? fmt(values[sel]) : '—'}</p>
        </div>
        <p className="text-[11px] text-zinc-400">Tap a bar to see that day</p>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img" aria-label={`Daily ${metric === 'spent' ? 'spend' : 'orders'}`}>
        {/* recessive grid + y axis labels */}
        {ticks.map((t, i) => {
          const y = pad.t + plotH - (t / top) * plotH;
          return (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} className="stroke-zinc-200 dark:stroke-white/[0.07]" strokeWidth={1} strokeDasharray={i === 0 ? undefined : '3 4'} />
              <text x={pad.l - 8} y={y + 3.5} textAnchor="end" className="fill-zinc-400 text-[10px]">
                {axis(t)}
              </text>
            </g>
          );
        })}

        {series.map((p, i) => {
          const v = values[i];
          const h = v > 0 ? Math.max(3, (v / top) * plotH) : 0;
          const x = pad.l + i * slot + (slot - barW) / 2;
          const y = pad.t + plotH - h;
          const r = Math.min(4, barW / 2, h);
          const active = i === sel;
          // rounded top corners only, square at the baseline
          const d =
            h > 0
              ? `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${y + h} Z`
              : '';
          return (
            <g key={p.day} onClick={() => setSel(i)} className="cursor-pointer">
              {/* hit target bigger than the mark (full column) */}
              <rect x={pad.l + i * slot} y={pad.t} width={slot} height={plotH} fill="transparent" />
              {active && <rect x={pad.l + i * slot} y={pad.t} width={slot} height={plotH} className="fill-zinc-900/[0.04] dark:fill-white/[0.05]" />}
              {h > 0 && <path d={d} className={active ? 'fill-zinc-900 dark:fill-white' : 'fill-zinc-400 dark:fill-zinc-500'} />}
              {(i % labelEvery === 0 || i === series.length - 1) && (
                <text x={pad.l + i * slot + slot / 2} y={H - 8} textAnchor="middle" className="fill-zinc-400 text-[10px]">
                  {dayLabel(p.day)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ------------------------------ page ------------------------------ */

export const Analytics: React.FC = () => {
  const [range, setRange] = useState<Range>(30);
  const [metric, setMetric] = useState<Metric>('spent');
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const res = await shopService.analytics(range);
      setData(res.data?.analytics);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not load your analytics.');
    }
  }, [range]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const t = data?.totals;
  const tiles = [
    { label: 'Total Spent', value: t ? formatNaira(t.spent) : null, icon: Wallet },
    { label: 'Total Orders', value: t ? t.orders.toLocaleString() : null, icon: ShoppingCart },
    { label: 'Avg per Order', value: t ? formatNaira(t.avg) : null, icon: TrendingUp },
    { label: `Active Days`, value: t ? `${t.activeDays} / ${range}` : null, icon: CalendarCheck },
  ];
  const activeRows = (data?.series || []).filter((p) => p.orders > 0).reverse();
  const empty = data && data.totals.orders === 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={BarChart3} title="Analytics" subtitle={`Last ${range} days across all your activity`} onRefresh={load} />

      {/* range */}
      <div className="dx-reveal flex flex-wrap items-center justify-between gap-3" style={{ ['--d' as any]: '40ms' }}>
        <div className="inline-flex rounded-2xl border border-zinc-200 bg-white p-1 dark:border-white/[0.07] dark:bg-[#111113]" role="tablist" aria-label="Date range">
          {([7, 30, 90] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                range === r ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
        {t && t.open > 0 && (
          <Link to="/dashboard/orders" className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:border-white/10 dark:text-zinc-200">
            <Clock className="h-3.5 w-3.5" /> {t.open} order{t.open === 1 ? '' : 's'} in progress
          </Link>
        )}
      </div>

      {err && (
        <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
          <AlertCircle className="h-4 w-4" /> {err}
        </p>
      )}

      {/* headline tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile, i) => {
          const Icon = tile.icon;
          return (
            <div key={tile.label} className={`${cardCls} dx-reveal p-4 sm:p-5`} style={{ ['--d' as any]: `${80 + i * 50}ms` }}>
              <span className="dx-accent flex h-9 w-9 items-center justify-center rounded-xl">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">{tile.label}</p>
              {tile.value === null ? (
                <span className="mt-1 block h-7 w-24 animate-pulse rounded-lg bg-zinc-100 dark:bg-white/[0.05]" />
              ) : (
                <p className="mt-0.5 truncate text-[clamp(1.15rem,3.5vw,1.6rem)] font-extrabold tabular-nums text-zinc-900 dark:text-white">{tile.value}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* per service: the ones used most come first */}
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">By service</h2>
        {data && <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{PRODUCTS.filter((p) => (data.products[p.id]?.orders || 0) > 0).length} of {PRODUCTS.length} services used</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(data ? [...PRODUCTS].sort((a, b) => (data.products[b.id]?.spent || 0) - (data.products[a.id]?.spent || 0) || (data.products[b.id]?.orders || 0) - (data.products[a.id]?.orders || 0)) : PRODUCTS).map((p, i) => {
          const Icon = p.icon;
          const v = data ? data.products[p.id] || { orders: 0, spent: 0 } : undefined;
          const share = data && data.totals.spent > 0 && v ? v.spent / data.totals.spent : 0;
          return (
            <Link key={p.id} to={p.to} className={`${cardCls} dx-reveal block p-4 sm:p-5 active:scale-[0.99]`} style={{ ['--d' as any]: `${280 + i * 40}ms` }}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand dark:bg-brand/15 dark:text-brand-300">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{p.label}</h3>
                <ArrowRight className="ml-auto h-4 w-4 text-zinc-400" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">Count</p>
                  <p className="text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{v ? v.orders.toLocaleString() : '–'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">Spent</p>
                  <p className="truncate text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{v ? formatNaira(v.spent) : '–'}</p>
                </div>
              </div>
              {/* share of total spend */}
              <div className="mt-4">
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
                  <div className="h-full rounded-full bg-brand dark:bg-brand" style={{ width: `${Math.round(share * 100)}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">{Math.round(share * 100)}% of your spend</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* over time */}
      <section className={`${cardCls} dx-reveal p-4 sm:p-6`} style={{ ['--d' as any]: '640ms' }}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">{metric === 'spent' ? 'Spend' : 'Orders'} over time</h2>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-zinc-200 p-0.5 dark:border-white/10">
              {(['spent', 'orders'] as Metric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${metric === m ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
                >
                  {m === 'spent' ? 'Spend' : 'Orders'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowTable((s) => !s)}
              aria-pressed={showTable}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                showTable ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>

        {!data ? (
          <span className="block h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
        ) : showTable ? (
          activeRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">No orders in the last {range} days.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto rounded-2xl border border-zinc-200 dark:border-white/[0.07]">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-zinc-50 text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:bg-[#151517] dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">Day</th>
                    <th className="px-4 py-2.5 text-right font-bold">Orders</th>
                    <th className="px-4 py-2.5 text-right font-bold">Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                  {activeRows.map((r) => (
                    <tr key={r.day}>
                      <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-200">{dayLabel(r.day, true)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-zinc-900 dark:text-white">{r.orders}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-zinc-900 dark:text-white">{formatNaira(r.spent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <>
            <DailyBars series={data.series} metric={metric} />
            {empty && (
              <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-zinc-600 dark:text-zinc-300">No orders in the last {range} days yet — your activity will show up here.</p>
                <Link to="/dashboard/boost" className="dx-btn-glow inline-flex shrink-0 items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold active:scale-95">
                  <Rocket className="h-4 w-4" /> Start a boost
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default Analytics;
