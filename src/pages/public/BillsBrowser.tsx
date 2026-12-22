import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, PackageX, PhoneCall, RefreshCw, Search, Trophy, Tv, Wifi, Zap, GraduationCap } from 'lucide-react';
import { shopService } from '../../services/api';

/* /services/bills — live WhogoPay bill catalog (sell prices + provider logos), no login needed */

type Cat = 'airtime' | 'data' | 'electricity' | 'cable' | 'exam' | 'betting';

interface Item {
  id: string;
  category: Cat;
  provider: string;
  logo: string | null;
  name: string;
  detail?: string;
  price: number | null;
  /** amount services: user pays amount × discount% + fee */
  discount?: number;
  fee?: number;
  min?: number;
  max?: number;
}

const CATS: { id: Cat; label: string; icon: React.ElementType }[] = [
  { id: 'airtime', label: 'Airtime', icon: PhoneCall },
  { id: 'data', label: 'Data', icon: Wifi },
  { id: 'electricity', label: 'Electricity', icon: Zap },
  { id: 'cable', label: 'Cable TV', icon: Tv },
  { id: 'exam', label: 'WAEC', icon: GraduationCap },
  { id: 'betting', label: 'Betting', icon: Trophy },
];

const TILE: Record<string, [string, string, string]> = {
  MTN: ['#ffcc00', '#000', 'MTN'],
  Airtel: ['#e40000', '#fff', 'airtel'],
  Glo: ['#50b848', '#fff', 'glo'],
  '9mobile': ['#00a651', '#fff', '9m'],
  DStv: ['#0081c6', '#fff', 'DStv'],
  GOtv: ['#5bb246', '#fff', 'GOtv'],
  StarTimes: ['#f7941d', '#fff', 'Star'],
  WAEC: ['#1d4f91', '#fff', 'WAEC'],
};

const naira = (v: number) => `₦${v.toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const PAGE = 120;

const Logo: React.FC<{ item: Item; size?: 'sm' | 'md' }> = ({ item, size = 'md' }) => {
  const [broken, setBroken] = useState(false);
  const s = size === 'sm' ? 'h-7 w-7 rounded-full text-[8px]' : 'h-9 w-9 rounded-xl text-[9px]';
  if (item.logo && !broken) {
    return (
      <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-black/10 ${s}`}>
        <img src={item.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-contain p-0.5" />
      </span>
    );
  }
  const t = TILE[item.provider] || ['#18181b', '#fff', item.provider.slice(0, 4)];
  return (
    <span className={`flex shrink-0 items-center justify-center font-black uppercase tracking-tight ${s}`} style={{ background: t[0], color: t[1] }}>
      {t[2]}
    </span>
  );
};

export const BillsBrowser: React.FC = () => {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState<Cat>('airtime');
  const [provider, setProvider] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const load = useCallback(() => {
    setItems(null);
    setFailed(false);
    shopService
      .publicServices('bills')
      .then((res) => setItems(res.data?.items || []))
      .catch(() => {
        setFailed(true);
        setItems([]);
      });
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    setProvider('all');
    setQuery('');
  }, [cat]);
  useEffect(() => setShown(PAGE), [cat, provider, query]);

  const counts = useMemo(() => {
    const m = new Map<Cat, number>();
    for (const i of items || []) m.set(i.category, (m.get(i.category) || 0) + 1);
    return m;
  }, [items]);

  const inCat = useMemo(() => (items || []).filter((i) => i.category === cat), [items, cat]);
  const providers = useMemo(() => {
    const m = new Map<string, { item: Item; n: number }>();
    for (const i of inCat) {
      const e = m.get(i.provider);
      if (e) e.n++;
      else m.set(i.provider, { item: i, n: 1 });
    }
    return [...m.entries()];
  }, [inCat]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = inCat.filter(
      (i) => (provider === 'all' || i.provider === provider) && (!q || `${i.name} ${i.detail || ''} ${i.provider}`.toLowerCase().includes(q))
    );
    return cat === 'data' ? [...list].sort((a, b) => (a.provider === b.provider ? (a.price || 0) - (b.price || 0) : a.provider.localeCompare(b.provider))) : list;
  }, [inCat, provider, query, cat]);

  if (items !== null && items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-black/15 dark:border-white/15 px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/10">
          <PackageX className="h-7 w-7 text-[#52525B] dark:text-[#A1A1AA]" />
        </span>
        <h2 className="mt-4 text-lg font-bold">No service available</h2>
        <p className="mt-1 max-w-sm text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {failed ? 'We couldn’t load bill payments right now.' : 'Bill payments will appear here as soon as they are available.'} Please check back soon.
        </p>
        <button
          type="button"
          onClick={load}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/20 px-4 py-2 text-sm font-semibold transition-transform active:scale-95"
        >
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      </div>
    );
  }

  const priceCell = (i: Item) =>
    i.price !== null ? (
      <span className="w-fit rounded-full border border-black/10 dark:border-white/15 px-2.5 py-1 text-xs font-extrabold tabular-nums">{naira(i.price)}</span>
    ) : i.min ? (
      <span className="w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold tabular-nums">
        {naira(i.min)} – {naira(i.max || i.min)}
      </span>
    ) : (
      <span className="w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold">By bouquet</span>
    );

  const feeText = (i: Item) => {
    const d = Number(i.discount ?? 100);
    const f = Number(i.fee || 0);
    const parts: string[] = [];
    if (d < 100) parts.push(`${+(100 - d).toFixed(2)}% off`);
    else if (d > 100) parts.push(`${+(d - 100).toFixed(2)}% fee`);
    if (f > 0) parts.push(`+${naira(f)}`);
    return parts.join(' ') || 'No fee';
  };
  const feeCell = (i: Item) =>
    i.discount !== undefined && i.price === null ? (
      <span className="w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold">{feeText(i)}</span>
    ) : (
      <span className="w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold">Fee included</span>
    );

  return (
    <>
      {/* category chips */}
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {CATS.map((c) => {
          const Icon = c.icon;
          const active = c.id === cat;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition-colors ${
                active
                  ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                  : 'border-black/10 bg-white text-[#09090B] dark:border-white/15 dark:bg-white/[0.04] dark:text-white'
              }`}
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-black/5 dark:bg-white/10'}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
              {c.label}
              <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-black/5 dark:bg-white/10'}`}>
                {items === null ? '…' : (counts.get(c.id) || 0).toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {/* provider chips (with WhogoPay logos) */}
      {providers.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[['all', null, inCat.length] as [string, Item | null, number], ...providers.map(([p, v]) => [p, v.item, v.n] as [string, Item | null, number])].map(([id, item, n]) => {
            const active = provider === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setProvider(id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                    : 'border-black/10 bg-white text-[#09090B] dark:border-white/15 dark:bg-white/[0.04] dark:text-white'
                }`}
              >
                {item ? (
                  <Logo item={item} size="sm" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
                    <Layers className="h-3.5 w-3.5" />
                  </span>
                )}
                {id === 'all' ? 'All' : id}
                <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-black/5 dark:bg-white/10'}`}>{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* search */}
      <label className="relative mb-5 block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={cat === 'data' ? 'Search plans, e.g. 1GB or SME…' : 'Search providers…'}
          className="w-full rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-white/[0.04] py-3 pl-11 pr-4 text-sm outline-none focus:border-brand dark:focus:border-white/50"
        />
      </label>

      <div className="overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111113]">
        <div className="hidden gap-3 border-b border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-[#71717A] md:grid md:grid-cols-[minmax(0,1fr)_180px_150px_110px]">
          <span>Service</span>
          <span>Price</span>
          <span>Fee</span>
          <span className="text-right">Order</span>
        </div>

        {items === null ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="block h-14 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-[#71717A]">Nothing matches your search.</p>
        ) : (
          filtered.slice(0, shown).map((i) => (
            <div
              key={`${i.category}-${i.id}`}
              className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 border-b border-black/5 dark:border-white/5 px-4 py-3.5 md:grid-cols-[minmax(0,1fr)_180px_150px_110px] md:gap-3 md:px-5"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Logo item={i} />
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold leading-snug">{i.name}</span>
                  {i.detail && <span className="block truncate text-[11px] text-[#71717A]">{i.detail}</span>}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5 md:contents">
                {priceCell(i)}
                {feeCell(i)}
                <Link
                  to="/dashboard/pay-bills"
                  className="ml-auto inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white transition-transform active:scale-95 dark:bg-brand dark:text-white md:ml-0 md:justify-self-end"
                >
                  {i.category === 'betting' ? 'Fund' : 'Buy'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {items !== null && filtered.length > 0 && (
        <div className="mt-5 flex flex-col items-center gap-3 text-xs text-[#71717A]">
          <span>
            Showing {Math.min(shown, filtered.length).toLocaleString()} of {filtered.length.toLocaleString()}
          </span>
          {shown < filtered.length && (
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="rounded-xl border border-black/15 dark:border-white/20 px-5 py-2.5 text-sm font-semibold text-[#09090B] dark:text-white transition-transform active:scale-95"
            >
              Show more
            </button>
          )}
        </div>
      )}
    </>
  );
};

export default BillsBrowser;
