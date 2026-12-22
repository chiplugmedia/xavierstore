import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService, shopService } from '../../services/api';
import { useCountUp } from '../../hooks/useCountUp';
import { PlatformIcon as BrandTile, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';
import {
  Rocket,
  RefreshCw,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Music2,
  Send,
  Linkedin,
  Twitch,
  Ghost,
  Disc3,
  MessageCircle,
  Globe,
  Check,
  Link2,
  Star,
  Info,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  Wallet,
  X,
  Loader2,
  ArrowRight,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Search,
  Package,
  Layers,
} from 'lucide-react';
import { InsufficientFundsModal, isInsufficientError } from '../../components/dashboard/ServiceKit';
import { ServiceDropdown } from '../../components/dashboard/ServiceDropdown';
import { Modal } from '@/components/ui/dialog';

/* ------------------------------------------------------------------ */
/* Platform look & feel (icons, link domains, privacy notice).         */
/* Categories and services come live from /api/shop/catalog?type=boost */
/* ------------------------------------------------------------------ */

interface PlatformNotice {
  title: string;
  body: string;
  steps: string[];
  screen: string;
  rows: string[];
  highlight: number;
  toggle: string;
}

interface PlatformMeta {
  id: string;
  name: string;
  icon: React.ElementType;
  domains: string[];
  example: string;
  /** only Instagram carries a notice */
  notice?: PlatformNotice;
}

interface ApiCategory {
  category: string;
  services: number;
  fromRate: number;
  platform: string;
}

interface ApiService {
  sku: string;
  name: string;
  rate: number; // ₦ per 1000
  min: number;
  max: number;
}

const PLATFORM_META: PlatformMeta[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    icon: Instagram,
    domains: ['instagram.com', 'instagr.am', 'threads.net'],
    example: 'instagram.com/username',
    notice: {
      title: 'Instagram Notice',
      body: 'Attention!!! Before ordering Instagram followers, disable the «Flag for review» option',
      steps: ['Go to «Settings and activity»', 'Select «Follow and invite friends»', 'Turn off «Flag for review» option'],
      screen: 'Settings and activity',
      rows: ['Crossposting', 'Blocked', 'Hide story and live', 'Messages and replies', 'Tags and mentions', 'Follow and invite friends', 'Favorites'],
      highlight: 5,
      toggle: 'Flag for review',
    },
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    icon: Music2,
    domains: ['tiktok.com', 'vm.tiktok.com'],
    example: 'tiktok.com/@username',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    icon: Facebook,
    domains: ['facebook.com', 'fb.com', 'fb.watch'],
    example: 'facebook.com/yourpage',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    icon: Youtube,
    domains: ['youtube.com', 'youtu.be'],
    example: 'youtube.com/watch?v=…',
  },
  {
    id: 'x',
    name: 'X / Twitter',
    icon: Twitter,
    domains: ['x.com', 'twitter.com'],
    example: 'x.com/username',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    icon: Send,
    domains: ['t.me', 'telegram.me'],
    example: 't.me/yourchannel',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    icon: Disc3,
    domains: ['open.spotify.com', 'spotify.link'],
    example: 'open.spotify.com/track/…',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: Linkedin,
    domains: ['linkedin.com', 'lnkd.in'],
    example: 'linkedin.com/in/username',
  },
  {
    id: 'twitch',
    name: 'Twitch',
    icon: Twitch,
    domains: ['twitch.tv'],
    example: 'twitch.tv/username',
  },
  {
    id: 'snapchat',
    name: 'Snapchat',
    icon: Ghost,
    domains: ['snapchat.com'],
    example: 'snapchat.com/add/username',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: MessageCircle,
    domains: ['whatsapp.com', 'wa.me'],
    example: 'whatsapp.com/channel/…',
  },
  {
    id: 'other',
    name: 'More',
    icon: Globe,
    domains: [],
    example: 'https://your-link.com/…',
  },
];

/** The notice always shows the Instagram guide, whatever platform is selected */
const INSTAGRAM_META = PLATFORM_META[0];

const metaFor = (id: string) => PLATFORM_META.find((p) => p.id === id) || PLATFORM_META[PLATFORM_META.length - 1];

/** Brand colour used for borders/rings of the selected platform */
const brandColor = (id: string) => (isBrand(id) ? SOCIAL_BRANDS[id].color : '#71717a');

const FAV_KEY = 'boost_favorites';

const formatNaira = (val: number) =>
  `₦${val.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const isValidUrl = (raw: string) => {
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return u.hostname.includes('.');
  } catch {
    return false;
  }
};

const hostMatches = (raw: string, domains: string[]) => {
  if (!domains.length) return true;
  try {
    const host = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\.|^m\./, '');
    return domains.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
};

/** Shorter category label inside a platform, e.g. "Instagram Followers [Guaranteed]" → "Followers [Guaranteed]" */
const shortCategory = (cat: string, platformName: string) => {
  const first = platformName.split(' ')[0];
  const re = new RegExp(`^\\W*${first}\\s*[-:|]?\\s*`, 'i');
  const s = cat.replace(re, '').trim();
  return s || cat;
};

/* ------------------------------------------------------------------ */
/* Notice card: brand header (content up) → picture → steps (content down) */
/* A real screenshot can be dropped in /public/boost-notice/<id>.png    */
/* (e.g. instagram.png); until then a drawn phone-screen is shown.      */
/* ------------------------------------------------------------------ */

const NoticeScreens: React.FC<{ notice: PlatformNotice }> = ({ notice }) => (
  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-zinc-200 text-zinc-900 ring-1 ring-black/5">
    {/* left screen: settings list with the row to open */}
    <div className="bg-white p-2.5 sm:p-3">
      <p className="mb-2 grid grid-cols-[auto_1fr_auto] items-center gap-1 border-b border-zinc-100 pb-2 text-[10px] sm:text-[11px] font-bold">
        <ChevronLeft className="h-3.5 w-3.5" />
        <span className="truncate text-center">{notice.screen}</span>
        <span className="w-3.5" />
      </p>
      <ul className="space-y-0.5">
        {notice.rows.map((r, i) => (
          <li
            key={r}
            className={`flex items-center gap-1.5 rounded-md px-1.5 py-1.5 text-[9px] sm:text-[10px] ${
              i === notice.highlight ? 'dx-demo-row font-semibold ring-[1.5px] ring-red-500' : 'text-zinc-700'
            }`}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px] border border-zinc-400" />
            <span className="min-w-0 flex-1 truncate">{r}</span>
            <ChevronRight className="h-2.5 w-2.5 shrink-0 text-zinc-400" />
          </li>
        ))}
      </ul>
    </div>
    {/* right screen: the toggle to switch off */}
    <div className="bg-white p-2.5 sm:p-3">
      <p className="mb-2 grid grid-cols-[auto_1fr_auto] items-center gap-1 border-b border-zinc-100 pb-2 text-[10px] sm:text-[11px] font-bold">
        <ChevronLeft className="h-3.5 w-3.5" />
        <span className="truncate text-center">{notice.rows[notice.highlight]}</span>
        <span className="w-3.5" />
      </p>
      <p className="px-1.5 text-[9px] font-semibold text-zinc-500">Settings</p>
      <div className="mt-1 flex items-center justify-between gap-2 px-1.5 py-1.5">
        <span className="truncate text-[9px] sm:text-[10px] font-semibold">{notice.toggle}</span>
        <span className="relative shrink-0 rounded-md p-1 ring-[1.5px] ring-red-500">
          <span className="dx-demo-track relative block h-4 w-7 rounded-full">
            <span className="dx-demo-knob absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow" />
          </span>
          <span className="dx-demo-tap absolute -inset-1.5 rounded-lg border-2 border-red-500/50" />
        </span>
      </div>
      <div className="mt-1.5 space-y-1.5 px-1.5">
        {[92, 80, 60].map((w, i) => (
          <span key={i} className="block h-1 rounded-full bg-zinc-200" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="mt-3 space-y-2 px-1.5">
        {[70, 55, 62, 48].map((w, i) => (
          <span key={i} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-zinc-400" />
            <span className="block h-1.5 rounded-full bg-zinc-200" style={{ width: `${w}%` }} />
          </span>
        ))}
      </div>
    </div>
  </div>
);

const NoticeCard: React.FC<{ platform: PlatformMeta; className?: string }> = ({ platform, className = '' }) => {
  const notice = platform.notice!;
  const brand = isBrand(platform.id) ? SOCIAL_BRANDS[platform.id] : null;
  const [imgOk, setImgOk] = useState(true);
  useEffect(() => setImgOk(true), [platform.id]);
  // "Attention!!! … Guide: 1. … 2. … 3. …" — shown above and below the picture
  const text = `${notice.body} Guide: ${notice.steps.map((s, i) => `${i + 1}. ${s}`).join(' ')}`;

  return (
    <section
      key={platform.id}
      className={`dx-sheet overflow-hidden rounded-3xl border border-zinc-200 dark:border-white/[0.07] bg-white dark:bg-[#111113] shadow-sm ${className}`}
    >
      {/* content up */}
      <div
        className={`relative flex items-start gap-3 p-4 sm:p-5 ${brand ? '' : 'dx-silver'}`}
        style={brand ? { background: brand.bg, color: brand.fg } : undefined}
      >
        <BrandTile id={platform.id} size="md" fallback={platform.icon} className="ring-2 ring-white/40" />
        <div className="min-w-0">
          <h2 className="font-extrabold">{notice.title}</h2>
          <p className="mt-0.5 text-xs sm:text-sm leading-relaxed opacity-90">{text}</p>
        </div>
      </div>

      {/* picture */}
      <div className="bg-zinc-100 p-3 sm:p-4 dark:bg-black/40">
        {imgOk ? (
          <img
            src={`/boost-notice/${platform.id}.png`}
            alt={`${platform.name}: ${notice.steps.join(', ')}`}
            className="block w-full rounded-xl ring-1 ring-black/5"
            onError={() => setImgOk(false)}
          />
        ) : (
          <NoticeScreens notice={notice} />
        )}
      </div>

      {/* content down */}
      <p className="p-4 sm:p-5 text-center text-xs sm:text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{text}</p>
    </section>
  );
};

/* ------------------------------------------------------------------ */

const card =
  'rounded-3xl border border-zinc-200 dark:border-white/[0.07] bg-white dark:bg-[#111113] shadow-sm shadow-black/[0.03]';
const field =
  'w-full rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all focus:border-brand dark:focus:border-brand focus:ring-4 focus:ring-brand/5 dark:focus:ring-brand/5';

const StepLabel: React.FC<{ n: number; done: boolean; title: string; extra?: React.ReactNode }> = ({ n, done, title, extra }) => (
  <div className="mb-3 flex items-center gap-2.5">
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-500 ${
        done ? 'dx-accent scale-100' : 'border border-zinc-300 dark:border-white/15 text-zinc-500 dark:text-zinc-400'
      }`}
    >
      {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : n}
    </span>
    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{title}</h3>
    {extra && <span className="ml-auto truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{extra}</span>}
  </div>
);

export const BoostAccount: React.FC = () => {
  const [categories, setCategories] = useState<ApiCategory[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [platformId, setPlatformId] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [services, setServices] = useState<ApiService[] | null>(null);
  const [serviceSku, setServiceSku] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [urlTouched, setUrlTouched] = useState(false);
  const [quantity, setQuantity] = useState<number>(100);
  const [balance, setBalance] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [spinKey, setSpinKey] = useState(0);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nsfOpen, setNsfOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitTone, setSubmitTone] = useState<'ok' | 'err'>('ok');

  const loadBalance = async () => {
    try {
      const res = await dashboardService.getStats();
      const data = res.data?.data || res.data;
      setBalance(Number(data?.availableBalance || 0));
    } catch {
      setBalance((b) => b ?? 0);
    }
  };

  const loadCategories = useCallback(async () => {
    setLoadErr(null);
    try {
      const res = await shopService.boostCategories();
      setCategories(res.data?.categories || []);
    } catch (e: any) {
      setLoadErr(e.message || 'Could not load boost services.');
      setCategories((c) => c ?? []);
    }
  }, []);

  useEffect(() => {
    loadBalance();
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites]);

  /* ---- platforms that actually have services ---- */
  const platforms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of categories || []) {
      const id = metaFor(c.platform).id;
      counts.set(id, (counts.get(id) || 0) + c.services);
    }
    return PLATFORM_META.filter((p) => counts.has(p.id)).map((p) => ({ ...p, count: counts.get(p.id) || 0 }));
  }, [categories]);

  // drop the selection if that platform disappears after a refresh
  useEffect(() => {
    if (platformId && categories && !platforms.some((p) => p.id === platformId)) setPlatformId(null);
  }, [platforms, platformId, categories]);

  const platform = metaFor(platformId || 'other');
  const platformCats = useMemo(
    () => (platformId ? (categories || []).filter((c) => metaFor(c.platform).id === platformId) : []),
    [categories, platformId]
  );

  // keep the chosen category only while it still exists — never auto-pick one
  useEffect(() => {
    setCategory((cur) => (cur && platformCats.some((c) => c.category === cur) ? cur : null));
  }, [platformCats]);

  // load services for the category
  useEffect(() => {
    setServiceSku(null);
    if (!category) {
      setServices(null);
      return;
    }
    let cancel = false;
    setServices(null);
    shopService
      .boostServices(category)
      .then((res) => {
        if (cancel) return;
        setServices(res.data?.services || []);
      })
      .catch(() => !cancel && setServices([]));
    return () => {
      cancel = true;
    };
  }, [category]);

  const service = services?.find((s) => s.sku === serviceSku) || null;

  const pickPlatform = (id: string) => {
    if (id === platformId) return;
    setPlatformId(id);
    setCategory(null);
    setServiceSku(null);
    setUrl('');
    setUrlTouched(false);
  };

  const pickService = (s: ApiService) => {
    setServiceSku(s.sku);
    setQuantity((q) => Math.min(Math.max(Number.isNaN(q) ? s.min : q, s.min), s.max));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setSpinKey((k) => k + 1);
    await Promise.all([loadBalance(), loadCategories()]);
    setRefreshing(false);
  };


  const urlOk = isValidUrl(url.trim());
  const urlDomainOk = urlOk && hostMatches(url.trim(), platform.domains);
  const qtyOk = !!service && quantity >= service.min && quantity <= service.max;
  const total = service && qtyOk ? Math.ceil((service.rate * quantity) / 1000) : 0;
  const animTotal = useCountUp(total, 500);
  const insufficient = balance !== null && total > balance;
  const canOrder = !!service && urlOk && qtyOk && total > 0;

  const doneSteps = [true, !!category, !!service, urlOk, qtyOk];
  const progress = (doneSteps.filter(Boolean).length / doneSteps.length) * 100;

  const quickPicks = useMemo(
    () =>
      service
        ? [service.min, 100, 500, 1000, 5000, 10000].filter((v, i, a) => v >= service.min && v <= service.max && a.indexOf(v) === i).slice(0, 5)
        : [],
    [service]
  );

  const isFav = !!service && favorites.includes(service.sku);
  const toggleFav = () => service && setFavorites((f) => (isFav ? f.filter((x) => x !== service.sku) : [...f, service.sku]));

  const stepQty = (dir: 1 | -1) => {
    if (!service) return;
    const step = quantity >= 10000 ? 1000 : quantity >= 1000 ? 100 : 10;
    setQuantity((q) => Math.min(Math.max((Number.isNaN(q) ? service.min : q) + dir * step, service.min), service.max));
  };

  const submitOrder = async () => {
    if (!service) return;
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await shopService.boost(service.sku, quantity, url.trim());
      const order = res.data?.order;
      setSubmitTone('ok');
      setSubmitMsg(`Order ${order?.ref || ''} placed! Track delivery in My Orders.`);
    } catch (e: any) {
      if (isInsufficientError(e?.message)) {
        setConfirmOpen(false);
        setNsfOpen(true);
        return;
      }
      setSubmitTone('err');
      setSubmitMsg(e.message || 'Could not place the order. You have not been charged.');
    } finally {
      setSubmitting(false);
      loadBalance();
    }
  };

  const PlatformIcon = platform.icon;
  const orderDone = submitTone === 'ok' && !!submitMsg;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      {/* ============ HEADER ============ */}
      <header className="dx-reveal flex items-start justify-between gap-3" style={{ ['--d' as any]: '0ms' }}>
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="relative shrink-0">
            <span className="dx-pulse-ring absolute inset-0 rounded-2xl" />
            <span className="dx-accent dx-float relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl shadow-xl shadow-black/20">
              <Rocket className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[clamp(1.35rem,5vw,2rem)] font-extrabold tracking-tight">
              <span className="dx-gradient-text">Boost Account</span>
            </h1>
            <p className="truncate text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">Select your platform and service to get started.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 sm:px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-white transition-all active:scale-95 disabled:opacity-60"
        >
          <RefreshCw key={spinKey} className={`h-4 w-4 ${spinKey ? 'dx-spin-once' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
        {/* ============ ORDER FORM ============ */}
        <section data-dropdown-boundary className={`${card} dx-glow-border dx-reveal relative lg:col-start-1 lg:row-start-1`} style={{ ['--d' as any]: '80ms' }}>
          <div className="absolute inset-x-6 top-0 h-[3px] overflow-hidden rounded-b-full bg-zinc-100 dark:bg-white/[0.05]">
            <div className="dx-accent h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
          </div>

          <div className="space-y-7 p-4 sm:p-7">
            {loadErr && (
              <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
                <AlertCircle className="h-4 w-4" /> {loadErr}
              </p>
            )}

            {/* 1. Platform */}
            <div>
              <StepLabel n={1} done={!!platformId} title="Select Platform" extra={platformId ? platform.name : 'Tap one to begin'} />
              {categories === null ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className="h-[68px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
                  ))}
                </div>
              ) : platforms.length === 0 ? (
                <p className="py-4 text-center text-sm text-zinc-500">Boost services are not available right now. Please check back soon.</p>
              ) : (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5">
                  {platforms.map((p, i) => {
                    const active = p.id === platformId;
                    const color = brandColor(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => pickPlatform(p.id)}
                        aria-pressed={active}
                        title={`${p.name} · ${p.count} services`}
                        className={`dx-tile dx-reveal group relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1 py-3 sm:py-3.5 transition-all ${
                          active
                            ? 'bg-white dark:bg-white/[0.06] shadow-lg'
                            : 'border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-white/[0.03]'
                        } ${platformId && !active ? 'opacity-60' : ''}`}
                        style={{
                          ['--d' as any]: `${120 + i * 35}ms`,
                          ...(active ? { borderColor: color, boxShadow: `0 10px 24px -12px ${color}` } : {}),
                        }}
                      >
                        {active && (
                          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: color }}>
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                        <BrandTile id={p.id} size="sm" fallback={p.icon} />
                        <span className="w-full truncate px-0.5 text-center text-[10px] sm:text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">{p.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Category — appears after a platform is picked */}
            {platformId && (
            <div key={`cat-${platformId}`} className="dx-reveal">
              <StepLabel n={2} done={!!category} title="Choose Category" extra={`${platformCats.length} available`} />
              <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {platformCats.map((c, i) => {
                  const active = c.category === category;
                  return (
                    <button
                      key={c.category}
                      type="button"
                      onClick={() => setCategory(c.category)}
                      title={c.category}
                      className={`dx-reveal inline-flex max-w-[16rem] shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
                        active
                          ? 'border-brand dark:border-brand bg-brand dark:bg-brand text-white dark:text-white'
                          : 'border-zinc-200 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300'
                      }`}
                      style={{ ['--d' as any]: `${Math.min(i, 12) * 40}ms` }}
                    >
                      <Layers className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{shortCategory(c.category, platform.name)}</span>
                      <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20 dark:bg-black/10' : 'bg-zinc-100 dark:bg-white/[0.06]'}`}>{c.services}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* 3. Service — appears after a category is picked */}
            {category && (
            <div key={`svc-${category}`} className="dx-reveal relative z-20">
              <StepLabel n={3} done={!!service} title="Choose Service" extra={services ? `${services.length} available` : undefined} />
              {services === null ? (
                <span className="block h-[62px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
              ) : services.length === 0 ? (
                <p className="py-4 text-center text-sm text-zinc-500">No services in this category yet.</p>
              ) : (
                <ServiceDropdown
                  services={services}
                  selectedSku={serviceSku}
                  onSelect={pickService}
                  favorites={favorites}
                  formatPrice={formatNaira}
                  placeholder={`Choose from ${services.length} service${services.length === 1 ? '' : 's'}`}
                />
              )}
            </div>
            )}

            {/* 4–5 + total — appear after a service is picked */}
            {service && (
            <div key={`order-${service.sku}`} className="dx-reveal space-y-7">
            {/* 4. URL */}
            <div>
              <StepLabel n={4} done={urlOk} title="Enter URL" />
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onBlur={() => setUrlTouched(true)}
                  placeholder={`Enter your post/profile URL… e.g. ${platform.example}`}
                  className={`${field} py-3.5 pl-11 pr-11`}
                />
                {urlOk && <Check className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />}
              </div>
              {urlTouched && url && !urlOk && <p className="mt-2 text-xs font-medium text-rose-500">That doesn’t look like a valid link.</p>}
              {urlOk && !urlDomainOk && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> This isn’t a {platform.name} link — double-check before ordering.
                </p>
              )}
            </div>

            {/* 5. Quantity */}
            <div>
              <StepLabel
                n={5}
                done={qtyOk}
                title="Set Quantity"
                extra={service ? `Min ${service.min.toLocaleString()} – Max ${service.max.toLocaleString()}` : undefined}
              />
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => stepQty(-1)}
                  disabled={!service}
                  aria-label="Decrease quantity"
                  className="flex w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-200 active:scale-90 transition-all disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={service?.min}
                  max={service?.max}
                  value={Number.isNaN(quantity) ? '' : quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value, 10))}
                  onBlur={() => service && setQuantity((q) => Math.min(Math.max(Number.isNaN(q) ? service.min : q, service.min), service.max))}
                  className={`${field} py-3.5 text-center text-base font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
                />
                <button
                  type="button"
                  onClick={() => stepQty(1)}
                  disabled={!service}
                  aria-label="Increase quantity"
                  className="flex w-12 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-200 active:scale-90 transition-all disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {quickPicks.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setQuantity(v)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all active:scale-95 ${
                      quantity === v ? 'bg-brand dark:bg-brand text-white dark:text-white' : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {v >= 1000 ? `${v / 1000}k` : v}
                  </button>
                ))}
              </div>
              {service && !qtyOk && !Number.isNaN(quantity) && (
                <p className="mt-2 text-xs font-medium text-rose-500">
                  Quantity must be between {service.min.toLocaleString()} and {service.max.toLocaleString()}.
                </p>
              )}
            </div>

            {/* Details */}
            {service && (
              <div className="rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-100 dark:border-white/[0.05] p-4 sm:p-5">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                  {[
                    ['Rate', `${formatNaira(service.rate)} per 1000`],
                    ['Category', shortCategory(category || '', platform.name)],
                    ['Minimum', service.min.toLocaleString()],
                    ['Maximum', service.max.toLocaleString()],
                    ['Refund', 'Auto for undelivered'],
                  ].map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="text-zinc-500 dark:text-zinc-400">{k}</dt>
                      <dd className="truncate text-right sm:text-left font-semibold text-zinc-900 dark:text-white" title={v}>{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <button
                  type="button"
                  onClick={toggleFav}
                  className="mx-auto mt-4 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 transition-colors"
                >
                  <Star className={`h-4 w-4 transition-transform duration-300 ${isFav ? 'scale-110 fill-zinc-900 text-zinc-900 dark:fill-white dark:text-white' : ''}`} />
                  {isFav ? 'Saved to Favorites' : 'Save to Favorites'}
                </button>
              </div>
            )}

            {/* Total + CTA */}
            <div className="flex flex-col gap-4 border-t border-zinc-100 dark:border-white/[0.06] pt-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Total charge</p>
                <p className="mt-1 truncate text-[clamp(1.75rem,7vw,2.5rem)] leading-none font-extrabold tabular-nums text-zinc-900 dark:text-white">
                  {formatNaira(animTotal)}
                </p>
                <p className="mt-1.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {service ? `${qtyOk ? `${quantity.toLocaleString()} × ` : ''}${service.name}` : 'Choose a service'}
                </p>
              </div>
              {(
                <button
                  type="button"
                  disabled={!canOrder}
                  onClick={() => {
                    setSubmitMsg(null);
                    // not enough money: tell them first, then send them to Add Funds
                    if (insufficient) return setNsfOpen(true);
                    setConfirmOpen(true);
                  }}
                  className="dx-btn-glow group inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:[animation:none]"
                >
                  Place Order
                  <ArrowRight className="h-4 w-4 transition-transform" />
                </button>
              )}
            </div>
            </div>
            )}

            {/* Hint for the next step while the form is still collapsed */}
            {!service && categories !== null && platforms.length > 0 && (
              <p className="flex items-center gap-2 rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 p-4 text-xs text-zinc-500 dark:text-zinc-400">
                <Info className="h-4 w-4 shrink-0" />
                {!platformId
                  ? 'Select a platform above to see its categories.'
                  : !category
                  ? 'Choose a category to see the available services.'
                  : 'Pick a service to enter your link and quantity.'}
              </p>
            )}
          </div>
        </section>


        {/* ============ PLATFORM NOTICE — beside the form on desktop, right under it on phones ============ */}
        <NoticeCard platform={INSTAGRAM_META} className="dx-reveal lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1" />

        {/* ============ GUIDES ============ */}
        <section className={`${card} dx-reveal space-y-5 p-4 sm:p-7 lg:col-start-1 lg:row-start-2`} style={{ ['--d' as any]: '240ms' }}>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900/[0.06] dark:bg-white/10 text-zinc-900 dark:text-white">
              <Info className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-bold text-zinc-900 dark:text-white">How to Place an Order</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Follow these simple steps to boost your social media</p>
            </div>
          </div>

          <ol className="relative space-y-3">
            <span className="absolute bottom-6 left-[1.4rem] top-6 w-px bg-gradient-to-b from-brand via-brand-200 to-transparent dark:from-brand dark:via-white/15" />
            {[
              ['Select your platform', 'Choose Instagram, TikTok, YouTube, or any other platform you want to boost.'],
              ['Pick a category & service', 'Browse categories like Followers, Likes or Views and select the service that fits your needs.'],
              ['Paste your link & quantity', 'Use the full public URL of your profile or post and choose how many you want.'],
              ['Review & place order', 'Check the total charge and click “Place Order”. Delivery starts automatically.'],
            ].map(([t, d], i) => (
              <li key={t} className="dx-tile relative flex items-start gap-3 rounded-2xl border border-zinc-100 dark:border-white/[0.05] bg-zinc-50/70 dark:bg-white/[0.02] p-3 sm:p-4">
                <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full dx-accent text-xs font-bold">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">{t}</p>
                  <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-dashed border-zinc-900/20 dark:border-white/20 p-4 sm:p-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
                <AlertTriangle className="h-4 w-4" /> Use the Correct Link!
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                <li>Your account/post must be <b className="text-zinc-900 dark:text-white">public</b>, not private</li>
                <li>Copy the full URL directly from your browser or app</li>
                <li>For profile services, use your profile URL</li>
                <li>For post services, use the specific post URL</li>
                <li>Wrong links can’t be refunded once the order starts</li>
              </ul>
            </div>
            <div className="dx-silver rounded-2xl p-4 sm:p-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold">
                <Lightbulb className="h-4 w-4" /> Pro Tips
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed opacity-80">
                <li>Start with smaller orders to test the quality</li>
                <li>Spread large orders across days for natural growth</li>
                <li>Cancelled or partly delivered orders are refunded automatically</li>
                <li>Track delivery in My Orders</li>
              </ul>
            </div>
          </div>
        </section>

      </div>

      {/* ============ CONFIRM SHEET ============ */}
      <Modal open={confirmOpen && !!service} onClose={() => setConfirmOpen(false)} dismissible={!submitting} srTitle="Confirm your boost" zIndex={70} className="bg-white dark:bg-[#111113]">
        {service && (
          <>
            <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15 sm:hidden" />
            <div className="flex items-center gap-3 pr-8">
              <BrandTile id={platform.id} size="lg" fallback={PlatformIcon} />
              <div className="min-w-0">
                <h3 className="font-bold text-zinc-900 dark:text-white">Confirm your boost</h3>
                <p className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{service.name}</p>
              </div>
            </div>

            <dl className="mt-5 space-y-2.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] p-4 text-sm">
              {[
                ['Link', url],
                ['Quantity', quantity.toLocaleString()],
                ['Rate', `${formatNaira(service.rate)} / 1k`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-500 dark:text-zinc-400">{k}</dt>
                  <dd className="min-w-0 truncate font-semibold text-zinc-900 dark:text-white">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 border-t border-zinc-200 dark:border-white/[0.06] pt-2.5">
                <dt className="font-semibold text-zinc-900 dark:text-white">Total</dt>
                <dd className="text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(total)}</dd>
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

            {orderDone ? (
              <Link
                to="/dashboard/orders"
                className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95"
              >
                <Package className="h-4 w-4" /> Track in My Orders
              </Link>
            ) : (
              <button
                type="button"
                onClick={submitOrder}
                disabled={submitting}
                className="dx-btn-glow mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                {submitting ? 'Placing order…' : `Pay ${formatNaira(total)}`}
              </button>
            )}
          </>
        )}
      </Modal>

      <p className="sr-only" aria-live="polite">
        {platform.name} selected. Total {formatNaira(total)}.
      </p>
      <InsufficientFundsModal open={nsfOpen} onClose={() => setNsfOpen(false)} balance={balance} total={total} />
    </div>
  );
};

export default BoostAccount;
