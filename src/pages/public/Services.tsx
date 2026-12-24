import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { useSupportWhatsApp, whatsappFor } from '../../utils/whatsapp';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GuestEsimShop } from '../dashboard/ProductStore';
import { FlightBooking } from '../dashboard/FlightBooking';
import { Search, PackageX, ArrowRight, Layers, RefreshCw, Rocket, ShoppingBag, Smartphone, Receipt, QrCode, Gift, PlaneTakeoff, CheckCircle2, BadgeCheck, AudioLines, CreditCard, Wallet, Zap } from 'lucide-react';
import { GiftsShowcase, VerificationShowcase } from './ServiceShowcase';
import { shopService } from '../../services/api';
import { PlatformIcon, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';
import { AccountCard, stockCount, toListing, type Listing } from '../../components/accounts/AccountCard';
import { GuestBuyModal } from '../../components/accounts/GuestBuyModal';
import { NumbersBrowser } from './NumbersBrowser';
import { BillsBrowser } from './BillsBrowser';

export type ServiceKind = 'boost' | 'accounts' | 'numbers' | 'bills' | 'esim' | 'gifts' | 'flights' | 'verification' | 'voice';

/**
 * Every service, in menu order. `soon` = listed but not on sale yet (shows a "Coming soon" page).
 * `guest` = can be bought without an account (email + card); `guestTo` is where that checkout starts.
 */
export const SERVICE_PAGES: { kind: ServiceKind; label: string; desc: string; icon: React.ElementType; to: string; soon?: boolean; guest?: boolean; guestTo?: string }[] = [
  { kind: 'boost', label: 'Boosting', desc: 'Followers, likes & views', icon: Rocket, to: '/services/boost' },
  { kind: 'accounts', label: 'Buy Social Media Account', desc: 'Ready-made social accounts', icon: ShoppingBag, to: '/services/accounts', guest: true, guestTo: '/services/accounts' },
  { kind: 'numbers', label: 'Buy Numbers', desc: 'Virtual numbers for OTP', icon: Smartphone, to: '/services/numbers' },
  { kind: 'bills', label: 'Pay Bills', desc: 'Airtime, data, power, TV & betting', icon: Receipt, to: '/services/bills' },
  { kind: 'esim', label: 'eSIM', desc: 'Digital SIM data plans', icon: QrCode, to: '/services/esim', guest: true, guestTo: '/services/esim' },
  { kind: 'gifts', label: 'Sending of Gifts', desc: 'Send gifts to friends & family', icon: Gift, to: '/services/gifts' },
  { kind: 'flights', label: 'Flight Tickets', desc: 'Local & international flights', icon: PlaneTakeoff, to: '/services/flights', guest: true, guestTo: '/services/flights' },
  { kind: 'verification', label: 'Account Verification', desc: 'Blue-tick verification packages', icon: BadgeCheck, to: '/services/verification' },
  { kind: 'voice', label: 'Voice Notes', desc: 'Text to voice & voice to text', icon: AudioLines, to: '/services/voice' },
];


const COPY: Record<ServiceKind, { title: string; sub: string; order: string; search: string }> = {
  boost: { title: 'Boosting', sub: 'Followers, likes, views and more — live prices in Naira, per 1,000.', order: '/dashboard/boost', search: 'Search services, IDs or categories…' },
  accounts: { title: 'Buy Social Media Account', sub: 'Ready-made social media accounts, delivered instantly after payment. No account needed: pay by card with just your email.', order: '/dashboard/buy-account', search: 'Search accounts, IDs or categories…' },
  numbers: { title: 'Buy Numbers', sub: 'Virtual numbers to receive SMS codes — lowest price per service.', order: '/dashboard/buy-number', search: 'Search apps and services…' },
  bills: { title: 'Pay Bills', sub: 'Airtime, data, electricity, cable TV, WAEC PINs and betting top-ups — live prices in Naira.', order: '/dashboard/pay-bills', search: 'Search…' },
  esim: { title: 'eSIM', sub: 'Get a line or mobile data on a digital SIM: pay from your wallet, or by card without an account.', order: '/dashboard/esim', search: '' },
  gifts: { title: 'Sending of Gifts', sub: 'Send gifts to friends and family, paid straight from your naira wallet.', order: '/dashboard/gifts', search: '' },
  flights: { title: 'Flight Tickets', sub: 'Book local and international flights: pay from your wallet, or by card without an account.', order: '/dashboard/flights', search: '' },
  verification: { title: 'Account Verification', sub: 'Get your social media profile verified with a ready-made verification package.', order: '/dashboard/verification', search: '' },
  voice: { title: 'Voice Notes', sub: 'Turn text into natural-sounding voice notes, or voice recordings into text.', order: '/dashboard/voice-notes', search: '' },
};

/* ---------- Gifts / flights: what you get + order from the dashboard (needs a login) ---------- */
const INFO: Record<'gifts' | 'flights' | 'verification' | 'voice', { title: string; points: string[]; cta: string; to: string; icon: React.ElementType }> = {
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
      'Fill in the passenger details, then pay from your wallet or by card without an account',
      'Once approved, your ticket is emailed to you as a PDF',
      'Track the booking in your dashboard, with a full refund if we can’t book it',
    ],
    cta: 'Book with my account',
    to: '/dashboard/flights',
    icon: PlaneTakeoff,
  },
  verification: {
    title: 'Get the badge your profile deserves',
    points: [
      'Choose a verification package for your platform',
      'Enter your profile details and pay from your wallet',
      'We submit the application and keep you updated in your dashboard',
      'Refunded if the application is rejected',
    ],
    cta: 'Get verified',
    to: '/dashboard/verification',
    icon: BadgeCheck,
  },
  voice: {
    title: 'Voice notes in seconds',
    points: [
      'Type a message and pick a voice: download it as a voice note',
      'Or upload a recording and get the text back',
      'Pay per note from your wallet: no subscription',
      'Every note is saved in your dashboard',
    ],
    cta: 'Create a voice note',
    to: '/dashboard/voice-notes',
    icon: AudioLines,
  },
};

const ServiceInfo: React.FC<{ kind: 'gifts' | 'flights' | 'verification' | 'voice' }> = ({ kind }) => {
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
        <div className="flex flex-wrap gap-3">
          <ServiceLink
            to={c.to}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition-transform active:scale-95"
          >
            {c.cta} <ArrowRight className="h-4 w-4" />
          </ServiceLink>
          {kind === 'flights' && (
            <Link
              to="/services/flights"
              className="mt-7 inline-flex items-center gap-2 rounded-xl border border-brand/30 px-5 py-3 text-sm font-bold text-brand transition-transform active:scale-95 dark:text-brand-300"
            >
            <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        {wa ? (
          <p className="mt-2 text-xs text-[#71717A]">Opens a WhatsApp chat with our team.</p>
        ) : (
          <p className="mt-2 text-xs text-[#71717A]">
            {kind === 'flights' ? '“See flights” asks you to log in. To book without an account, you only need an email and a card.' : 'You’ll be asked to log in or create a free account.'}
          </p>
        )}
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
  const params = useParams<{ kind?: string; id?: string }>();
  // ?q=… comes from the home page search bar
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const kind: ServiceKind = (SERVICE_PAGES.some((p) => p.kind === params.kind) ? params.kind : 'boost') as ServiceKind;
  const copy = COPY[kind];
  const page = SERVICE_PAGES.find((p) => p.kind === kind)!;
  // eSIM and flights: visitors shop right here (email + card), signed-in users go to their dashboard
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const shopKind = kind === 'esim' || kind === 'flights';

  const [rows, setRows] = useState<Row[] | null>(null);
  const [listings, setListings] = useState<Map<string, Listing>>(new Map());
  const [failed, setFailed] = useState(false);
  const [platform, setPlatform] = useState<string>('all');
  const [query, setQuery] = useState(urlQuery);
  const [shown, setShown] = useState(PAGE);
  // Buy Social Media Account: buy without an account (email + card)
  const [guestBuy, setGuestBuy] = useState<Listing | null>(null);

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

  if (shopKind && isAuthenticated) return <Navigate to={kind === 'esim' ? `/dashboard/esim${params.id ? `/${params.id}` : ''}` : '/dashboard/flights'} replace />;

  const pos = SERVICE_PAGES.findIndex((p) => p.kind === kind) + 1;
  const two = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="relative isolate">
      {/* backdrop: soft brand glow + dotted grid fading down */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden">
        <span className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand/20 blur-3xl dark:bg-brand/25" />
        <span className="absolute -right-10 top-16 h-80 w-80 rounded-full bg-sky-300/30 blur-3xl dark:bg-brand-700/25" />
        <span className="absolute inset-0 [background-image:radial-gradient(rgba(37,99,235,0.18)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <div className="mx-auto max-w-[1240px] px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
        <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-8">
          {/* Desktop: sticky glass rail with every service */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24 rounded-3xl border border-white/70 bg-white/60 p-2.5 shadow-xl shadow-brand/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-black/30">
              <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#71717A]">All services · {SERVICE_PAGES.length}</p>
              <div className="space-y-0.5">
                {SERVICE_PAGES.map((p) => {
                  const Icon = p.icon;
                  const active = p.kind === kind;
                  return (
                    <Link
                      key={p.kind}
                      to={p.to}
                      className={`group flex items-center gap-3 rounded-2xl px-2.5 py-2 transition-all ${
                        active ? 'bg-gradient-to-r from-brand to-brand-600 text-white shadow-lg shadow-brand/30' : 'hover:bg-brand/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
                          active ? 'bg-white/20 text-white' : 'bg-brand/10 text-brand dark:bg-brand/15'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[13px] font-bold ${active ? '' : 'text-[#09090B] dark:text-white'}`}>{p.label}</span>
                        <span className={`block truncate text-[11px] ${active ? 'text-white/75' : 'text-[#71717A]'}`}>{p.desc}</span>
                      </span>
                      {p.guest && <span title="No account needed" className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-white' : 'bg-emerald-500'}`} />}
                    </Link>
                  );
                })}
              </div>
              <p className="mt-2 flex items-center gap-1.5 border-t border-black/5 px-3 pb-1 pt-3 text-[11px] text-[#71717A] dark:border-white/10">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> No account needed: pay by card
              </p>
            </nav>
          </aside>

          <main className="min-w-0">
            {/* Phones and tablets: scrollable glass chips */}
            <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden">
              {SERVICE_PAGES.map((p) => {
                const Icon = p.icon;
                const active = p.kind === kind;
                return (
                  <Link
                    key={p.kind}
                    to={p.to}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold backdrop-blur transition-colors ${
                      active
                        ? 'border-brand bg-brand text-white shadow-md shadow-brand/30'
                        : 'border-white/70 bg-white/60 text-[#52525B] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {p.label}
                    {p.guest && <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-emerald-500'}`} />}
                  </Link>
                );
              })}
            </div>

            {/* Hero (eSIM and flights show their shop, which has its own) */}
            {!shopKind && (
              <section className="relative mb-6 overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-700 via-brand to-brand-400 p-6 text-white shadow-xl shadow-brand/20 sm:mb-8 sm:p-9">
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,.16)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.16)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
                />
                <span aria-hidden className="pointer-events-none absolute -left-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
                <PageIcon aria-hidden className="pointer-events-none absolute -bottom-8 -right-6 h-44 w-44 text-white/10 sm:h-60 sm:w-60" />
                <div className="relative max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 backdrop-blur text-[11px] font-bold uppercase tracking-widest">
                    <PageIcon className="h-3.5 w-3.5" /> Service {two(pos)} / {two(SERVICE_PAGES.length)}
                  </span>
                  <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">{copy.title}</h1>
                  <p className="mt-2 text-sm text-white/85 sm:text-base">{copy.sub}</p>
                  <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
                    {page.guest ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 backdrop-blur"><CreditCard className="h-3.5 w-3.5" /> No account needed</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 backdrop-blur"><Wallet className="h-3.5 w-3.5" /> Pay from your wallet</span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 backdrop-blur"><Zap className="h-3.5 w-3.5" /> Fast delivery</span>
                    {!empty && rows !== null && rows.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 backdrop-blur"><Layers className="h-3.5 w-3.5" /> {rows.length.toLocaleString()} available now</span>
                    )}
                  </div>
                </div>
              </section>
            )}

      {shopKind && authLoading ? (
        <div className="flex justify-center py-24"><RefreshCw className="h-6 w-6 animate-spin text-brand" /></div>
      ) : kind === 'esim' ? (
        <div className="[&>div]:!px-0 [&>div]:!pt-0"><GuestEsimShop /></div>
      ) : kind === 'flights' ? (
        <div className="-mx-4 overflow-hidden sm:mx-0 sm:rounded-[28px]"><FlightBooking guest /></div>
      ) : kind === 'gifts' ? (
        <GiftsShowcase fallback={<ServiceInfo kind="gifts" />} />
      ) : kind === 'verification' ? (
        <VerificationShowcase fallback={<ServiceInfo kind="verification" />} />
      ) : kind === 'voice' ? (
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
                  return l ? <AccountCard key={r.id} listing={l} index={i} maxStock={maxStock} onBuy={setGuestBuy} /> : null;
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
      {guestBuy && <GuestBuyModal listing={guestBuy} onClose={() => setGuestBuy(null)} />}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Services;
