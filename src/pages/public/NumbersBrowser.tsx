import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Server, Globe2, Flame, LayoutList, ArrowRight, PackageX, RefreshCw, ChevronDown } from 'lucide-react';
import { shopService } from '../../services/api';
import { PlatformIcon } from '../../data/socialBrands';
import { countryFlag } from '../../utils/countryFlag';

/* ------------------------------------------------------------------ */
/* Public Services → Buy Numbers: Server · Country · Popular · All     */
/* ------------------------------------------------------------------ */

interface Country {
  id: number;
  name: string;
  services: number;
}

interface NumberItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  countries: number;
  platform: string;
}

/** Services most people buy numbers for, in display order */
const POPULAR: RegExp[] = [
  /whats\s?app/i,
  /telegram/i,
  /facebook/i,
  /instagram/i,
  /google|gmail|youtube/i,
  /tik\s?tok/i,
  /twitter|^x$|\bx\b/i,
  /snapchat/i,
  /discord/i,
  /amazon/i,
  /microsoft|outlook|hotmail/i,
  /paypal/i,
];

const PAGE = 60;
const BUY_TO = '/dashboard/buy-number';

const naira = (v: number) => `₦${v.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const selectCls =
  'w-full appearance-none rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#111113] py-3 pl-11 pr-10 text-sm font-semibold text-[#09090B] dark:text-white outline-none focus:border-brand dark:focus:border-white/50';

const SectionTitle: React.FC<{ icon: React.ElementType; title: string; extra?: React.ReactNode }> = ({ icon: Icon, title, extra }) => (
  <div className="mb-3 flex items-center gap-2">
    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
      <Icon className="h-4 w-4" />
    </span>
    <h2 className="text-base font-extrabold sm:text-lg">{title}</h2>
    {extra && <span className="ml-auto text-xs font-medium text-[#71717A]">{extra}</span>}
  </div>
);

export const NumbersBrowser: React.FC = () => {
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState<number>(0); // 0 = all countries (lowest price)
  const [items, setItems] = useState<NumberItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const load = useCallback(() => {
    setItems(null);
    setFailed(false);
    shopService
      .publicServices('numbers', country || undefined)
      .then((res) => {
        const d = res.data || {};
        setCountries(d.countries || []);
        setItems(d.items || []);
      })
      .catch(() => {
        setFailed(true);
        setItems([]);
      });
  }, [country]);

  useEffect(load, [load]);
  useEffect(() => setShown(PAGE), [query, country]);

  const popular = useMemo(() => {
    const list = items || [];
    const out: NumberItem[] = [];
    for (const re of POPULAR) {
      const hit = list.filter((s) => re.test(s.name) && !out.includes(s)).sort((a, b) => a.price - b.price)[0];
      if (hit) out.push(hit);
    }
    return out.slice(0, 8);
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items || []).filter((s) => !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
  }, [items, query]);

  const selectedCountry = countries.find((c) => c.id === country);
  const empty = items !== null && items.length === 0 && !country;

  if (empty) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-black/15 dark:border-white/15 px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/10">
          <PackageX className="h-7 w-7 text-[#52525B] dark:text-[#A1A1AA]" />
        </span>
        <h2 className="mt-4 text-lg font-bold">No service available</h2>
        <p className="mt-1 max-w-sm text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {failed ? 'We couldn’t load the services right now.' : 'Services will appear here as soon as they are available.'} Please check back soon.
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

  return (
    <div className="space-y-8">
      {/* ---------- Server + Country ---------- */}
      <div className="grid gap-3 rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111113] p-4 sm:grid-cols-2 sm:p-5">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-[#71717A]">Server</span>
          <span className="relative block">
            <Server className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <select className={selectCls} defaultValue="1">
              <option value="1">Server 1</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-[#71717A]">Country</span>
          <span className="relative block">
            <Globe2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <select className={selectCls} value={country} onChange={(e) => setCountry(Number(e.target.value))}>
              <option value={0}>🌍 All countries (lowest price)</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {countryFlag(c.name)} {c.name} · {c.services} services
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          </span>
        </label>
      </div>

      {/* ---------- Popular ---------- */}
      <section>
        <SectionTitle icon={Flame} title="Popular" extra={selectedCountry ? `${countryFlag(selectedCountry.name)} ${selectedCountry.name}` : 'Lowest price in any country'} />
        {items === null ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="h-28 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
            ))}
          </div>
        ) : popular.length === 0 ? (
          <p className="rounded-2xl border border-black/10 dark:border-white/10 p-6 text-center text-sm text-[#71717A]">No popular services in this country right now.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {popular.map((s) => (
              <Link
                key={s.id}
                to={BUY_TO}
                className="flex flex-col gap-3 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111113] p-4 transition-transform active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <PlatformIcon id={s.platform} size="md" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{s.name}</span>
                    <span className="block text-[11px] text-[#71717A]">{s.stock.toLocaleString()} in stock</span>
                  </span>
                </div>
                <div className="flex items-end justify-between">
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">{country ? 'Price' : 'From'}</span>
                    <span className="text-base font-extrabold tabular-nums">{naira(s.price)}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#71717A]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ---------- All Services ---------- */}
      <section>
        <SectionTitle icon={LayoutList} title="All Services" extra={items ? `${items.length.toLocaleString()} available` : undefined} />
        <label className="relative mb-4 block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps and services…"
            className="w-full rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-white/[0.04] py-3 pl-11 pr-4 text-sm outline-none focus:border-brand dark:focus:border-white/50"
          />
        </label>

        <div className="overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111113]">
          <div className="hidden grid-cols-[minmax(0,1fr)_140px_140px_110px] gap-3 border-b border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-[#71717A] md:grid">
            <span>Service</span>
            <span>Stock</span>
            <span>{country ? 'Price' : 'From'}</span>
            <span className="text-right">Buy</span>
          </div>

          {items === null ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="block h-14 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-5 py-14 text-center text-sm text-[#71717A]">{items.length ? 'Nothing matches your search.' : 'No numbers available in this country right now.'}</p>
          ) : (
            filtered.slice(0, shown).map((s) => (
              <Link
                key={s.id}
                to={BUY_TO}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-black/5 dark:border-white/5 px-4 py-3 md:grid-cols-[minmax(0,1fr)_140px_140px_110px] md:px-5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <PlatformIcon id={s.platform} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{s.name}</span>
                    {!country && (
                      <span className="block text-[11px] text-[#71717A]">
                        {s.countries} {s.countries === 1 ? 'country' : 'countries'}
                      </span>
                    )}
                  </span>
                </span>
                <span className="hidden w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold md:block">
                  {s.stock.toLocaleString()}
                </span>
                <span className="w-fit justify-self-end rounded-full border border-black/10 dark:border-white/15 px-2.5 py-1 text-xs font-extrabold tabular-nums md:justify-self-start">
                  {naira(s.price)}
                </span>
                <span className="col-span-2 flex items-center justify-between md:col-span-1 md:justify-end">
                  <span className="text-[11px] text-[#71717A] md:hidden">{s.stock.toLocaleString()} in stock</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white dark:bg-brand dark:text-white">
                    Buy <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </span>
              </Link>
            ))
          )}
        </div>

        {items !== null && filtered.length > shown && (
          <div className="mt-5 flex flex-col items-center gap-3 text-xs text-[#71717A]">
            <span>
              Showing {shown.toLocaleString()} of {filtered.length.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="rounded-xl border border-black/15 dark:border-white/20 px-5 py-2.5 text-sm font-semibold transition-transform active:scale-95"
            >
              Show more
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default NumbersBrowser;
