import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { shopService, numberService } from '../../services/api';
import { BrandIcon, type BrandId } from '../../data/socialBrands';
import { PageHeader, cardCls, formatNaira } from '../../components/dashboard/ServiceKit';
import { useCountUp } from '../../hooks/useCountUp';
import {
  Package,
  Rocket,
  ShoppingBag,
  Smartphone,
  Receipt,
  LayoutGrid,
  Search,
  X,
  Copy,
  Check,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
  Link2,
  KeyRound,
  MessageSquareText,
  Headphones,
  ChevronRight,
  CircleDot,
  Eye,
  EyeOff,
  Repeat2,
  SearchX,
  AlertTriangle,
  Ban,
  Cpu,
  PlaneTakeoff,
  Gift,
  BadgeCheck,
  AudioLines,
  Mail,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Orders come from /api/shop/orders: every service in one list.       */
/* ------------------------------------------------------------------ */

type Kind = 'boost' | 'account' | 'number' | 'bill' | 'esim' | 'flight' | 'gift' | 'verify' | 'voice';
type Status = 'pending' | 'processing' | 'completed' | 'partial' | 'cancelled' | 'refunded' | 'review';

interface Provider { short: string; bg: string; fg: string }

interface Order {
  id: string; // public ref, e.g. NUM-000012
  dbId: number;
  kind: Kind;
  title: string;
  brand?: BrandId;
  provider?: Provider;
  amount: number;
  refundAmount: number;
  status: Status;
  rawStatus: string;
  createdAt: string; // ISO
  // kind-specific details
  link?: string;
  quantity?: number;
  delivered?: number;
  startCount?: number;
  credentials?: string[];
  phone?: string;
  smsCode?: string;
  expiresAt?: string | null;
  recipient?: string;
  token?: string;
  pins?: string[];
  logo?: string | null;
  customerName?: string | null;
  // eSIM, flights, gifts, verification, voice notes
  details?: { label: string; value: string }[];
  note?: string;
  deliveredTo?: string;
  /** numbers bought through 5sim are cancelled through their own API */
  source?: 'fsnum' | 'store';
}

const BRAND_RULES: [BrandId, RegExp][] = [
  ['instagram', /instagram|\big\b/i],
  ['tiktok', /tik\s?tok/i],
  ['facebook', /facebook|\bfb\b/i],
  ['youtube', /you\s?tube/i],
  ['x', /twitter|\(x\)/i],
  ['telegram', /telegram/i],
  ['spotify', /spotify/i],
  ['linkedin', /linked\s?in/i],
  ['twitch', /twitch/i],
  ['snapchat', /snapchat/i],
  ['whatsapp', /whats\s?app/i],
  ['gmail', /gmail|google/i],
];
const brandOf = (text: string): BrandId | undefined => BRAND_RULES.find(([, re]) => re.test(text))?.[0];

const KIND_PROVIDER: Record<Kind, Provider> = {
  boost: { short: 'BST', bg: '#18181b', fg: '#ffffff' },
  account: { short: 'ACC', bg: '#3f3f46', fg: '#ffffff' },
  number: { short: 'SMS', bg: '#52525b', fg: '#ffffff' },
  bill: { short: 'BILL', bg: '#71717a', fg: '#ffffff' },
  esim: { short: 'eSIM', bg: '#2563EB', fg: '#ffffff' },
  flight: { short: 'FLY', bg: '#1D4ED8', fg: '#ffffff' },
  gift: { short: 'GIFT', bg: '#3B82F6', fg: '#ffffff' },
  verify: { short: 'VER', bg: '#1E40AF', fg: '#ffffff' },
  voice: { short: 'VOX', bg: '#1E3A8A', fg: '#ffffff' },
};
const EXTRA_KIND: Record<string, Kind> = { esim: 'esim', flight: 'flight', gift: 'gift', verify: 'verify', voice: 'voice' };

const mapStatus = (s: string, refunded: number): Status => {
  switch (s) {
    case 'processing':
    case 'waiting':
    case 'in progress':
    case 'in_progress':
      return 'processing';
    case 'pending':
      return 'pending';
    case 'completed':
      return 'completed';
    case 'partial':
      return 'partial';
    case 'review':
      return 'review';
    case 'failed':
    case 'refunded':
      return 'refunded';
    case 'cancelled':
      return 'cancelled';
    default:
      return refunded ? 'refunded' : 'pending';
  }
};

/* bill tile colours when WhogoPay has no logo (TV, WAEC…) */
const BILL_TILE: Record<string, Provider> = {
  DStv: { short: 'DStv', bg: '#0081c6', fg: '#ffffff' },
  GOtv: { short: 'GOtv', bg: '#5bb246', fg: '#ffffff' },
  StarTimes: { short: 'Star', bg: '#f7941d', fg: '#ffffff' },
  WAEC: { short: 'WAEC', bg: '#1d4f91', fg: '#ffffff' },
  MTN: { short: 'MTN', bg: '#ffcc00', fg: '#000000' },
  AIRTEL: { short: 'airtel', bg: '#e40000', fg: '#ffffff' },
  GLO: { short: 'glo', bg: '#50b848', fg: '#ffffff' },
  '9MOBILE': { short: '9m', bg: '#00a651', fg: '#ffffff' },
};

const fromApi = (o: any): Order => {
  if (o.product === 'vtu') {
    return {
      id: o.ref,
      dbId: o.id,
      kind: 'bill',
      title: o.title,
      provider: BILL_TILE[o.provider] || { short: String(o.provider || 'BILL').slice(0, 5), bg: '#18181b', fg: '#ffffff' },
      logo: o.logo || null,
      amount: Number(o.amount) || 0,
      refundAmount: Number(o.refundAmount) || 0,
      status: mapStatus(o.status, o.refunded ? 1 : 0),
      rawStatus: o.status,
      createdAt: o.createdAt,
      recipient: o.recipient || undefined,
      token: o.token || undefined,
      pins: o.pins || [],
      customerName: o.customerName,
    };
  }
  if (EXTRA_KIND[o.product]) {
    const k = EXTRA_KIND[o.product];
    return {
      id: o.ref,
      dbId: o.id,
      kind: k,
      title: o.title,
      provider: KIND_PROVIDER[k],
      amount: Number(o.amount) || 0,
      refundAmount: Number(o.refundAmount) || 0,
      status: mapStatus(o.status, o.refunded ? 1 : 0),
      rawStatus: o.status,
      createdAt: o.createdAt,
      quantity: o.quantity || undefined,
      expiresAt: o.expiresAt,
      details: o.details || [],
      note: o.note || '',
      deliveredTo: o.deliveredTo || '',
    };
  }
  const kind: Kind = o.product === 'smm' ? 'boost' : o.product === 'log' || o.product === 'store' ? 'account' : 'number';
  const brand = brandOf(`${o.title} ${o.service || ''}`);
  return {
    id: o.ref,
    dbId: o.id,
    kind,
    title: o.title,
    brand,
    provider: brand ? undefined : KIND_PROVIDER[kind],
    amount: Number(o.amount) || 0,
    refundAmount: Number(o.refundAmount) || 0,
    status: mapStatus(o.status, o.refundAmount),
    rawStatus: o.status,
    createdAt: o.createdAt,
    link: o.link || undefined,
    quantity: o.quantity || undefined,
    delivered: o.delivered ?? undefined,
    startCount: o.startCount ?? undefined,
    credentials: o.credentials || [],
    phone: o.phone ? `+${String(o.phone).replace(/^\+/, '')}` : undefined,
    smsCode: o.code || undefined,
    expiresAt: o.expiresAt,
    source: o.product === 'fsnum' ? 'fsnum' : o.product === 'store' ? 'store' : undefined,
  };
};

const KINDS: { id: Kind | 'all'; label: string; icon: React.ElementType }[] = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'boost', label: 'Boost', icon: Rocket },
  { id: 'account', label: 'Accounts', icon: ShoppingBag },
  { id: 'number', label: 'Numbers', icon: Smartphone },
  { id: 'bill', label: 'Bills', icon: Receipt },
  { id: 'esim', label: 'eSIM', icon: Cpu },
  { id: 'flight', label: 'Flights', icon: PlaneTakeoff },
  { id: 'gift', label: 'Gifts', icon: Gift },
  { id: 'verify', label: 'Verification', icon: BadgeCheck },
  { id: 'voice', label: 'Voice Notes', icon: AudioLines },
];

const STATUS_META: Record<Status, { label: string; cls: string; icon: React.ElementType; live?: boolean }> = {
  pending: { label: 'Pending', cls: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:border-white/10', icon: Clock, live: true },
  processing: { label: 'Processing', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30', icon: Loader2, live: true },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30', icon: CheckCircle2 },
  partial: { label: 'Partial', cls: 'bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-white/[0.08] dark:text-zinc-200 dark:border-white/20', icon: CircleDot },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30', icon: XCircle },
  refunded: { label: 'Refunded', cls: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:border-white/10', icon: RotateCcw },
  review: { label: 'Under review', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30', icon: AlertTriangle },
};

const STATUS_FILTERS: (Status | 'all')[] = ['all', 'processing', 'pending', 'completed', 'partial', 'refunded', 'cancelled', 'review'];

const KIND_LABEL: Record<Kind, string> = {
  boost: 'Boost',
  account: 'Account',
  number: 'Number',
  bill: 'Bill',
  esim: 'eSIM',
  flight: 'Flight ticket',
  gift: 'Gift',
  verify: 'Verification',
  voice: 'Voice note',
};
const AGAIN: Record<Kind, string> = {
  boost: '/dashboard/boost',
  account: '/dashboard/buy-account',
  number: '/dashboard/buy-number',
  bill: '/dashboard/pay-bills',
  esim: '/dashboard/esim',
  flight: '/dashboard/flights',
  gift: '/dashboard/gifts',
  verify: '/dashboard/verification',
  voice: '/dashboard/voice-notes',
};
/** services fulfilled by our team: show "Waiting for approval" instead of "Processing" */
const MANUAL: Kind[] = ['esim', 'flight', 'gift'];

const relTime = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Yesterday' : `${d}d ago`;
};

const fullDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ------------------------------------------------------------------ */

const OrderIcon: React.FC<{ o: Order; size?: 'md' | 'lg' }> = ({ o, size = 'md' }) => {
  const [broken, setBroken] = useState(false);
  if (o.logo && !broken) {
    // bill provider's own logo (from WhogoPay)
    return (
      <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-black/5 ${size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl'}`}>
        <img src={o.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-contain p-1" />
      </span>
    );
  }
  if (o.brand) return <BrandIcon id={o.brand} size={size} />;
  const p = o.provider!;
  return (
    <span
      className={`flex shrink-0 items-center justify-center font-black uppercase tracking-tight shadow-sm ${size === 'lg' ? 'h-12 w-12 rounded-2xl text-xs' : 'h-10 w-10 rounded-xl text-[10px]'}`}
      style={{ background: p.bg, color: p.fg }}
    >
      {p.short}
    </span>
  );
};

const StatusBadge: React.FC<{ s: Status }> = ({ s }) => {
  const m = STATUS_META[s];
  const Icon = m.icon;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.cls}`}>
      {m.live ? (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      ) : (
        <Icon className="h-3 w-3" />
      )}
      {m.label}
    </span>
  );
};

const Progress: React.FC<{ o: Order; delay?: number }> = ({ o, delay = 0 }) => {
  if (o.kind !== 'boost' || !o.quantity) return null;
  const pct = Math.round(((o.delivered || 0) / o.quantity) * 100);
  const live = o.status === 'processing' || o.status === 'pending';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
        <span>{(o.delivered || 0).toLocaleString()} / {o.quantity.toLocaleString()} delivered</span>
        <span className="tabular-nums text-zinc-900 dark:text-white">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
        <div
          className={`dx-fill h-full rounded-full dx-accent ${live ? 'dx-stripes' : ''}`}
          style={{ width: `${Math.max(pct, live ? 4 : 0)}%`, ['--d' as any]: `${delay}ms` }}
        />
      </div>
    </div>
  );
};

/** Hook: true on large screens, where the detail panel sits beside the list */
const useIsDesktop = () => {
  const q = '(min-width: 1024px)';
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
};

/* ------------------------------------------------------------------ */

const OrderDetail: React.FC<{ o: Order; onClose?: () => void; onUpdated?: (o: Order) => void }> = ({ o, onClose, onUpdated }) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (o.kind !== 'number' || o.rawStatus !== 'waiting') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [o.kind, o.rawStatus]);

  useEffect(() => setActionErr(null), [o.id]);

  const secsLeft = o.expiresAt ? Math.max(0, Math.floor((new Date(o.expiresAt).getTime() - now) / 1000)) : null;
  const sinceBuy = Math.floor((now - new Date(o.createdAt).getTime()) / 1000);

  const cancelNumber = async () => {
    setCancelling(true);
    setActionErr(null);
    try {
      if (o.source === 'fsnum') {
        const res = await numberService.cancel(o.dbId);
        const u = res.data?.order;
        if (u) onUpdated?.(fromApi({ ...u, product: 'fsnum', refundAmount: u.status === 'refunded' ? u.amount : 0 }));
      } else {
        const res = await shopService.cancelNumber(o.dbId);
        if (res.data?.order) onUpdated?.(fromApi(res.data.order));
      }
    } catch (e: any) {
      setActionErr(e?.response?.data?.error || e.message);
    } finally {
      setCancelling(false);
    }
  };

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
  };

  const failed = o.status === 'cancelled' || o.status === 'refunded' || o.status === 'review';
  const steps = [
    { label: 'Order placed', done: true },
    {
      label: o.kind === 'number' ? 'Waiting for SMS' : o.kind === 'bill' ? 'Sending to provider' : MANUAL.includes(o.kind) ? 'Being handled by our team' : 'Processing',
      done: o.status !== 'pending',
    },
    {
      label: failed
        ? o.status === 'refunded'
          ? 'Refunded to wallet'
          : o.status === 'cancelled'
          ? 'Cancelled'
          : o.status === 'review'
          ? 'Being checked by support'
          : 'Cancelled'
        : o.status === 'partial'
        ? `Partially delivered · ${formatNaira(o.refundAmount)} refunded`
        : o.kind === 'esim' || o.kind === 'flight'
        ? 'Delivered to your email'
        : 'Completed',
      done: !['pending', 'processing'].includes(o.status),
      failed,
    },
  ];
  const activeStep = steps.findIndex((s) => !s.done);

  const CopyBtn: React.FC<{ k: string; text: string }> = ({ k, text }) => (
    <button type="button" onClick={() => copy(k, text)} aria-label="Copy" className="shrink-0 rounded-lg p-1.5 text-zinc-500 active:scale-90 dark:text-zinc-400">
      {copied === k ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
    </button>
  );

  return (
    <div key={o.id} className="dx-stagger space-y-5">
      {/* head */}
      <div className="flex items-start gap-3">
        <OrderIcon o={o} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">{KIND_LABEL[o.kind]} order</p>
          <h3 className="font-bold leading-snug text-zinc-900 dark:text-white">{o.title}</h3>
          <div className="mt-1.5"><StatusBadge s={o.status} /></div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-zinc-400 active:scale-90">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* amount */}
      <div className="dx-silver relative overflow-hidden rounded-2xl p-4">
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <div className="relative flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{o.status === 'refunded' ? 'Refunded' : o.refundAmount > 0 ? `Paid · ${formatNaira(o.refundAmount)} back` : 'Paid'}</p>
            <p className="text-2xl font-extrabold tabular-nums">{formatNaira(o.amount)}</p>
          </div>
          <p className="text-right text-[11px] opacity-70">{fullDate(o.createdAt)}</p>
        </div>
      </div>

      {/* timeline */}
      <ol className="relative space-y-4 pl-1">
        <span className="absolute bottom-3 left-[0.95rem] top-3 w-px bg-zinc-200 dark:bg-white/10" />
        {steps.map((s, i) => {
          const current = i === activeStep;
          return (
            <li key={s.label} className="relative flex items-center gap-3">
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  s.failed ? 'bg-rose-500 text-white' : s.done ? 'dx-accent' : current ? 'border-2 border-brand bg-white dark:border-brand dark:bg-[#111113]' : 'border border-zinc-300 bg-white text-zinc-400 dark:border-white/15 dark:bg-[#111113]'
                }`}
              >
                {current && <span className="dx-pulse-ring absolute inset-0 rounded-full" />}
                {s.failed ? <X className="h-3.5 w-3.5" /> : s.done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : current ? <span className="h-2 w-2 animate-pulse rounded-full bg-brand dark:bg-brand" /> : i + 1}
              </span>
              <span className={`text-sm ${s.done || current ? 'font-semibold text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>{s.label}</span>
              {i === 0 && <span className="ml-auto text-[11px] text-zinc-400">{relTime(o.createdAt)}</span>}
            </li>
          );
        })}
      </ol>

      {/* kind-specific */}
      {o.kind === 'boost' && (
        <div className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-white/[0.08]">
          <Progress o={o} />
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <dt className="text-zinc-500 dark:text-zinc-400">Start count</dt><dd className="text-right font-semibold text-zinc-900 dark:text-white">{o.startCount?.toLocaleString() ?? '—'}</dd>
            <dt className="text-zinc-500 dark:text-zinc-400">Remaining</dt><dd className="text-right font-semibold text-zinc-900 dark:text-white">{((o.quantity || 0) - (o.delivered || 0)).toLocaleString()}</dd>
          </dl>
          {o.link && (
            <div className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.04]">
              <Link2 className="h-4 w-4 shrink-0 text-zinc-400" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-700 dark:text-zinc-300">{o.link}</span>
              <CopyBtn k="link" text={o.link} />
            </div>
          )}
        </div>
      )}

      {o.kind === 'account' && (
        <div className="space-y-2 rounded-2xl border border-zinc-200 p-4 dark:border-white/[0.08]">
          <div className="mb-1 flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white"><KeyRound className="h-4 w-4" /> Login details</p>
            {!!o.credentials?.length && (
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide details' : 'Show details'} className="rounded-lg p-1.5 text-zinc-500 active:scale-90 dark:text-zinc-400">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            )}
          </div>
          {o.credentials && o.credentials.length > 0 ? (
            o.credentials.map((cred, i) => {
              const [login, ...rest] = cred.split('|');
              return (
                <div key={i} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.04]">
                  <span className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-zinc-900 dark:text-white">
                    {login}
                    {rest.length > 0 && <span className="text-zinc-500"> | {showPw ? rest.join('|') : '••••••••'}</span>}
                  </span>
                  <CopyBtn k={`c${i}`} text={cred} />
                </div>
              );
            })
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {o.status === 'refunded' ? 'This order could not be filled — the full amount went back to your wallet.' : 'Your login details will appear here as soon as they are delivered (usually a few minutes).'}
            </p>
          )}
          {!!o.credentials?.length && <p className="pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">Change the password and email right after you log in.</p>}
        </div>
      )}

      {o.kind === 'number' && (
        <div className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-mono text-base font-bold tabular-nums text-zinc-900 dark:text-white">{o.phone}</span>
            {o.phone && <CopyBtn k="phone" text={o.phone.replace(/[^\d+]/g, '')} />}
          </div>
          {o.smsCode ? (
            <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 dark:bg-white/[0.04]">
              <span className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400"><MessageSquareText className="h-4 w-4" /> Code received</span>
              <span className="flex items-center gap-1">
                <span className="font-mono text-xl font-extrabold tracking-[0.3em] text-zinc-900 dark:text-white">{o.smsCode}</span>
                <CopyBtn k="code" text={o.smsCode} />
              </span>
            </div>
          ) : o.rawStatus === 'waiting' || o.rawStatus === 'processing' ? (
            <div className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-white/[0.04]">
              <span className="flex gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-brand dark:bg-brand" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Waiting for SMS{secsLeft !== null ? ` · ${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, '0')} left` : ''}
              </span>
            </div>
          ) : o.status === 'review' ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">We’re confirming this order with the provider.</p>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">No code arrived — the full amount went back to your wallet.</p>
          )}
          {o.rawStatus === 'waiting' && (
            <button
              type="button"
              onClick={cancelNumber}
              disabled={cancelling || sinceBuy < 120}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 py-2.5 text-xs font-bold text-zinc-700 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:text-zinc-200"
            >
              {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
              {sinceBuy < 120 ? `Cancel available in ${120 - sinceBuy}s` : 'Cancel & refund'}
            </button>
          )}
          {actionErr && <p className="text-xs font-medium text-rose-500">{actionErr}</p>}
        </div>
      )}

      {o.kind === 'bill' && (
        <div className="space-y-2 rounded-2xl border border-zinc-200 p-4 text-xs dark:border-white/[0.08]">
          {o.recipient && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500 dark:text-zinc-400">Recipient</span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-white">{o.recipient}</span>
            </div>
          )}
          {o.customerName && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500 dark:text-zinc-400">Name</span>
              <span className="min-w-0 truncate font-semibold text-zinc-900 dark:text-white">{o.customerName}</span>
            </div>
          )}
          {(o.pins || []).map((pin, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-white/[0.04]">
              <span className="text-zinc-500 dark:text-zinc-400">PIN{(o.pins || []).length > 1 ? ` ${i + 1}` : ''}</span>
              <span className="min-w-0 flex-1 truncate text-right font-mono text-sm font-bold tracking-wider text-zinc-900 dark:text-white">{pin}</span>
              <CopyBtn k={`pin${i}`} text={pin} />
            </div>
          ))}
          {o.token && (
            <div className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-white/[0.04]">
              <span className="text-zinc-500 dark:text-zinc-400">Token</span>
              <span className="min-w-0 flex-1 truncate text-right font-mono text-sm font-bold tracking-wider text-zinc-900 dark:text-white">{o.token}</span>
              <CopyBtn k="token" text={o.token} />
            </div>
          )}
        </div>
      )}

      {['esim', 'flight', 'gift', 'verify', 'voice'].includes(o.kind) && (o.details?.length || o.note || o.deliveredTo || o.status === 'pending') ? (
        <div className="space-y-2 rounded-2xl border border-zinc-200 p-4 text-xs dark:border-white/[0.08]">
          {(o.details || []).map((d, i) => (
            <div key={`${d.label}-${i}`} className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-zinc-500 dark:text-zinc-400">{d.label}</span>
              <span className="min-w-0 break-words text-right font-semibold text-zinc-900 dark:text-white">{d.value}</span>
            </div>
          ))}
          {o.deliveredTo && (
            <p className="flex items-center gap-1.5 rounded-xl bg-emerald-500/10 px-3 py-2 font-medium text-emerald-700 dark:text-emerald-400">
              <Mail className="h-3.5 w-3.5 shrink-0" /> Sent to {o.deliveredTo}. Check your inbox (and spam).
            </p>
          )}
          {o.note && !o.deliveredTo && <p className="rounded-xl bg-brand/10 px-3 py-2 font-medium text-brand dark:text-brand-300">{o.note}</p>}
          {o.status === 'pending' && MANUAL.includes(o.kind) && (
            <p className="text-amber-600 dark:text-amber-400">
              Pending: waiting for our team to approve it.{o.kind === 'gift' ? '' : ' You’ll get an email once it’s delivered.'}
            </p>
          )}
        </div>
      ) : null}

      {/* order id + actions */}
      <div className="flex items-center gap-2 rounded-2xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.04]">
        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Order ID</span>
        <span className="min-w-0 flex-1 truncate text-right font-mono text-xs font-semibold text-zinc-900 dark:text-white">{o.id}</span>
        <CopyBtn k="id" text={o.id} />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {(
          <Link
            to={o.source === 'fsnum' ? '/dashboard/buy-number' : o.source === 'store' ? '/dashboard/store-accounts' : AGAIN[o.kind]}
            className="dx-btn-glow flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold active:scale-95"
          >
            <Repeat2 className="h-4 w-4" /> Order again
          </Link>
        )}
        <Link to="/contact" className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 py-3 text-sm font-semibold text-zinc-800 active:scale-95 dark:border-white/10 dark:text-zinc-200">
          <Headphones className="h-4 w-4" /> Support
        </Link>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const Orders: React.FC = () => {
  const isDesktop = useIsDesktop();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [limit, setLimit] = useState(8);

  const reload = useCallback(async () => {
    try {
      const res = await shopService.orders();
      const list: Order[] = (res.data?.orders || []).map(fromApi);
      setOrders(list);
      setLoadErr(null);
      setSelectedId((cur) => cur ?? list[0]?.id ?? null);
    } catch (e: any) {
      setLoadErr(e.message || 'Could not load your orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // keep open orders fresh: numbers every 6s, others every 30s
  const hasWaitingNumber = orders.some((o) => o.kind === 'number' && o.rawStatus === 'waiting');
  const hasOpen = orders.some((o) => o.status === 'processing' || o.status === 'pending');
  useEffect(() => {
    if (!hasOpen) return;
    const t = setInterval(reload, hasWaitingNumber ? 6000 : 30000);
    return () => clearInterval(t);
  }, [hasOpen, hasWaitingNumber, reload]);

  const updateOrder = (u: Order) => setOrders((list) => list.map((o) => (o.id === u.id ? u : o)));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (kind === 'all' || o.kind === kind) &&
        (status === 'all' || o.status === status) &&
        (!q || o.id.toLowerCase().includes(q) || o.title.toLowerCase().includes(q) || (o.link || '').toLowerCase().includes(q) || (o.recipient || '').includes(q) || (o.details || []).some((d) => d.value.toLowerCase().includes(q)))
    );
  }, [orders, kind, status, query]);

  const visible = filtered.slice(0, limit);
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  // stats
  const live = orders.filter((o) => o.status === 'processing' || o.status === 'pending').length;
  const done = orders.filter((o) => o.status === 'completed').length;
  const spent = orders.reduce((s, o) => s + Math.max(0, o.amount - o.refundAmount), 0);
  const aTotal = useCountUp(orders.length, 900);
  const aLive = useCountUp(live, 900);
  const aDone = useCountUp(done, 900);
  const aSpent = useCountUp(spent, 1300);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  const openOrder = (id: string) => {
    setSelectedId(id);
    if (!isDesktop) setSheetOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Package} title="Orders" subtitle="Track everything you’ve bought, across every service." onRefresh={reload} />

      {/* ============ STATS ============ */}
      <section className="dx-silver dx-glow-border dx-reveal relative overflow-hidden rounded-3xl" style={{ ['--d' as any]: '60ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <span className="dx-orb -right-16 -top-24 h-64 w-64" />
        <div className="relative grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 sm:p-6">
          {[
            { label: 'Total orders', value: Math.round(aTotal).toLocaleString(), icon: Package },
            { label: 'In progress', value: Math.round(aLive).toLocaleString(), icon: Loader2, live: live > 0 },
            { label: 'Completed', value: Math.round(aDone).toLocaleString(), icon: CheckCircle2 },
            { label: 'Total spent', value: formatNaira(aSpent), icon: Receipt },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] opacity-70 sm:text-[11px]">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${s.live ? 'animate-spin [animation-duration:2.5s]' : ''}`} />
                  <span className="truncate">{s.label}</span>
                </p>
                <p className="mt-1 truncate text-[clamp(1.2rem,4.5vw,1.9rem)] font-extrabold tabular-nums">{s.value}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============ KIND TABS ============ */}
      <nav className={`${cardCls} dx-reveal p-1.5`} style={{ ['--d' as any]: '100ms' }} aria-label="Order types">
        <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {KINDS.filter((k) => k.id === 'all' || k.id === kind || orders.some((o) => o.kind === k.id)).map((k) => {
            const Icon = k.icon;
            const active = k.id === kind;
            const count = k.id === 'all' ? orders.length : orders.filter((o) => o.kind === k.id).length;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => { setKind(k.id); setLimit(8); }}
                aria-pressed={active}
                className={`flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-colors duration-300 sm:text-sm ${
                  active ? 'bg-brand text-white shadow-lg shadow-brand/25' : 'text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{k.label}</span>
                <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20' : 'bg-zinc-100 dark:bg-white/10'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]">
        {/* ============ LIST ============ */}
        <div className="min-w-0 space-y-4">
          <div className="dx-reveal flex flex-col gap-2.5 sm:flex-row sm:items-center" style={{ ['--d' as any]: '140ms' }}>
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order ID, item or link…"
                className="w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-11 pr-10 text-sm text-zinc-900 outline-none transition-all placeholder:text-zinc-400 focus:border-brand focus:ring-4 focus:ring-brand/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white dark:focus:border-brand dark:focus:ring-brand/5"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
          </div>

          <div className="dx-reveal -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]" style={{ ['--d' as any]: '170ms' }}>
            {STATUS_FILTERS.map((s) => {
              const active = s === status;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setStatus(s); setLimit(8); }}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all active:scale-95 ${
                    active ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/[0.08] dark:text-zinc-300'
                  }`}
                >
                  {s === 'all' ? 'All statuses' : STATUS_META[s].label}
                </button>
              );
            })}
          </div>

          {loadErr && (
            <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" /> {loadErr}
            </p>
          )}
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i} className="block h-[84px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className={`${cardCls} dx-reveal flex flex-col items-center gap-3 px-6 py-16 text-center`}>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-white/[0.06]">
                <SearchX className="h-7 w-7" />
              </span>
              <p className="font-bold text-zinc-900 dark:text-white">No orders found</p>
              <p className="max-w-xs text-sm text-zinc-500 dark:text-zinc-400">Try another filter, or place your first order.</p>
              <Link to="/dashboard/boost" className="dx-btn-glow mt-1 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold">
                <Rocket className="h-4 w-4" /> Boost an account
              </Link>
            </div>
          ) : (
            <ul key={`${kind}-${status}-${query}`} className="space-y-2.5">
              {visible.map((o, i) => {
                const active = isDesktop && o.id === selectedId;
                return (
                  <li key={o.id} className="dx-reveal" style={{ ['--d' as any]: `${Math.min(i, 8) * 50}ms` }}>
                    <button
                      type="button"
                      onClick={() => openOrder(o.id)}
                      className={`relative w-full overflow-hidden rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] sm:p-4 ${
                        active
                          ? 'border-zinc-900 bg-white shadow-lg shadow-black/[0.06] dark:border-white/40 dark:bg-white/[0.06]'
                          : 'border-zinc-200 bg-white dark:border-white/[0.07] dark:bg-[#111113]'
                      }`}
                    >
                      {active && <span className="dx-accent absolute inset-y-3 left-0 w-1 rounded-r-full" />}
                      <div className="flex items-start gap-3">
                        <OrderIcon o={o} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="min-w-0 truncate text-sm font-bold text-zinc-900 dark:text-white">{o.title}</p>
                            <p className="shrink-0 text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(o.amount)}</p>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <StatusBadge s={o.status} />
                            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{o.id}</span>
                            <span className="text-[11px] text-zinc-400">· {relTime(o.createdAt)}</span>
                          </div>
                          {o.kind === 'boost' && <div className="mt-2.5"><Progress o={o} delay={200 + i * 50} /></div>}
                          {o.kind === 'number' && o.rawStatus === 'waiting' && (
                            <p className="mt-2 flex items-center gap-2 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                              <MessageSquareText className="h-3.5 w-3.5" /> Waiting for SMS on {o.phone}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="mt-2.5 h-4 w-4 shrink-0 text-zinc-300 dark:text-zinc-600 lg:hidden" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + 8)}
              className="w-full rounded-2xl border border-dashed border-zinc-300 py-3 text-sm font-semibold text-zinc-700 active:scale-[0.99] dark:border-white/15 dark:text-zinc-300"
            >
              Load more ({filtered.length - limit} left)
            </button>
          )}
        </div>

        {/* ============ DETAIL (desktop) ============ */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <section className={`${cardCls} dx-glow-border dx-reveal relative p-5`} style={{ ['--d' as any]: '180ms' }}>
            {selected ? (
              <OrderDetail o={selected} onUpdated={updateOrder} />
            ) : (
              <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">Select an order to see its details.</p>
            )}
          </section>
        </aside>
      </div>

      {/* ============ DETAIL SHEET (mobile) ============ */}
      {sheetOpen && selected && !isDesktop && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={`Order ${selected.id}`}>
          <div className="dx-backdrop absolute inset-0 bg-black/60" onClick={() => setSheetOpen(false)} />
          <div className="dx-sheet relative max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 pb-8 shadow-2xl dark:border-white/10 dark:bg-[#111113]">
            <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15" />
            <OrderDetail o={selected} onClose={() => setSheetOpen(false)} onUpdated={updateOrder} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
