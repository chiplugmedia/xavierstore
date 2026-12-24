import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { useSupportWhatsApp, whatsappFor } from '../../utils/whatsapp';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, PackageX, ArrowRight, Layers, RefreshCw, Rocket, ShoppingBag, Smartphone, Receipt, QrCode, Gift, PlaneTakeoff, CheckCircle2 } from 'lucide-react';
import { shopService } from '../../services/api';
import { PlatformIcon, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';
import { AccountCard, stockCount, toListing, type Listing } from '../../components/accounts/AccountCard';
import { NumbersBrowser } from './NumbersBrowser';
import { BillsBrowser } from './BillsBrowser';

export type ServiceKind = 'boost' | 'accounts' | 'numbers' | 'bills' | 'esim' | 'gifts' | 'flights';

/** Every service, in menu order. `soon` = listed but not on sale yet (shows a "Coming soon" page). */
export const SERVICE_PAGES: { kind: ServiceKind; label: string; desc: string; icon: React.ElementType; to: string; soon?: boolean }[] = [
  { kind: 'boost', label: 'Boosting', desc: 'Followers, likes & views', icon: Rocket, to: '/services/boost' },
  { kind: 'accounts', label: 'Buy Social Media Account', desc: 'Ready-made social accounts', icon: ShoppingBag, to: '/services/accounts' },
  { kind: 'numbers', label: 'Buy Numbers', desc: 'Virtual numbers for OTP', icon: Smartphone, to: '/services/numbers' },
  { kind: 'bills', label: 'Pay Bills', desc: 'Airtime, data, power, TV & betting', icon: Receipt, to: '/services/bills' },
  { kind: 'esim', label: 'eSIM', desc: 'Digital SIM data plans', icon: QrCode, to: '/services/esim' },
  { kind: 'gifts', label: 'Sending of Gifts', desc: 'Send gifts to friends & family', icon: Gift, to: '/services/gifts' },
  { kind: 'flights', label: 'Flight Tickets', desc: 'Local & international flights', icon: PlaneTakeoff, to: '/services/flights' },
];


const COPY: Record<ServiceKind, { title: string; sub: string; order: string; search: string }> = {
  boost: { title: 'Boosting', sub: 'Followers, likes, views and more — live prices in Naira, per 1,000.', order: '/dashboard/boost', search: 'Search services, IDs or categories…' },
  accounts: { title: 'Buy Social Media Account', sub: 'Ready-made social media accounts, delivered instantly after payment.', order: '/dashboard/buy-account', search: 'Search accounts, IDs or categories…' },
  numbers: { title: 'Buy Numbers', sub: 'Virtual numbers to receive SMS codes — lowest price per service.', order: '/dashboard/buy-number', search: 'Search apps and services…' },
  bills: { title: 'Pay Bills', sub: 'Airtime, data, electricity, cable TV, WAEC PINs and betting top-ups — live prices in Naira.', order: '/dashboard/pay-bills', search: 'Search…' },
  esim: { title: 'eSIM', sub: 'Get mobile data on a digital SIM: no physical card, set up in minutes with a QR code.', order: '/dashboard/esim', search: '' },
  gifts: { title: 'Sending of Gifts', sub: 'Send gifts to friends and family, paid straight from your naira wallet.', order: '/dashboard/gifts', search: '' },
  flights: { title: 'Flight Tickets', sub: 'Book local and international flights and pay straight from your naira wallet.', order: '/dashboard/flights', search: '' },
};

/* ---------- eSIM: what it is + order from the dashboard (plans need a login) ---------- */
const EsimInfo: React.FC = () => {
  const wa = !!whatsappFor(useSupportWhatsApp(), '/dashboard/esim');
  return (
  <div className="grid gap-6 rounded-3xl border border-black/10 p-6 sm:p-10 dark:border-white/10 md:grid-cols-[1.2fr_1fr] md:items-center">
    <div>
      <h2 className="text-xl font-extrabold sm:text-2xl">Stay connected without a SIM card</h2>
      <ul className="mt-5 space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA]">
        {[
          'Choose an eSIM and pay from your wallet',
          'Fill in the details it needs, like your email and IMEI',
          'Our team approves it and sends your eSIM to your email',
          'Track your order in your dashboard, with a refund if we can’t deliver',
        ].map((t) => (
          <li key={t} className="flex gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {t}
          </li>
        ))}
      </ul>
      <ServiceLink
        to="/dashboard/esim"
        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition-transform active:scale-95"
      >
        See eSIMs <ArrowRight className="h-4 w-4" />
      </ServiceLink>
      {wa ? <p className="mt-2 text-xs text-[#71717A]">Opens a WhatsApp chat with our team.</p> : <p className="mt-2 text-xs text-[#71717A]">You’ll be asked to log in or create a free account.</p>}
    </div>
    <div className="flex justify-center">
      <span className="flex h-40 w-40 items-center justify-center rounded-[2rem] bg-brand/10 text-brand sm:h-48 sm:w-48">
        <QrCode className="h-20 w-20 sm:h-24 sm:w-24" />
      </span>
    </div>
  </div>
  );
};

/* ---------- Gifts / flights: what you get + order from the dashboard (needs a login) ---------- */
const INFO: Record<'gifts' | 'flights', { title: string; points: string[]; cta: string; to: string; icon: React.ElementType }> = {
  gifts: {
    title: 'Make someone’s day, wherever they are',
    points: [
      'Pick a gift: flowers, cakes, hampers and more',
      'Add the recipient’s address and a message for the card',
      'Pay from your wallet: no card needed',
      'Track your gift until it’s delivered, with a full refund if we can’t deliver',
    ],
    cta: 'Send a gift',
    to: '/dashboard/gifts',
    icon: Gift,
  },
  flights: {
    title: 'Book your next trip from your wallet',
    points: [
      'Local and international flights with clear prices',
      'Fill in the passenger details and pay from your wallet: no card needed',
      'Once approved, your ticket is emailed to you as a PDF',
      'Track the booking in your dashboard, with a full refund if we can’t book it',
    ],
    cta: 'See flights',
    to: '/dashboard/flights',
    icon: PlaneTakeoff,
  },
};

const ServiceInfo: React.FC<{ kind: 'gifts' | 'flights' }> = ({ kind }) => {
  const c = INFO[kind];
  const wa = !!whatsappFor(useSupportWhatsApp(), c.to);
  const Icon = c.icon;
  return (
    <div className="grid gap-6 rounded-3xl border border-black/10 p-6 sm:p-10 dark:border-white/10 md:grid-cols-[1.2fr_1fr] md:items-center">
      <div>
        <h2 className="text-xl font-extrabold sm:text-2xl">{c.title}</h2>
        <ul className="mt-5 space-y-3 text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {c.points.map((t) => (
            <li key={t} className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {t}
            </li>
          ))}
        </ul>
        <ServiceLink
          to={c.to}
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition-transform active:scale-95"
        >
          {c.cta} <ArrowRight className="h-4 w-4" />
        </ServiceLink>
        {wa ? <p className="mt-2 text-xs text-[#71717A]">Opens a WhatsApp chat with our team.</p> : <p className="mt-2 text-xs text-[#71717A]">You’ll be asked to log in or create a free account.</p>}
      </div>
      <div className="flex justify-center">
        <span className="flex h-40 w-40 items-center justify-center rounded-[2rem] bg-brand/10 text-brand sm:h-48 sm:w-48">
          <Icon className="h-20 w-20 sm:h-24 sm:w-24" />
        </span>
      </div>
    </div>
  );
};

interface Row {
  id: string;
  group: string | null;
  name: string;
  platform: string;
  cells: React.ReactNode[]; // the columns between "name" and "order"
}

const PAGE = 120; // rows rendered at a time (catalogues have thousands)

const naira = (v: number) => `₦${v.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const platformName = (id: string) => (isBrand(id) ? SOCIAL_BRANDS[id].name : 'Other');

const pill = 'w-fit rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-bold';
const pricePill = 'w-fit rounded-full border border-black/10 dark:border-white/15 px-2.5 py-1 text-xs font-extrabold tabular-nums';
const mLabel = 'font-medium text-[#71717A] md:hidden';

/* Column layout per product: [headers between Service and Order], grid template */
const LAYOUT: Record<'boost' | 'accounts' | 'numbers', { idLabel: string; nameLabel: string; heads: string[]; grid: string }> = {
  boost: { idLabel: 'ID', nameLabel: 'Service', heads: ['Min order', 'Max order', 'Rate per 1000'], grid: 'md:grid-cols-[90px_minmax(0,1fr)_100px_110px_140px_110px]' },
  accounts: { idLabel: 'ID', nameLabel: 'Account', heads: ['Stock', 'Price'], grid: 'md:grid-cols-[90px_minmax(0,1fr)_120px_140px_110px]' },
  numbers: { idLabel: 'Code', nameLabel: 'Service', heads: ['Countries', 'From'], grid: 'md:grid-cols-[90px_minmax(0,1fr)_120px_140px_110px]' },
};

const toRows = (kind: ServiceKind, items: any[]): Row[] => {
  if (kind === 'boost')
    return items.map((s) => ({
      id: s.id,
      group: s.category,
      name: s.name,
      platform: s.platform,
      cells: [
        <span className={pill}><span className={mLabel}>Min </span>{Number(s.min).toLocaleString()}</span>,
        <span className={pill}><span className={mLabel}>Max </span>{Number(s.max).toLocaleString()}</span>,
        <span className={pricePill}>{naira(s.rate)}<span className={mLabel}> /1k</span></span>,
      ],
    }));
  if (kind === 'accounts')
    // accounts render as cards (AccountCard); rows only drive the filters/search
    return items.map((s) => ({ id: s.sku, group: s.category, name: s.name, platform: s.platform, cells: [] }));
  return items.map((s) => ({
    id: s.id,
    group: null,
    name: s.name,
    platform: s.platform,
    cells: [
      <span className={pill}>{Number(s.countries).toLocaleString()} {s.countries === 1 ? 'country' : 'countries'}</span>,
      <span className={pricePill}><span className={mLabel}>From </span>{naira(s.price)}</span>,
    ],
  }));
};

export const Services: React.FC = () => {
  const params = useParams<{ kind?: string }>();
  // ?q=… comes from the home page search bar
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const kind: ServiceKind = (SERVICE_PAGES.some((p) => p.kind === params.kind) ? params.kind : 'boost') as ServiceKind;
  const copy = COPY[kind];
  const page = SERVICE_PAGES.find((p) => p.kind === kind)!;

  const [rows, setRows] = useState<Row[] | null>(null);
  const [listings, setListings] = useState<Map<string, Listing>>(new Map());
  const [failed, setFailed] = useState(false);
  const [platform, setPlatform] = useState<string>('all');
  const [query, setQuery] = useState(urlQuery);
  const [shown, setShown] = useState(PAGE);

  const load = useCallback(() => {
    setRows(null);
    setFailed(false);
    // only boost and accounts have a public catalogue: numbers and bills have their own browsers, the rest are info pages
    if (kind !== 'boost' && kind !== 'accounts') return;
    shopService
      .publicServices(kind)
      .then((res) => {
        const items = res.data?.items || [];
        if (kind === 'accounts') setListings(new Map(items.map((p: any) => { const l = toListing(p); return [l.id, l] as [string, Listing]; })));
        setRows(toRows(kind, items));
      })
      .catch(() => {
        setFailed(true);
        setRows([]);
      });
  }, [kind]);

  useEffect(() => {
    load();
    setPlatform('all');
    setQuery(urlQuery);
    window.scrollTo({ top: 0 });
  }, [load, urlQuery]);
  useEffect(() => setShown(PAGE), [platform, query, kind]);

  const platforms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows || []) counts.set(r.platform, (counts.get(r.platform) || 0) + 1);
    return [...counts.entries()].sort((a, b) => (a[0] === 'other' ? 1 : b[0] === 'other' ? -1 : b[1] - a[1]));
  }, [rows]);

  const filtered = useMemo(() => {
    // every word must appear somewhere (name, category, platform or ID), so "instagram followers" finds "Followers – Instagram [Real]"
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = (rows || []).filter((r) => {
      if (platform !== 'all' && r.platform !== platform) return false;
      if (!words.length) return true;
      const hay = `${r.name} ${r.group || ''} ${r.platform} ${r.id}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (kind !== 'accounts') return list;
    const inStock = (r: Row) => Number(stockCount(listings.get(r.id)!) > 0);
    return [...list].sort((a, b) => inStock(b) - inStock(a));
  }, [rows, platform, query, kind, listings]);

  const maxStock = useMemo(() => Math.max(1, ...[...listings.values()].map(stockCount)), [listings]);

  const groups = useMemo(() => {
    const out: { group: string | null; items: Row[] }[] = [];
    for (const r of filtered.slice(0, shown)) {
      const last = out[out.length - 1];
      if (last && last.group === r.group) last.items.push(r);
      else out.push({ group: r.group, items: [r] });
    }
    return out;
  }, [filtered, shown]);

  const empty = rows !== null && rows.length === 0;
  const layout = kind === 'boost' || kind === 'accounts' || kind === 'numbers' ? LAYOUT[kind] : null;
  const PageIcon = page.icon;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
      {/* Service switcher */}
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {SERVICE_PAGES.map((p) => {
          const Icon = p.icon;
          const active = p.kind === kind;
          return (
            <Link
              key={p.kind}
              to={p.to}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                  : 'border-black/10 text-[#52525B] dark:border-white/15 dark:text-[#A1A1AA]'
              }`}
            >
              <Icon className="h-4 w-4" /> {p.label}
              {p.soon && (
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${active ? 'bg-white/20' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'}`}>Soon</span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Heading */}
      <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 dark:border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#52525B] dark:text-[#A1A1AA]">
            <PageIcon className="h-3.5 w-3.5" /> Services
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{copy.title}</h1>
          <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">{copy.sub}</p>
        </div>
        {!empty && rows !== null && (
          <p className="text-xs text-[#71717A] sm:max-w-xs sm:text-right">{rows.length.toLocaleString()} available right now.</p>
        )}
      </div>

      {kind === 'esim' ? (
        <EsimInfo />
      ) : kind === 'gifts' || kind === 'flights' ? (
        <ServiceInfo kind={kind} />
      ) : kind === 'numbers' ? (
        <NumbersBrowser />
      ) : kind === 'bills' ? (
        <BillsBrowser />
      ) : empty || !layout ? (
        /* ---------- Not connected / nothing to sell ---------- */
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-black/15 dark:border-white/15 px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/10">
            <PackageX className="h-7 w-7 text-[#52525B] dark:text-[#A1A1AA]" />
          </span>
          <h2 className="mt-4 text-lg font-bold">No service available</h2>
          <p className="mt-1 max-w-sm text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {failed ? 'We couldn’t load the services right now.' : 'Services will appear here as soon as they are available.'} Please check back soon.
          </p>
          {(
            <button
              type="button"
              onClick={load}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/20 px-4 py-2 text-sm font-semibold transition-transform active:scale-95"
            >
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Platform chips */}
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {rows === null
              ? Array.from({ length: 7 }).map((_, i) => <span key={i} className="h-10 w-28 shrink-0 animate-pulse rounded-full bg-black/5 dark:bg-white/10" />)
              : [['all', rows.length] as [string, number], ...platforms].map(([id, count]) => {
                  const active = platform === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPlatform(id)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                          : 'border-black/10 bg-white text-[#09090B] dark:border-white/15 dark:bg-white/[0.04] dark:text-white'
                      }`}
                    >
                      {id === 'all' ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
                          <Layers className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <PlatformIcon id={id} size="sm" className="!h-7 !w-7 !rounded-full" />
                      )}
                      {id === 'all' ? 'All' : platformName(id)}
                      <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-black/5 dark:bg-white/10'}`}>
                        {count.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
          </div>

          {/* Search */}
          <label className="relative mb-5 block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.search}
              className="w-full rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-white/[0.04] py-3 pl-11 pr-4 text-sm outline-none focus:border-brand dark:focus:border-white/50"
            />
          </label>

          {kind === 'accounts' ? (
            rows === null ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-64 animate-pulse rounded-3xl bg-black/5 dark:bg-white/10" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="rounded-3xl border border-black/10 dark:border-white/10 px-5 py-14 text-center text-sm text-[#71717A]">Nothing matches your search.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.slice(0, shown).map((r, i) => {
                  const l = listings.get(r.id);
                  return l ? <AccountCard key={r.id} listing={l} index={i} maxStock={maxStock} buyTo={copy.order} /> : null;
                })}
              </div>
            )
          ) : (
          <div className="overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111113]">
            <div className={`hidden gap-3 border-b border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-[#71717A] md:grid ${layout.grid}`}>
              <span>{layout.idLabel}</span>
              <span>{layout.nameLabel}</span>
              {layout.heads.map((h) => (
                <span key={h}>{h}</span>
              ))}
              <span className="text-right">Order</span>
            </div>

            {rows === null ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span key={i} className="block h-14 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="px-5 py-14 text-center text-sm text-[#71717A]">Nothing matches your search.</p>
            ) : (
              groups.map((g, gi) => (
                <div key={`${g.group}-${gi}`}>
                  {g.group !== null && (
                    <div className="flex items-center justify-center gap-2 border-b border-black/5 dark:border-white/5 bg-gradient-to-r from-black/[0.03] via-black/[0.05] to-black/[0.03] dark:from-white/[0.03] dark:via-white/[0.06] dark:to-white/[0.03] px-5 py-3 text-center text-sm font-bold">
                      <PlatformIcon id={g.items[0].platform} size="sm" className="!h-6 !w-6 !rounded-md" />
                      <span className="truncate">{g.group || 'Other'}</span>
                    </div>
                  )}
                  {g.items.map((r) => (
                    <div
                      key={r.id}
                      className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b border-black/5 dark:border-white/5 px-4 py-3.5 md:px-5 ${layout.grid}`}
                    >
                      <span className="w-fit max-w-[90px] truncate rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold">{r.id}</span>
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-snug">
                        {g.group === null && <PlatformIcon id={r.platform} size="sm" className="!h-7 !w-7" />}
                        <span className="min-w-0 break-words">{r.name}</span>
                      </span>

                      {/* phones: a row of pills; desktop: each pill is its own column */}
                      <div className="col-span-2 flex flex-wrap items-center gap-1.5 md:contents">
                        {r.cells.map((c, i) => (
                          <React.Fragment key={i}>{c}</React.Fragment>
                        ))}
                        <Link
                          to={copy.order}
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white transition-transform active:scale-95 dark:bg-brand dark:text-white md:ml-0 md:justify-self-end"
                        >
                          {kind === 'boost' ? 'Order' : 'Buy'} <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
          )}

          {rows !== null && filtered.length > 0 && (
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
      )}
    </div>
  );
};

export default Services;
