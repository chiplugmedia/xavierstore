import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Eye,
  Fingerprint,
  Gift,
  Lightbulb,
  MessageSquareText,
  PlaneTakeoff,
  Plus,
  QrCode,
  ShieldCheck,
  Smartphone,
  Tv,
  TrendingUp,
  Wifi,
  Zap,
} from 'lucide-react';
import { BrandLogo, setPageTitle } from '../../components/brand/BrandLogo';
import { BrandIcon } from '../../data/socialBrands';
import { useAuth } from '../../context/AuthContext';

/* ------------------------------------------------------------------ */
/* App welcome: the onboarding the installed app shows before login.    */
/* 5 swipeable story screens with live mini-UI art, then sign in /      */
/* create account. Brand: black / white / silver, no hover, no blur.    */
/* ------------------------------------------------------------------ */

const SEEN_KEY = 'logtek_onboarded';

const float = (delay = 0, y = 8) => ({
  animate: { y: [0, -y, 0] },
  transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const, delay },
});

const pop = (delay: number) => ({
  initial: { opacity: 0, y: 18, scale: 0.92 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: 'spring' as const, stiffness: 260, damping: 22, delay },
});

/** Glass-free "card" surface used in the illustrations. */
const card =
  'rounded-2xl border border-zinc-200 bg-white text-[#09090B] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.35)] dark:border-white/10 dark:bg-[#141417] dark:text-white dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.9)]';

/* ---------- counting number ---------- */
const CountUp: React.FC<{ to: number; from?: number; prefix?: string; suffix?: string; ms?: number; decimals?: number }> = ({
  to,
  from = 0,
  prefix = '',
  suffix = '',
  ms = 1600,
  decimals = 0,
}) => {
  const [v, setV] = useState(from);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, from, ms]);
  return (
    <>
      {prefix}
      {v.toLocaleString('en-NG', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Illustrations                                                        */
/* ------------------------------------------------------------------ */

const ArtBoost: React.FC = () => (
  <div className="relative h-full w-full">
    {/* orbit rings */}
    <div className="absolute left-1/2 top-1/2 h-[17rem] w-[17rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-zinc-300 dark:border-white/10" />
    <motion.div
      className="absolute left-1/2 top-1/2 h-[17rem] w-[17rem] -translate-x-1/2 -translate-y-1/2"
      animate={{ rotate: 360 }}
      transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
    >
      {(['tiktok', 'instagram', 'youtube', 'x'] as const).map((id, i) => {
        const a = (i / 4) * Math.PI * 2 - Math.PI / 4;
        return (
          <motion.span
            key={id}
            className="absolute"
            style={{ left: `calc(50% + ${Math.cos(a) * 8.5}rem - 1.25rem)`, top: `calc(50% + ${Math.sin(a) * 8.5}rem - 1.25rem)` }}
            animate={{ rotate: -360 }}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          >
            <BrandIcon id={id} size="md" className="rounded-xl" />
          </motion.span>
        );
      })}
    </motion.div>

    {/* profile card */}
    <motion.div {...pop(0.1)} className="absolute left-1/2 top-1/2 w-52 -translate-x-1/2 -translate-y-1/2">
      <motion.div {...float(0)} className={`${card} p-4`}>
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-400 text-sm font-black text-[#09090B]">A</span>
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[13px] font-bold">
              @ada_grows <BadgeCheck className="h-3.5 w-3.5 text-brand" />
            </p>
            <p className="text-[10px] text-zinc-500">Creator</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1 text-center">
          {[
            ['Posts', <>148</>],
            ['Followers', <CountUp key="f" from={1.2} to={12.4} decimals={1} suffix="k" ms={2200} />],
            ['Likes', <CountUp key="l" from={8} to={96} suffix="k" ms={2200} />],
          ].map(([k, v]) => (
            <div key={k as string}>
              <p className="text-sm font-extrabold tabular-nums">{v}</p>
              <p className="text-[9px] uppercase tracking-wider text-zinc-400">{k}</p>
            </div>
          ))}
        </div>
        {/* mini chart */}
        <svg viewBox="0 0 160 40" className="mt-3 h-10 w-full">
          <motion.path
            d="M0 36 C 20 34, 30 30, 45 28 S 70 22, 85 18 S 115 12, 130 8 S 150 4, 160 2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, ease: 'easeOut', delay: 0.3 }}
          />
        </svg>
      </motion.div>
    </motion.div>

    {/* toast */}
    <motion.div {...pop(0.9)} className="absolute right-3 top-[14%]">
      <motion.div {...float(1, 6)} className="flex items-center gap-2 rounded-full bg-brand py-1.5 pl-1.5 pr-3 text-[11px] font-bold text-white shadow-lg dark:bg-brand dark:text-white">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
          <TrendingUp className="h-3.5 w-3.5" />
        </span>
        +1,000 followers
      </motion.div>
    </motion.div>
    <motion.div {...pop(1.2)} className="absolute bottom-[12%] left-3">
      <motion.div {...float(2, 6)} className={`${card} flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[11px] font-bold`}>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/10">
          <Zap className="h-3.5 w-3.5" />
        </span>
        Started in 2 min
      </motion.div>
    </motion.div>
  </div>
);

const ArtShop: React.FC = () => (
  <div className="relative h-full w-full">
    {/* accounts stack */}
    <motion.div {...pop(0.1)} className="absolute left-4 top-[12%] w-48 rotate-[-6deg]">
      <motion.div {...float(0.4)} className={`${card} p-3.5`}>
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">Ready accounts</p>
        {(
          [
            ['instagram', 'Instagram · 5k', '₦9,500'],
            ['tiktok', 'TikTok · 10k', '₦14,000'],
            ['facebook', 'Facebook · aged', '₦4,200'],
          ] as const
        ).map(([id, name, price], i) => (
          <motion.div key={id} {...pop(0.35 + i * 0.15)} className="mt-2.5 flex items-center gap-2">
            <BrandIcon id={id} size="sm" className="rounded-lg" />
            <span className="flex-1 truncate text-[11px] font-semibold">{name}</span>
            <span className="text-[11px] font-extrabold tabular-nums">{price}</span>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>

    {/* phone with SMS code */}
    <motion.div {...pop(0.45)} className="absolute bottom-[6%] right-4 w-44 rotate-[5deg]">
      <motion.div {...float(1.2)} className="rounded-[1.75rem] border-[5px] border-[#09090B] bg-[#09090B] shadow-[0_24px_50px_-16px_rgba(0,0,0,0.6)] dark:border-zinc-700">
        <div className="rounded-[1.4rem] bg-white p-3 dark:bg-[#141417]">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15" />
          <div className="flex items-center gap-2">
            <BrandIcon id="whatsapp" size="sm" className="rounded-lg" />
            <div>
              <p className="text-[11px] font-bold text-[#09090B] dark:text-white">+1 (415) 555‑0142</p>
              <p className="text-[9px] text-zinc-400">United States</p>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3 }}
            className="mt-3 rounded-xl bg-zinc-100 p-2.5 dark:bg-white/[0.06]"
          >
            <p className="flex items-center gap-1 text-[9px] font-semibold text-zinc-500">
              <MessageSquareText className="h-3 w-3" /> SMS code
            </p>
            <p className="mt-0.5 font-mono text-lg font-black tracking-[0.2em] text-[#09090B] dark:text-white">482 913</p>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>

    <motion.div {...pop(1.6)} className="absolute left-8 bottom-[16%]">
      <div className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg">
        <Check className="h-3.5 w-3.5" /> Code received
      </div>
    </motion.div>
  </div>
);

const NETWORKS = [
  { name: 'MTN', bg: '#FFCC00', fg: '#09090B' },
  { name: 'Airtel', bg: '#E40000', fg: '#fff' },
  { name: 'Glo', bg: '#2E9E3F', fg: '#fff' },
  { name: '9mobile', bg: '#006B3E', fg: '#fff' },
];

const ArtBills: React.FC = () => (
  <div className="relative h-full w-full">
    <motion.div {...pop(0.1)} className="absolute left-1/2 top-[8%] w-60 -translate-x-1/2">
      <motion.div {...float(0)} className={`${card} p-4`}>
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">Buy airtime</p>
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          {NETWORKS.map((n, i) => (
            <motion.div key={n.name} {...pop(0.3 + i * 0.1)} className="flex flex-col items-center gap-1">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full text-[10px] font-black ${i === 0 ? 'ring-2 ring-brand ring-offset-2 ring-offset-white dark:ring-brand dark:ring-offset-[#141417]' : ''}`}
                style={{ background: n.bg, color: n.fg }}
              >
                {n.name.slice(0, 3)}
              </span>
              <span className="text-[9px] font-semibold text-zinc-500">{n.name}</span>
            </motion.div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-zinc-100 px-3 py-2 dark:bg-white/[0.06]">
          <span className="text-[11px] text-zinc-500">0803 *** 4521</span>
          <span className="text-sm font-extrabold tabular-nums">₦1,000</span>
        </div>
      </motion.div>
    </motion.div>

    {/* bill types */}
    {[
      { icon: Wifi, label: 'Data', cls: 'left-3 top-[58%]', d: 0.8 },
      { icon: Lightbulb, label: 'Power', cls: 'left-1/2 -translate-x-1/2 top-[70%]', d: 0.95 },
      { icon: Tv, label: 'TV', cls: 'right-3 top-[58%]', d: 1.1 },
    ].map(({ icon: Icon, label, cls, d }) => (
      <motion.div key={label} {...pop(d)} className={`absolute ${cls}`}>
        <motion.div {...float(d, 5)} className={`${card} flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[11px] font-bold`}>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white dark:bg-brand dark:text-white">
            <Icon className="h-3.5 w-3.5" />
          </span>
          {label}
        </motion.div>
      </motion.div>
    ))}

    <motion.div {...pop(1.5)} className="absolute right-4 top-[40%]">
      <div className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg">
        <Check className="h-3.5 w-3.5" /> Delivered
      </div>
    </motion.div>
  </div>
);

const ArtWallet: React.FC = () => (
  <div className="relative h-full w-full">
    {/* wallet card */}
    <motion.div {...pop(0.1)} className="absolute left-1/2 top-[10%] w-64 -translate-x-1/2">
      <motion.div
        {...float(0)}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-400 via-brand to-brand-700 p-5 text-white shadow-[0_24px_50px_-16px_rgba(37,99,235,0.55)] ring-1 ring-white/10"
      >
        <motion.span
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent"
          animate={{ x: ['0%', '400%'] }}
          transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
        />
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">Wallet balance</span>
          <Eye className="h-4 w-4 text-zinc-400" />
        </div>
        <p className="mt-2 text-[1.7rem] font-black tabular-nums tracking-tight">
          <CountUp prefix="₦" to={25000} decimals={2} ms={1800} />
        </p>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#09090B]">
            <Plus className="h-3 w-3" /> Add funds
          </span>
          <span className="text-[10px] font-semibold text-zinc-400">Wema · 72•• •••• 18</span>
        </div>
      </motion.div>
    </motion.div>

    {/* PIN */}
    <motion.div {...pop(0.6)} className="absolute bottom-[10%] left-4">
      <motion.div {...float(0.8, 6)} className={`${card} p-3`}>
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">Transaction PIN</p>
        <div className="mt-2 flex gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.9 + i * 0.18, type: 'spring', stiffness: 400, damping: 18 }}
              className="flex h-8 w-7 items-center justify-center rounded-lg bg-zinc-100 dark:bg-white/[0.06]"
            >
              <span className="h-2 w-2 rounded-full bg-brand dark:bg-brand" />
            </motion.span>
          ))}
        </div>
      </motion.div>
    </motion.div>

    {/* fingerprint */}
    <motion.div {...pop(0.9)} className="absolute bottom-[12%] right-6">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <motion.span
          className="absolute inset-0 rounded-full border-2 border-zinc-400/60"
          animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
        />
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-lg dark:bg-brand dark:text-white">
          <Fingerprint className="h-8 w-8" />
        </span>
      </div>
    </motion.div>
  </div>
);

/* eSIM (live) + Sending of Gifts and Flight Tickets (coming soon) */
const ArtMore: React.FC = () => (
  <div className="relative h-full w-full">
    {/* eSIM card */}
    <motion.div {...pop(0.1)} className="absolute left-1/2 top-[6%] w-60 -translate-x-1/2">
      <motion.div {...float(0)} className={`${card} p-4`}>
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-400">eSIM data plan</p>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">Active</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <QrCode className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-extrabold tabular-nums">10 GB</p>
            <p className="text-[11px] text-zinc-500">Scan to install · 30 days</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
          <motion.span
            className="block h-full rounded-full bg-brand"
            initial={{ width: '0%' }}
            animate={{ width: '72%' }}
            transition={{ delay: 0.6, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </motion.div>
    </motion.div>

    {/* coming soon: gifts + flights */}
    {[
      { icon: Gift, title: 'Sending of Gifts', sub: 'To friends & family', cls: 'left-3 top-[50%]', d: 0.7 },
      { icon: PlaneTakeoff, title: 'Flight Tickets', sub: 'Lagos → Abuja', cls: 'right-3 top-[74%]', d: 0.9 },
    ].map(({ icon: Icon, title, sub, cls, d }) => (
      <motion.div key={title} {...pop(d)} className={`absolute ${cls}`}>
        <motion.div {...float(d, 6)} className={`${card} flex items-center gap-2.5 py-2.5 pl-2.5 pr-3.5`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <Icon className="h-4 w-4" />
          </span>
          <span>
            <span className="flex items-center gap-1.5 text-[12px] font-bold">
              {title}
              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[8px] font-bold uppercase text-amber-600 dark:text-amber-400">Soon</span>
            </span>
            <span className="block text-[10px] text-zinc-500">{sub}</span>
          </span>
        </motion.div>
      </motion.div>
    ))}
  </div>
);

/* ------------------------------------------------------------------ */

const SLIDES = [
  {
    key: 'boost',
    tag: 'Boost',
    title: <>Grow on every<br />platform.</>,
    body: 'Real likes, views and followers for TikTok, Instagram, YouTube, X and more. Most orders start in minutes.',
    Art: ArtBoost,
  },
  {
    key: 'shop',
    tag: 'Accounts & numbers',
    title: <>Ready accounts.<br />Instant codes.</>,
    body: 'Buy ready-made social accounts, or a number from 100+ countries to verify WhatsApp, Telegram and more.',
    Art: ArtShop,
  },
  {
    key: 'bills',
    tag: 'Pay bills',
    title: <>Airtime to power,<br />all in one place.</>,
    body: 'Top up airtime and data, pay DSTV, GOtv and electricity, and buy WAEC pins in a few taps.',
    Art: ArtBills,
  },
  {
    key: 'more',
    tag: 'More services',
    title: <>eSIM, gifts<br />and flights.</>,
    body: 'Get mobile data on an eSIM in minutes. Sending of gifts and flight tickets are coming soon, all paid from the same wallet.',
    Art: ArtMore,
  },
  {
    key: 'wallet',
    tag: 'Your wallet',
    title: <>Fund once.<br />Spend safely.</>,
    body: 'Your own account number for instant top-ups, protected by a transaction PIN and your fingerprint.',
    Art: ArtWallet,
  },
] as const;

/* ------------------------------------------------------------------ */

export const AppHome: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const seen = (() => {
    try {
      return localStorage.getItem(SEEN_KEY) === '1';
    } catch {
      return false;
    }
  })();

  // Returning visitors skip the stories and land on the welcome screen.
  const [i, setI] = useState<number>(seen ? SLIDES.length : 0);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    setPageTitle('Welcome');
  }, []);

  if (!isLoading && isAuthenticated) return <Navigate to="/dashboard" replace />;

  const last = SLIDES.length; // index of the final welcome screen
  const go = (n: number) => {
    const next = Math.max(0, Math.min(last, n));
    setDir(next > i ? 1 : -1);
    setI(next);
    if (next === last) {
      try {
        localStorage.setItem(SEEN_KEY, '1');
      } catch {}
    }
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -50 || info.velocity.x < -400) go(i + 1);
    else if (info.offset.x > 50 || info.velocity.x > 400) go(i - 1);
  };

  const slide = i < last ? SLIDES[i] : null;

  return (
    <div className="relative flex min-h-[100dvh] w-full justify-center overflow-hidden bg-[#FAFAFA] text-[#09090B] selection:bg-brand dark:bg-[#09090B] dark:text-white">
      {/* backdrop: silver glow + dot grid */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(161,161,170,0.35)_0%,rgba(161,161,170,0)_65%)] dark:bg-[radial-gradient(circle,rgba(228,228,231,0.12)_0%,rgba(228,228,231,0)_65%)]" />
        <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(0,0,0,0.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_60%)] dark:[background-image:radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)]" />
      </div>

      <div className="relative flex min-h-[100dvh] w-full max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
        {/* top bar */}
        <div className="flex h-11 items-center justify-between">
          <BrandLogo imgClassName="h-7" wordmarkSize="text-lg" />
          {slide ? (
            <button type="button" onClick={() => go(last)} className="rounded-full px-3 py-1.5 text-xs font-bold text-zinc-500 active:scale-95 dark:text-zinc-400">
              Skip
            </button>
          ) : (
            <span className="flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[10px] font-bold text-zinc-500 dark:border-white/10 dark:text-zinc-400">
              <ShieldCheck className="h-3 w-3" /> Secure
            </span>
          )}
        </div>

        {/* story progress */}
        <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${SLIDES.length}, minmax(0, 1fr))` }}>
          {SLIDES.map((s, n) => (
            <button key={s.key} type="button" onClick={() => go(n)} aria-label={`Go to ${s.tag}`} className="h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
              <motion.span
                className="block h-full rounded-full bg-brand dark:bg-brand"
                initial={false}
                animate={{ width: n < i || (n === i && slide) ? '100%' : '0%' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" custom={dir} initial={false}>
          {slide ? (
            <motion.div
              key={slide.key}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: d * 60 }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => ({ opacity: 0, x: d * -60 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={onDragEnd}
              className="flex flex-1 touch-pan-y flex-col"
            >
              {/* art */}
              <div className="relative my-4 min-h-[19rem] flex-1">
                <slide.Art />
              </div>

              {/* copy */}
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand dark:bg-brand" />
                  {String(i + 1).padStart(2, '0')} · {slide.tag}
                </span>
                <h1 className="mt-3 text-[2.15rem] font-extrabold leading-[1.05] tracking-tight">{slide.title}</h1>
                <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{slide.body}</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="flex flex-1 flex-col"
            >
              {/* hero mark */}
              <div className="relative my-6 flex flex-1 items-center justify-center">
                {[0, 1, 2].map((r) => (
                  <motion.span
                    key={r}
                    className="absolute rounded-full border border-zinc-300 dark:border-white/10"
                    style={{ width: `${10 + r * 5}rem`, height: `${10 + r * 5}rem` }}
                    animate={{ scale: [1, 1.04, 1], opacity: [0.9, 0.5, 0.9] }}
                    transition={{ duration: 4, repeat: Infinity, delay: r * 0.5, ease: 'easeInOut' }}
                  />
                ))}
                <motion.div {...pop(0.1)} className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] bg-brand shadow-[0_24px_50px_-14px_rgba(0,0,0,0.6)] ring-1 ring-white/10 dark:bg-brand">
                  <img src="/brand/xavierstore-mark-dark-192.png" alt="Xavierstore" className="h-16 w-16 object-contain dark:hidden" />
                  <img src="/brand/xavierstore-mark-light-192.png" alt="Xavierstore" className="hidden h-16 w-16 object-contain dark:block" />
                </motion.div>
                {(['tiktok', 'instagram', 'whatsapp', 'youtube'] as const).map((id, n) => {
                  const pos = ['left-2 top-[18%]', 'right-3 top-[12%]', 'left-6 bottom-[14%]', 'right-2 bottom-[20%]'][n];
                  return (
                    <motion.span key={id} {...pop(0.3 + n * 0.12)} className={`absolute ${pos}`}>
                      <motion.span {...float(n * 0.6, 7)} className="block">
                        <BrandIcon id={id} size="md" className="rounded-xl" />
                      </motion.span>
                    </motion.span>
                  );
                })}
                <motion.span {...pop(0.8)} className="absolute left-1/2 top-[4%] -translate-x-1/2">
                  <span className={`${card} flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold`}>
                    <Smartphone className="h-3.5 w-3.5" /> Boost · Accounts · Numbers · Bills · eSIM
                  </span>
                </motion.span>
              </div>

              <div className="text-center">
                <h1 className="text-[2.15rem] font-extrabold leading-[1.05] tracking-tight">
                  Everything you need
                  <br />
                  to trend.
                </h1>
                <p className="mx-auto mt-3 max-w-xs text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Create a free account in under a minute, or sign in to pick up where you left off.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* bottom actions */}
        <div className="mt-7">
          {slide ? (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => go(i - 1)}
                disabled={i === 0}
                className="rounded-full px-1 py-2 text-sm font-bold text-zinc-500 active:scale-95 disabled:opacity-0 dark:text-zinc-400"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => go(i + 1)}
                aria-label="Next"
                className="relative flex h-16 w-16 items-center justify-center rounded-full active:scale-95"
              >
                {/* progress ring */}
                <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
                  <circle cx="32" cy="32" r="30" fill="none" strokeWidth="2.5" className="stroke-zinc-200 dark:stroke-white/10" />
                  <motion.circle
                    cx="32"
                    cy="32"
                    r="30"
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="stroke-[#09090B] dark:stroke-white"
                    strokeDasharray={2 * Math.PI * 30}
                    initial={false}
                    animate={{ strokeDashoffset: 2 * Math.PI * 30 * (1 - (i + 1) / SLIDES.length) }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-lg dark:bg-brand dark:text-white">
                  <ArrowRight className="h-5 w-5" />
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <motion.button
                {...pop(0.2)}
                type="button"
                onClick={() => navigate('/register')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.6)] active:scale-[0.98] dark:bg-brand dark:text-white"
              >
                Create free account <ArrowRight className="h-4 w-4" />
              </motion.button>
              <motion.button
                {...pop(0.3)}
                type="button"
                onClick={() => navigate('/login')}
                className="w-full rounded-2xl border border-zinc-300 bg-white py-4 text-[15px] font-bold active:scale-[0.98] dark:border-white/15 dark:bg-white/[0.03]"
              >
                I already have an account
              </motion.button>
              <button type="button" onClick={() => go(0)} className="mx-auto block pt-1 text-xs font-semibold text-zinc-500 active:scale-95 dark:text-zinc-400">
                Take the tour again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppHome;
