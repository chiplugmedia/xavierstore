import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService, shopService } from '../../services/api';
import { useCountUp } from '../../hooks/useCountUp';
import { PlatformIcon, SOCIAL_BRANDS, type BrandId } from '../../data/socialBrands';
import {
  AccountCard,
  ProductIcon,
  accountCardBase,
  formatNaira,
  maxQty,
  platformBg,
  platformColor,
  platformName,
  stockCount,
  toListing,
  type Listing,
} from '../../components/accounts/AccountCard';
import {
  ShoppingBag,
  RefreshCw,
  Search,
  X,
  Mail,
  ShieldCheck,
  CalendarDays,
  Globe,
  Users,
  Zap,
  Wallet,
  Plus,
  Minus,
  Loader2,
  Info,
  PackageCheck,
  KeyRound,
  LifeBuoy,
  AlertTriangle,
  ArrowUpDown,
  LayoutGrid,
  SearchX,
  Check,
  CheckCircle2,
  AlertCircle,
  Copy,
  Package,
  Tag,
} from 'lucide-react';
import { InsufficientFundsModal, isInsufficientError } from '../../components/dashboard/ServiceKit';

const PAGE = 24;

type SortKey = 'popular' | 'price-asc' | 'price-desc' | 'stock';
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'popular', label: 'Popular' },
  { key: 'price-asc', label: 'Price: Low → High' },
  { key: 'price-desc', label: 'Price: High → Low' },
  { key: 'stock', label: 'Most in stock' },
];

const card = accountCardBase;

/* ------------------------------------------------------------------ */

export const BuyAccount: React.FC = () => {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [platform, setPlatform] = useState<BrandId | 'other' | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [spinKey, setSpinKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [selected, setSelected] = useState<Listing | null>(null);
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [nsfOpen, setNsfOpen] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitTone, setSubmitTone] = useState<'ok' | 'err'>('ok');
  const [delivered, setDelivered] = useState<string[] | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  const loadListings = useCallback(async () => {
    setLoadErr(null);
    try {
      const res = await shopService.accounts();
      setListings((res.data?.products || []).map(toListing));
    } catch (e: any) {
      setLoadErr(e.message || 'Could not load accounts.');
      setListings((l) => l ?? []);
    }
  }, []);

  const loadBalance = async () => {
    try {
      const res = await dashboardService.getStats();
      const data = res.data?.data || res.data;
      setBalance(Number(data?.availableBalance || 0));
    } catch {
      setBalance((b) => b ?? 0);
    }
  };

  useEffect(() => {
    loadBalance();
    loadListings();
  }, [loadListings]);

  // Esc closes the purchase sheet
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !submitting && setSelected(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, submitting]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setSpinKey((k) => k + 1);
    await Promise.all([loadBalance(), loadListings()]);
    setRefreshing(false);
  };

  const all = listings || [];
  const platformsInStock = useMemo(() => {
    const counts = new Map<BrandId | 'other', number>();
    for (const l of all) counts.set(l.platform, (counts.get(l.platform) || 0) + 1);
    return Array.from(counts.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => (a.id === 'other' ? 1 : b.id === 'other' ? -1 : b.count - a.count));
  }, [all]);

  const totalInStock = all.filter((l) => stockCount(l) > 0).length;
  const animStock = useCountUp(totalInStock, 1300);
  const maxStock = Math.max(1, ...all.map(stockCount));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter(
      (l) =>
        (platform === 'all' || l.platform === platform) &&
        (!inStockOnly || stockCount(l) > 0) &&
        (!q ||
          l.fullName.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          platformName(l.platform).toLowerCase().includes(q))
    );
    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'stock') sorted.sort((a, b) => stockCount(b) - stockCount(a));
    // sold-out items always sink to the bottom
    return sorted.sort((a, b) => Number(stockCount(b) > 0) - Number(stockCount(a) > 0));
  }, [all, platform, query, sort, inStockOnly]);

  useEffect(() => setLimit(PAGE), [platform, query, sort, inStockOnly]);

  const openBuy = (l: Listing, q?: number) => {
    setSelected(l);
    setQty(q && q >= l.min ? Math.min(q, maxQty(l)) : l.min);
    setSubmitMsg(null);
    setDelivered(null);
  };

  const total = selected ? selected.price * qty : 0;
  const insufficient = balance !== null && total > balance;

  const submitPurchase = async () => {
    if (!selected) return;
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await shopService.buyAccount(selected.id, qty);
      const order = res.data?.order;
      setSubmitTone('ok');
      if (order?.status === 'completed' && order.credentials?.length) {
        setDelivered(order.credentials);
        setSubmitMsg(`Delivered! ${order.ref} · copy your login details below.`);
      } else {
        setSubmitMsg(`Order ${order?.ref || ''} placed. Your login details will appear in My Orders within a few minutes.`);
      }
      loadListings();
    } catch (e: any) {
      if (isInsufficientError(e?.message)) {
        setNsfOpen(true);
        return;
      }
      setSubmitTone('err');
      setSubmitMsg(e.message || 'Could not complete the purchase. You have not been charged.');
    } finally {
      setSubmitting(false);
      loadBalance();
    }
  };

  const marquee = platformsInStock.map((p) => p.id).filter((id): id is BrandId => id !== 'other');

  const copyCred = (i: number, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(i);
    setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      {/* ============ HEADER ============ */}
      <header className="dx-reveal flex items-start justify-between gap-3" style={{ ['--d' as any]: '0ms' }}>
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="relative shrink-0">
            <span className="dx-pulse-ring absolute inset-0 rounded-2xl" />
            <span className="dx-accent dx-float relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl shadow-xl shadow-black/20">
              <ShoppingBag className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[clamp(1.35rem,5vw,2rem)] font-extrabold tracking-tight">
              <span className="dx-gradient-text">Buy Account</span>
            </h1>
            <p className="truncate text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">Ready-made social accounts, delivered instantly.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 sm:px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-white transition-all active:scale-95 disabled:opacity-60"
        >
          <RefreshCw key={spinKey} className={`h-4 w-4 ${spinKey ? 'dx-spin-once' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </header>

      {/* ============ HERO STRIP ============ */}
      <section className="dx-silver dx-glow-border dx-reveal relative overflow-hidden rounded-3xl" style={{ ['--d' as any]: '60ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <span className="dx-orb -right-10 -top-16 h-48 w-48 bg-white/60 dark:bg-white/10" />
        <div className="relative grid grid-cols-3 gap-2 p-4 sm:gap-4 sm:p-6">
          {[
            { icon: PackageCheck, label: 'In stock', value: listings === null ? '…' : Math.round(animStock).toLocaleString() },
            { icon: LayoutGrid, label: 'Categories', value: listings === null ? '…' : String(new Set(all.map((l) => l.category)).size) },
            { icon: Zap, label: 'Delivery', value: 'Fast' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] opacity-70">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{s.label}</span>
                </p>
                <p className="mt-1 truncate text-[clamp(1.1rem,4.5vw,1.9rem)] font-extrabold tabular-nums">{s.value}</p>
              </div>
            );
          })}
        </div>
        {/* brand marquee */}
        <div className="dx-marquee-wrap relative overflow-hidden border-t border-zinc-900/10 dark:border-white/10 py-3 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="dx-marquee gap-3 pr-3">
            {[...marquee, ...marquee].map((id, i) => (
              <span
                key={`${id}-${i}`}
                className="inline-flex items-center gap-2 rounded-full bg-white/70 dark:bg-black/30 py-1 pl-1 pr-3 text-xs font-semibold"
                aria-hidden={i >= marquee.length}
              >
                <PlatformIcon id={id} size="sm" className="!h-6 !w-6 !rounded-full [&_svg]:!h-3.5 [&_svg]:!w-3.5" />
                {SOCIAL_BRANDS[id].name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,330px)]">
        {/* ============ MARKETPLACE ============ */}
        <div className="min-w-0 space-y-5">
          {/* Platform filter */}
          <div className="dx-reveal flex flex-wrap gap-2" style={{ ['--d' as any]: '120ms' }}>
            <button
              type="button"
              onClick={() => setPlatform('all')}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
                platform === 'all'
                  ? 'border-brand dark:border-brand bg-brand dark:bg-brand text-white dark:text-white'
                  : 'border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <span className="dx-accent flex h-7 w-7 items-center justify-center rounded-full">
                <LayoutGrid className="h-3.5 w-3.5" />
              </span>
              All
              <span className="text-[10px] opacity-60">{all.length}</span>
            </button>
            {platformsInStock.map(({ id, count }) => {
              const active = platform === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPlatform(id)}
                  aria-pressed={active}
                  className={`group inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
                    active
                      ? 'dx-brand-chip-active bg-white dark:bg-white/[0.08] text-zinc-900 dark:text-white'
                      : 'border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300'
                  }`}
                  style={{ ['--brand' as any]: platformColor(id) }}
                >
                  <PlatformIcon id={id} size="sm" fallback={LayoutGrid} className="!h-7 !w-7 !rounded-full [&_svg]:!h-3.5 [&_svg]:!w-3.5 transition-transform" />
                  {platformName(id).split(' ')[0]}
                  <span className="text-[10px] opacity-60">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Toolbar */}
          <div className="dx-reveal flex flex-wrap items-center gap-2.5" style={{ ['--d' as any]: '160ms' }}>
            <label className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search accounts, e.g. aged, 2FA, USA…"
                className="w-full rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] py-3 pl-11 pr-10 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 outline-none transition-all focus:border-brand dark:focus:border-brand focus:ring-4 focus:ring-brand/5 dark:focus:ring-brand/5"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
            <div className="flex flex-1 gap-2 sm:flex-none">
              <label className="relative flex-1 sm:flex-none">
                <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="w-full appearance-none rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111113] py-3 pl-10 pr-4 text-sm font-semibold text-zinc-900 dark:text-white outline-none focus:border-brand dark:focus:border-brand"
                >
                  {SORTS.map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setInStockOnly((v) => !v)}
                aria-pressed={inStockOnly}
                className={`inline-flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-3 text-sm font-semibold transition-all active:scale-95 ${
                  inStockOnly
                    ? 'border-brand dark:border-brand bg-brand dark:bg-brand text-white dark:text-white'
                    : 'border-zinc-200 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <span className={`flex h-4 w-4 items-center justify-center rounded border ${inStockOnly ? 'border-current' : 'border-zinc-300 dark:border-white/25'}`}>
                  {inStockOnly && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                In stock
              </button>
            </div>
          </div>

          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Showing <b className="text-zinc-900 dark:text-white">{visible.length}</b> account{visible.length === 1 ? '' : 's'}
            {platform !== 'all' && <> for <b className="text-zinc-900 dark:text-white">{platformName(platform)}</b></>}
          </p>

          {/* Grid */}
          {loadErr && (
            <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" /> {loadErr}
            </p>
          )}
          {listings === null ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className={`${card} h-64 animate-pulse`} />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className={`${card} dx-reveal flex flex-col items-center justify-center gap-3 px-6 py-16 text-center`}>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-white/[0.06] text-zinc-500">
                <SearchX className="h-7 w-7" />
              </span>
              <p className="font-bold text-zinc-900 dark:text-white">No accounts match</p>
              <p className="max-w-xs text-sm text-zinc-500 dark:text-zinc-400">Try another platform or clear your search.</p>
              <button
                type="button"
                onClick={() => { setQuery(''); setPlatform('all'); setInStockOnly(false); }}
                className="mt-1 rounded-full bg-brand dark:bg-brand px-4 py-2 text-xs font-bold text-white dark:text-white"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {visible.slice(0, limit).map((l, i) => (
                <AccountCard key={l.id} listing={l} index={i} maxStock={maxStock} onBuy={openBuy} />
              ))}
            </div>
          )}

          {listings !== null && visible.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="w-full rounded-2xl border border-dashed border-zinc-300 py-3 text-sm font-semibold text-zinc-700 active:scale-[0.99] dark:border-white/15 dark:text-zinc-300"
            >
              Load more ({(visible.length - limit).toLocaleString()} left)
            </button>
          )}
        </div>

        {/* ============ SIDE ============ */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className={`${card} dx-reveal p-5`} style={{ ['--d' as any]: '260ms' }}>
            <h2 className="mb-4 font-bold text-zinc-900 dark:text-white">How delivery works</h2>
            <ol className="relative space-y-4">
              <span className="absolute bottom-3 left-[0.95rem] top-3 w-px bg-gradient-to-b from-brand via-brand-200 to-transparent dark:from-brand dark:via-white/15" />
              {[
                { icon: ShoppingBag, t: 'Pick an account', d: 'Filter by platform and check the features.' },
                { icon: Wallet, t: 'Pay from your wallet', d: 'The price is deducted from your balance.' },
                { icon: KeyRound, t: 'Get your login instantly', d: 'Details appear in your order history.' },
                { icon: ShieldCheck, t: 'Secure it', d: 'Change the password & email right away.' },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.t} className="dx-reveal relative flex gap-3" style={{ ['--d' as any]: `${320 + i * 80}ms` }}>
                    <span className="dx-accent relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">{s.t}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{s.d}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="dx-reveal rounded-3xl border-2 border-dashed border-zinc-900/20 dark:border-white/20 p-5" style={{ ['--d' as any]: '320ms' }}>
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
              <AlertTriangle className="h-4 w-4" /> Before you buy
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <li>Log in from one device first, then change the password.</li>
              <li>Report any login problem within 24 hours of delivery.</li>
              <li>Accounts used for spam or abuse lose their warranty.</li>
            </ul>
            <Link to="/contact" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-white underline underline-offset-2">
              <LifeBuoy className="h-3.5 w-3.5" /> Contact support
            </Link>
          </section>
        </aside>
      </div>

      {/* ============ PURCHASE SHEET ============ */}
      {selected && (() => {
        const brand = { bg: platformBg(selected.platform), color: platformColor(selected.platform) };
        const qMax = maxQty(selected);
        const done = submitTone === 'ok' && !!submitMsg;
        return (
          <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Buy ${selected.title}`}>
            <div className="dx-backdrop absolute inset-0 bg-black/50" onClick={() => !submitting && setSelected(null)} />
            <div className="dx-sheet relative w-full max-w-md overflow-hidden rounded-t-3xl sm:rounded-3xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111113] shadow-2xl">
              <div className="relative h-24 overflow-hidden" style={{ background: brand.bg }}>
                <div className="dx-dots absolute inset-0 text-white/25" />
                <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white dark:from-[#111113]" />
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                disabled={submitting}
                aria-label="Close"
                className="absolute right-4 top-4 rounded-full bg-black/30 p-1.5 text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative -mt-10 max-h-[78vh] overflow-y-auto px-6 pb-8">
                <ProductIcon listing={selected} size="lg" className="!h-16 !w-16 !rounded-3xl ring-4 !ring-white dark:!ring-[#111113] [&_svg]:!h-8 [&_svg]:!w-8" />
                <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: brand.color }}>{selected.category}</p>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white">{selected.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{selected.fullName}</p>
                {selected.description && selected.description !== selected.fullName && (
                  <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{selected.description}</p>
                )}

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-zinc-50 dark:bg-white/[0.03] p-3">
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Quantity</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(selected.min, q - 1))}
                      disabled={qty <= selected.min || done || submitting}
                      aria-label="Decrease quantity"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 active:scale-90 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-extrabold tabular-nums text-zinc-900 dark:text-white">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(qMax, q + 1))}
                      disabled={qty >= qMax || done || submitting}
                      aria-label="Increase quantity"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 active:scale-90 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <dl className="mt-3 space-y-2 px-1 text-sm">
                  <div className="flex justify-between"><dt className="text-zinc-500 dark:text-zinc-400">Unit price</dt><dd className="font-semibold text-zinc-900 dark:text-white">{formatNaira(selected.price)}</dd></div>
                  <div className="flex justify-between"><dt className="text-zinc-500 dark:text-zinc-400">Balance</dt><dd className="font-semibold text-zinc-900 dark:text-white">{balance === null ? '—' : formatNaira(balance)}</dd></div>
                  <div className="flex items-center justify-between border-t border-zinc-100 dark:border-white/[0.06] pt-2">
                    <dt className="font-semibold text-zinc-900 dark:text-white">Total</dt>
                    <dd className="text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(total)}</dd>
                  </div>
                </dl>

                {submitMsg && (
                  <p
                    className={`dx-reveal mt-4 flex items-start gap-2 rounded-2xl border p-3 text-xs ${
                      submitTone === 'err'
                        ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    }`}
                  >
                    {submitTone === 'err' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                    {submitMsg}
                  </p>
                )}

                {delivered && delivered.length > 0 && (
                  <div className="dx-reveal mt-3 space-y-2">
                    {delivered.map((cred, i) => (
                      <div key={i} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.04]">
                        <KeyRound className="h-4 w-4 shrink-0 text-zinc-400" />
                        <span className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-zinc-900 dark:text-white">{cred}</span>
                        <button type="button" onClick={() => copyCred(i, cred)} aria-label="Copy login" className="shrink-0 rounded-lg p-1.5 text-zinc-500 active:scale-90">
                          {copied === i ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {done ? (
                  <Link
                    to="/dashboard/orders"
                    className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95"
                  >
                    <Package className="h-4 w-4" /> View in My Orders
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => (insufficient ? setNsfOpen(true) : submitPurchase())}
                    disabled={submitting}
                    className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
                    {submitting ? 'Processing…' : `Pay ${formatNaira(total)}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      <InsufficientFundsModal open={nsfOpen} onClose={() => setNsfOpen(false)} balance={balance} total={total} />
    </div>
  );
};

export default BuyAccount;
