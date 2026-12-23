import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { shopService, numberService } from '../../services/api';
import { PlatformIcon, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';
import { countryFlag } from '../../utils/countryFlag';
import {
  PageHeader,
  StepTitle,
  ConfirmSheet,
  useWalletBalance,
  formatNaira,
  cardCls,
  fieldCls,
} from '../../components/dashboard/ServiceKit';
import {
  Smartphone,
  Search,
  X,
  Globe2,
  MessageSquareText,
  Clock,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  Signal,
  Wifi,
  BatteryFull,
  Hash,
  Sparkles,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  XCircle,
  Package,
  Server,
  ChevronDown,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Types (from /api/shop/catalog?type=numbers)                         */
/* ------------------------------------------------------------------ */

/** One service in the chosen country (from /api/public/services?type=numbers&country=…) */
interface NumItem {
  code: string;
  name: string;
  price: number;
  stock: number;
  platform: string;
}

interface NumCountry {
  id: number;
  name: string;
  services: number;
}

interface NumberOrder {
  id: number;
  ref: string;
  title: string;
  phone: string | null;
  code: string | null;
  amount: number;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  serverNow: string;
}

const OPEN = ['processing', 'waiting'];
const PAGE = 30;
/** most numbers one purchase can get */
const MAX_QTY = 10;

/** Apps most people buy numbers for, in display order */
const POPULAR: RegExp[] = [
  /whats\s?app/i,
  /telegram/i,
  /facebook/i,
  /instagram/i,
  /google|gmail|youtube/i,
  /tik\s?tok/i,
  /twitter|^x$/i,
  /snapchat/i,
  /discord/i,
  /amazon/i,
  /microsoft|outlook|hotmail/i,
  /paypal/i,
];

const ServiceIcon: React.FC<{ s?: Pick<NumItem, 'platform'> | null; size?: 'sm' | 'md' | 'lg'; className?: string }> = ({ s, size = 'md', className }) => (
  <PlatformIcon id={s?.platform || 'other'} size={size} className={className} fallback={Hash} />
);

const brandColor = (platform?: string) => (platform && isBrand(platform) ? SOCIAL_BRANDS[platform].color : '#71717a');

/* ------------------------------------------------------------------ */

/** Animated phone: an SMS from the selected service slides in and the code fills in digit by digit */
const PhoneDemo: React.FC<{ service: NumItem | null; country: NumCountry | null }> = ({ service, country }) => {
  const digits = ['4', '8', '2', '9', '1', '3'];
  const name = service?.name || 'Your app';
  return (
    <div className="relative mx-auto w-[210px] sm:w-[230px]">
      <div className="relative rounded-[2.4rem] border-[6px] border-zinc-900 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0b0b0d] p-3 shadow-2xl">
        <span className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-zinc-900 dark:bg-zinc-700" />
        <div className="flex items-center justify-between px-2 pt-0.5 text-[9px] font-bold text-zinc-900 dark:text-white">
          <span>9:41</span>
          <span className="flex items-center gap-0.5"><Signal className="h-2.5 w-2.5" /><Wifi className="h-2.5 w-2.5" /><BatteryFull className="h-3 w-3" /></span>
        </div>

        <div key={`${service?.code}-${country?.id}`} className="dx-sms mt-5 rounded-2xl bg-white/90 dark:bg-white/[0.08] p-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <ServiceIcon s={service} size="sm" className="!h-6 !w-6 !rounded-md [&_svg]:!h-3.5 [&_svg]:!w-3.5" />
            <span className="truncate text-[10px] font-bold text-zinc-900 dark:text-white">{name}</span>
            <span className="ml-auto text-[9px] text-zinc-400">now</span>
          </div>
          <p className="mt-1.5 text-[10px] leading-snug text-zinc-600 dark:text-zinc-300">
            Your {name} code is <b className="text-zinc-900 dark:text-white">482-913</b>. Don’t share it.
          </p>
        </div>

        <div className="mt-5 text-center">
          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-400">Your number</p>
          <p className="mt-0.5 text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">
            {country ? countryFlag(country.name) : '🌍'} ••• ••• 0427
          </p>
        </div>
        <div className="mt-3 flex justify-center gap-1">
          {digits.map((d, i) => (
            <span
              key={i}
              className="flex h-8 w-6 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm font-extrabold text-zinc-900 dark:text-white"
            >
              <span className="dx-digit" style={{ ['--d' as any]: `${i * 0.18}s` }}>{d}</span>
            </span>
          ))}
        </div>
        <div className="mx-auto mt-4 mb-1 h-1 w-20 rounded-full bg-zinc-300 dark:bg-white/20" />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const useCountdown = (expiresAt: string | null, serverNow: string) => {
  // correct for clock difference between this device and the server
  const skew = useMemo(() => new Date(serverNow).getTime() - Date.now(), [serverNow]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt) return null;
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - (now + skew)) / 1000));
};

/** Live card for a bought number: polls every 5s until the code arrives, it's cancelled or it expires */
const ActiveNumber: React.FC<{ initial: NumberOrder; onChange: () => void }> = ({ initial, onChange }) => {
  const [o, setO] = useState(initial);
  const [copied, setCopied] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const left = useCountdown(o.expiresAt, o.serverNow);
  const open = OPEN.includes(o.status);
  const sinceBuy = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 1000);

  useEffect(() => setO(initial), [initial]);

  useEffect(() => {
    if (!open) return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await numberService.order(o.id);
        const next = res.data?.order as NumberOrder;
        if (!stop && next) {
          setO(next);
          if (!OPEN.includes(next.status)) onChange();
        }
      } catch {
        /* keep polling */
      }
    };
    const t = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [o.id, open, onChange]);

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
  };

  const cancel = async () => {
    setCancelling(true);
    setErr(null);
    try {
      const res = await numberService.cancel(o.id);
      setO(res.data?.order);
      onChange();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setCancelling(false);
    }
  };

  const phone = o.phone ? `+${o.phone.replace(/^\+/, '')}` : '…';
  const mm = left !== null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '';

  return (
    <div className={`${cardCls} dx-glow-border dx-reveal relative overflow-hidden p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">{o.ref}</p>
          <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">{o.title}</p>
        </div>
        {o.status === 'waiting' && left !== null && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-xs font-bold tabular-nums text-zinc-900 dark:border-white/10 dark:text-white">
            <Clock className="h-3.5 w-3.5" /> {mm}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-2xl bg-zinc-50 px-3 py-2.5 dark:bg-white/[0.04]">
        <span className="min-w-0 flex-1 truncate font-mono text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">{phone}</span>
        {o.phone && (
          <button type="button" onClick={() => copy('phone', phone)} aria-label="Copy number" className="shrink-0 rounded-lg p-2 text-zinc-500 active:scale-90 dark:text-zinc-400">
            {copied === 'phone' ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>

      {o.code ? (
        <div className="dx-reveal mt-3 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <MessageSquareText className="h-4 w-4" /> Code received
          </span>
          <span className="flex items-center gap-1">
            <span className="font-mono text-2xl font-extrabold tracking-[0.25em] text-zinc-900 dark:text-white">{o.code}</span>
            <button type="button" onClick={() => copy('code', o.code!)} aria-label="Copy code" className="rounded-lg p-2 text-zinc-500 active:scale-90">
              {copied === 'code' ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </span>
        </div>
      ) : o.status === 'waiting' ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 dark:bg-white/[0.04]">
          <span className="flex gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-brand dark:bg-brand" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">Use this number now — waiting for the SMS…</span>
        </div>
      ) : o.status === 'refunded' ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <RotateCcw className="h-4 w-4" /> No code — {formatNaira(o.amount)} went back to your wallet.
        </p>
      ) : o.status === 'review' ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-4 w-4" /> We’re confirming this order with the provider.
        </p>
      ) : null}

      {err && <p className="mt-2 text-xs font-medium text-rose-500">{err}</p>}

      {o.status === 'waiting' && (
        <button
          type="button"
          onClick={cancel}
          disabled={cancelling || sinceBuy < 120}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200 py-2.5 text-xs font-bold text-zinc-700 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:text-zinc-200"
        >
          {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
          {sinceBuy < 120 ? `Cancel available in ${120 - sinceBuy}s` : 'Cancel & refund'}
        </button>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */

/** Country dropdown: A–Z list with a search box inside */
const CountryPicker: React.FC<{
  countries: NumCountry[] | null;
  value: number | null;
  onChange: (id: number) => void;
}> = ({ countries, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = countries?.find((c) => c.id === value) || null;

  const sorted = useMemo(() => [...(countries || [])].sort((a, b) => a.name.localeCompare(b.name)), [countries]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? sorted.filter((c) => c.name.toLowerCase().includes(t)) : sorted;
  }, [sorted, q]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  const disabled = !countries?.length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${fieldCls} flex items-center gap-2 py-3 pl-4 pr-10 text-left disabled:opacity-60`}
      >
        {selected ? (
          <>
            <span className="text-lg leading-none">{countryFlag(selected.name)}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{selected.name}</span>
          </>
        ) : (
          <>
            <Globe2 className="h-4 w-4 text-zinc-400" />
            <span className="text-zinc-500">{countries === null ? 'Loading…' : disabled ? 'No country available' : 'Choose a country'}</span>
          </>
        )}
        <ChevronDown className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="dx-reveal absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111113]">
          <div className="border-b border-zinc-100 p-2 dark:border-white/[0.06]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${sorted.length} countries…`}
                className="w-full rounded-xl bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none dark:bg-white/[0.04] dark:text-white"
              />
            </label>
          </div>
          <ul className="max-h-72 overflow-y-auto p-1 [scrollbar-width:thin]">
            {shown.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-zinc-500">No country matches.</li>
            ) : (
              shown.map((c) => {
                const isActive = c.id === value;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(c.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${
                        isActive ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      <span className="text-lg leading-none">{countryFlag(c.name)}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span>
                      <span className={`shrink-0 text-[11px] ${isActive ? 'opacity-80' : 'text-zinc-500 dark:text-zinc-400'}`}>{c.services} services</span>
                      {isActive && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const BuyNumber: React.FC = () => {
  const { balance, reload: reloadBalance } = useWalletBalance();
  const [countries, setCountries] = useState<NumCountry[] | null>(null);
  const [countryId, setCountryId] = useState<number | null>(null);
  const [items, setItems] = useState<NumItem[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [serviceCode, setServiceCode] = useState<string | null>(null);
  const [svcQuery, setSvcQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState<NumberOrder[]>([]);

  /** Countries (+ services and prices for the chosen country) */
  const loadCatalog = useCallback(async (cid: number | null) => {
    setLoadErr(null);
    setItems(null);
    try {
      let res = await shopService.publicServices('numbers', cid || undefined);
      const list: NumCountry[] = res.data?.countries || [];
      setCountries(list);
      // first visit: open the country with the most services
      if (!cid && list[0]) {
        setCountryId(list[0].id);
        res = await shopService.publicServices('numbers', list[0].id);
      }
      const next: NumItem[] = (res.data?.items || []).map((x: any) => ({
        code: x.id,
        name: x.name,
        price: Number(x.price),
        stock: Number(x.stock),
        platform: x.platform,
      }));
      setItems(next);
      setServiceCode((cur) => (cur && next.some((x) => x.code === cur) ? cur : null));
    } catch (e: any) {
      setLoadErr(e.message || 'Could not load numbers.');
      setCountries((c) => c ?? []);
      setItems([]);
    }
  }, []);

  const loadActive = useCallback(async () => {
    try {
      const res = await numberService.orders();
      const list: NumberOrder[] = res.data?.orders || [];
      // open numbers + anything finished in the last 30 minutes
      setActive(list.filter((o) => OPEN.includes(o.status) || o.status === 'review' || Date.now() - new Date(o.createdAt).getTime() < 30 * 60000).slice(0, 10));
    } catch {
      /* not critical */
    }
  }, []);

  useEffect(() => {
    loadCatalog(null);
    loadActive();
  }, [loadCatalog, loadActive]);

  const pickCountry = (id: number) => {
    setCountryId(id);
    setShown(PAGE);
    loadCatalog(id);
  };

  const country = countries?.find((c) => c.id === countryId) || null;
  const service = items?.find((s) => s.code === serviceCode) || null;
  const price = service?.price || 0;
  const maxQty = Math.max(1, Math.min(MAX_QTY, service?.stock || 1));
  const total = price * qty;

  const popular = useMemo(() => {
    const list = items || [];
    const out: NumItem[] = [];
    for (const re of POPULAR) {
      const hit = list.filter((s) => re.test(s.name) && !out.includes(s)).sort((a, b) => a.price - b.price)[0];
      if (hit) out.push(hit);
    }
    return out.slice(0, 10);
  }, [items]);

  const filtered = useMemo(() => {
    const q = svcQuery.trim().toLowerCase();
    return (items || []).filter((s) => !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase() === q);
  }, [items, svcQuery]);

  useEffect(() => setShown(PAGE), [svcQuery]);

  const refreshAll = async () => {
    await Promise.all([reloadBalance(), loadCatalog(countryId), loadActive()]);
  };

  const onOrderChange = useCallback(() => {
    reloadBalance();
  }, [reloadBalance]);

  const pick = (code: string) => {
    setServiceCode(code);
  };

  const canBuy = !!service && !!country && service.stock > 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Smartphone} title="Buy Number" subtitle="Virtual numbers to receive SMS verification codes." onRefresh={refreshAll} />

      {/* ============ ACTIVE NUMBERS ============ */}
      {active.length > 0 && (
        <section className="dx-reveal space-y-3" style={{ ['--d' as any]: '40ms' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Your numbers</h2>
            <Link to="/dashboard/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              <Package className="h-3.5 w-3.5" /> All orders
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((o) => (
              <ActiveNumber key={o.id} initial={o} onChange={onOrderChange} />
            ))}
          </div>
        </section>
      )}

      {/* ============ HERO ============ */}
      <section className="dx-silver dx-glow-border dx-reveal relative overflow-hidden rounded-3xl" style={{ ['--d' as any]: '60ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <span className="dx-orb -left-10 -bottom-20 h-56 w-56 bg-white/60 dark:bg-white/10" />
        <div className="relative grid items-center gap-6 p-5 sm:p-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-black/30 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
              <Sparkles className="dx-twinkle h-3.5 w-3.5" /> Instant OTP
            </p>
            <h2 className="mt-3 text-[clamp(1.4rem,4.5vw,2.25rem)] font-extrabold leading-tight tracking-tight">
              Verify any app without
              <br className="hidden sm:block" /> using your own number.
            </h2>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-md sm:gap-3">
              {[
                { icon: Globe2, t: countries?.length ? `${countries.length}+ countries` : 'Worldwide' },
                { icon: Clock, t: '15–20 min window' },
                { icon: RotateCcw, t: 'Auto refund' },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.t} className="rounded-2xl bg-white/70 dark:bg-black/25 p-2.5 sm:p-3">
                    <Icon className="h-4 w-4" />
                    <p className="mt-1.5 text-[10px] sm:text-xs font-bold leading-tight">{f.t}</p>
                  </div>
                );
              })}
            </div>
          </div>
          <PhoneDemo service={service} country={country} />
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        {/* ============ PICKERS: Server · Country · Popular · All Services ============ */}
        <section className={`${cardCls} dx-reveal min-w-0 space-y-7 p-4 sm:p-7`} style={{ ['--d' as any]: '120ms' }}>
          {/* Server + Country */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <StepTitle n={1} done title="Server" />
              <label className="relative block">
                <Server className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <select defaultValue="1" className={`${fieldCls} appearance-none py-3 pl-11 pr-10`}>
                  <option value="1">Server 1</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              </label>
            </div>
            <div>
              <StepTitle n={2} done={!!country} title="Country" />
              <CountryPicker countries={countries} value={countryId} onChange={pickCountry} />
            </div>
          </div>

          {loadErr ? (
            <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" /> {loadErr}
            </p>
          ) : items !== null && items.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">
              {countries?.length ? 'No numbers in this country right now. Try another country.' : 'No service available right now. Please check back soon.'}
            </p>
          ) : service ? (
            /* chosen service: the other services are hidden until "Change" */
            <div>
              <StepTitle n={3} done title="Service" />
              <div className="dx-reveal flex items-center gap-3 rounded-2xl border border-zinc-900 bg-zinc-900/[0.03] p-3 dark:border-white/50 dark:bg-white/[0.06]">
                <ServiceIcon s={service} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">{service.name}</span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {country ? `${countryFlag(country.name)} ${country.name} · ` : ''}
                    {service.stock.toLocaleString()} available
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(service.price)}</span>
                  <button
                    type="button"
                    onClick={() => setServiceCode(null)}
                    className="mt-1 inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-bold text-zinc-700 active:scale-95 dark:border-white/15 dark:text-zinc-200"
                  >
                    <RefreshCw className="h-3 w-3" /> Change
                  </button>
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Popular */}
              <div>
                <StepTitle n={3} done={!!service} title="Popular" extra={country ? `${countryFlag(country.name)} ${country.name}` : undefined} />
                {items === null ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <span key={i} className="h-[104px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
                    ))}
                  </div>
                ) : popular.length === 0 ? (
                  <p className="rounded-2xl border border-zinc-200 p-4 text-center text-sm text-zinc-500 dark:border-white/[0.07]">No popular apps in this country — pick from All Services below.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                    {popular.map((s, i) => {
                      const isActive = s.code === serviceCode;
                      const color = brandColor(s.platform);
                      return (
                        <button
                          key={s.code}
                          type="button"
                          onClick={() => pick(s.code)}
                          aria-pressed={isActive}
                          className={`dx-tile dx-reveal relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center ${
                            isActive ? 'dx-brand-chip-active bg-white dark:bg-white/[0.06]' : 'border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-white/[0.02]'
                          }`}
                          style={{ ['--brand' as any]: color, ['--d' as any]: `${Math.min(i, 20) * 25}ms` }}
                        >
                          {isActive && (
                            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: color }}>
                              ✓
                            </span>
                          )}
                          <ServiceIcon s={s} />
                          <span className="w-full truncate text-[11px] font-semibold text-zinc-800 dark:text-zinc-200" title={s.name}>{s.name}</span>
                          <span className="text-[10px] font-bold tabular-nums text-zinc-900 dark:text-white">{formatNaira(s.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* All Services */}
              <div>
                <StepTitle n={4} done={!!service} title="All Services" extra={items ? `${items.length.toLocaleString()} available` : undefined} />
                <label className="relative mb-3 block">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    value={svcQuery}
                    onChange={(e) => setSvcQuery(e.target.value)}
                    placeholder={items ? `Search ${items.length} apps…` : 'Search apps…'}
                    className={`${fieldCls} py-3 pl-11 pr-10`}
                  />
                  {svcQuery && (
                    <button type="button" onClick={() => setSvcQuery('')} aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </label>

                {items === null ? (
                  <div className="space-y-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <span key={i} className="block h-[60px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <p className="py-6 text-center text-sm text-zinc-500">No app found with that name.</p>
                ) : (
                  <>
                    <div className="grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 [scrollbar-width:thin]">
                      {filtered.slice(0, shown).map((s) => {
                        const isActive = s.code === serviceCode;
                        return (
                          <button
                            key={s.code}
                            type="button"
                            onClick={() => pick(s.code)}
                            aria-pressed={isActive}
                            className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all active:scale-[0.98] ${
                              isActive ? 'border-zinc-900 dark:border-white/50 bg-zinc-900/[0.03] dark:bg-white/[0.06]' : 'border-zinc-200 dark:border-white/[0.07]'
                            }`}
                          >
                            <ServiceIcon s={s} size="sm" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-white">{s.name}</span>
                              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{s.stock.toLocaleString()} available</span>
                            </span>
                            <span className="shrink-0 text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(s.price)}</span>
                          </button>
                        );
                      })}
                    </div>
                    {filtered.length > shown && (
                      <button
                        type="button"
                        onClick={() => setShown((n) => n + PAGE * 2)}
                        className="mt-3 w-full rounded-2xl border border-dashed border-zinc-300 py-2.5 text-xs font-semibold text-zinc-700 active:scale-[0.99] dark:border-white/15 dark:text-zinc-300"
                      >
                        Show more ({(filtered.length - shown).toLocaleString()} left)
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {/* total */}
          <div className="flex flex-col gap-4 border-t border-zinc-100 dark:border-white/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <ServiceIcon s={service} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                  {service?.name || 'Pick an app'}
                  {country ? ` · ${countryFlag(country.name)} ${country.name}` : ''}
                </p>
                <p className="text-[clamp(1.5rem,6vw,2rem)] leading-tight font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(price)}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => {
                setQty(1);
                setConfirmOpen(true);
              }}
              className="dx-btn-glow group inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:[animation:none]"
            >
              Get Number
              <ArrowRight className="h-4 w-4 transition-transform" />
            </button>
          </div>
        </section>

        {/* ============ SIDE ============ */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: '260ms' }}>
            <h2 className="mb-4 font-bold text-zinc-900 dark:text-white">How it works</h2>
            <ol className="relative space-y-4">
              <span className="absolute bottom-3 left-[0.95rem] top-3 w-px bg-gradient-to-b from-brand via-brand-200 to-transparent dark:from-brand dark:via-white/15" />
              {[
                { icon: Smartphone, t: 'Pick an app & country', d: 'Prices change by country.' },
                { icon: Hash, t: 'Get your number', d: 'Paste it into the app’s sign-up screen.' },
                { icon: MessageSquareText, t: 'Receive the code', d: 'The SMS appears on this page within minutes.' },
                { icon: RotateCcw, t: 'No code? No charge', d: 'Cancel after 2 min, or let it expire for an automatic refund.' },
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
              <ShieldCheck className="h-4 w-4" /> Good to know
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <li>Numbers are for one-time verification, not calls.</li>
              <li>Use the number right away — it expires after 15 to 20 minutes (see the timer).</li>
              <li>You are only charged if a code arrives; otherwise it’s refunded.</li>
            </ul>
          </section>
        </aside>
      </div>

      <ConfirmSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        balance={balance}
        total={total}
        cta={`Pay ${formatNaira(total)}`}
        ctaIcon={Smartphone}
        header={
          <div>
            <div className="flex items-center gap-3">
              <ServiceIcon s={service} size="lg" />
              <div className="min-w-0">
                <h3 className="font-bold text-zinc-900 dark:text-white">Get {service?.name} number{qty > 1 ? 's' : ''}</h3>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {country ? `${countryFlag(country.name)} ${country.name}` : ''}
                </p>
              </div>
            </div>

            {/* quantity */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Choose quantity</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.max(1, n - 1))}
                  disabled={qty <= 1}
                  aria-label="Fewer"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 text-zinc-900 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={maxQty}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(maxQty, Math.floor(Number(e.target.value)) || 1)))}
                  className={`${fieldCls} h-12 flex-1 text-center text-lg font-extrabold tabular-nums`}
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.min(maxQty, n + 1))}
                  disabled={qty >= maxQty}
                  aria-label="More"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 text-zinc-900 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {formatNaira(price)} each · up to {maxQty} at once
              </p>
            </div>
          </div>
        }
        rows={[
          ['Service', service?.name || ''],
          ['Country', country ? `${countryFlag(country.name)} ${country.name}` : ''],
          ['Quantity', `${qty} × ${formatNaira(price)}`],
          ['Valid for', '15–20 minutes'],
          ['Refund', 'Automatic if no SMS'],
        ]}
        onConfirm={async () => {
          if (!service || !country) return { tone: 'err', text: 'Choose a service and country first.' };
          // one order per number — each is charged and refunded on its own
          const got: NumberOrder[] = [];
          let error: string | null = null;
          for (let i = 0; i < qty; i++) {
            try {
              const res = await numberService.buy(service.code, country.id);
              const order: NumberOrder = res.data?.order;
              if (order) {
                got.push(order);
                setActive((list) => [order, ...list.filter((x) => x.id !== order.id)].slice(0, 10));
              }
            } catch (e: any) {
              error = e.message || 'Could not get a number.';
              break;
            }
          }
          reloadBalance();
          if (!got.length) {
            loadActive();
            return { tone: 'err', text: `${error || 'Could not get a number.'} You have not been charged.` };
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          const phones = got.map((o) => `+${String(o.phone || '').replace(/^\+/, '')}`).join(', ');
          return {
            tone: 'ok',
            text:
              got.length === qty
                ? `${got.length === 1 ? 'Your number is' : `${got.length} numbers are`} ready: ${phones}. Watch for the code${got.length > 1 ? 's' : ''} at the top of this page.`
                : `Got ${got.length} of ${qty} numbers (${phones}). The rest failed: ${error} You were only charged for the ${got.length} you got.`,
          };
        }}
      />
    </div>
  );
};

export default BuyNumber;
