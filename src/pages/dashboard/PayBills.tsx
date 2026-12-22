import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PageHeader,
  WalletCard,
  StepTitle,
  ConfirmSheet,
  useWalletBalance,
  formatNaira,
  cardCls,
  fieldCls,
  type ConfirmResult,
} from '../../components/dashboard/ServiceKit';
import { useCountUp } from '../../hooks/useCountUp';
import { vtuService, type VtuType } from '../../services/api';
import {
  Receipt,
  PhoneCall,
  Wifi,
  Zap,
  Tv,
  Trophy,
  GraduationCap,
  Phone,
  Hash,
  CreditCard,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Check,
  Loader2,
  UserCheck,
  AlertCircle,
  Copy,
  History,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Live bills through WhogoPay (backend /api/vtu/*). Prices come from   */
/* the server and are re-checked there before the wallet is charged.    */
/* ------------------------------------------------------------------ */

type CategoryId = 'airtime' | 'data' | 'electricity' | 'tv' | 'exam' | 'betting';
const VTU_OF: Record<CategoryId, VtuType> = { airtime: 'airtime', data: 'data', electricity: 'electricity', tv: 'cable', exam: 'exam', betting: 'betting' };

const CATEGORIES: { id: CategoryId; label: string; icon: React.ElementType; hint: string }[] = [
  { id: 'airtime', label: 'Airtime', icon: PhoneCall, hint: 'Top up any network instantly' },
  { id: 'data', label: 'Data', icon: Wifi, hint: 'SME, gifting & corporate bundles' },
  { id: 'electricity', label: 'Power', icon: Zap, hint: 'Prepaid tokens & postpaid bills' },
  { id: 'tv', label: 'TV', icon: Tv, hint: 'Renew DStv, GOtv or StarTimes' },
  { id: 'exam', label: 'Exams', icon: GraduationCap, hint: 'WAEC result checker PINs' },
  { id: 'betting', label: 'Betting', icon: Trophy, hint: 'Fund your betting wallet' },
];

interface Provider {
  id: string;
  name: string;
  short: string;
  bg: string;
  fg: string;
  logo?: string | null;
  /** airtime / electricity / betting: user pays amount × discount% + fee */
  pricing?: { discount: number; fee: number; min: number; max: number };
}

const pricingOf = (x: any): Provider['pricing'] =>
  x && x.discount !== undefined
    ? { discount: Number(x.discount) || 100, fee: Number(x.fee) || 0, min: Number(x.min) || 0, max: Number(x.max) || 500000 }
    : undefined;

/* brand colours by provider name / code */
const BRAND: Record<string, [string, string, string?]> = {
  MTN: ['#ffcc00', '#000000', 'MTN'],
  AIRTEL: ['#e40000', '#ffffff', 'airtel'],
  GLO: ['#50b848', '#ffffff', 'glo'],
  '9MOBILE': ['#00a651', '#ffffff', '9m'],
  DSTV: ['#0081c6', '#ffffff', 'DStv'],
  GOTV: ['#5bb246', '#ffffff', 'GOtv'],
  STARTIMES: ['#f7941d', '#ffffff', 'Star'],
  WAEC: ['#1d4f91', '#ffffff', 'WAEC'],
  IKEDC: ['#e4002b', '#ffffff'],
  EKEDC: ['#003a8c', '#ffffff'],
  AEDC: ['#00853f', '#ffffff'],
  IBEDC: ['#d71920', '#ffffff'],
  PHEDC: ['#f39200', '#ffffff'],
  KEDCO: ['#0067b1', '#ffffff'],
  EEDC: ['#7a1f8c', '#ffffff'],
  JEDC: ['#0d6e6e', '#ffffff'],
  KAEDC: ['#8a5a00', '#ffffff'],
  BEDC: ['#c2185b', '#ffffff'],
  YEDC: ['#455a64', '#ffffff'],
  BET9JA: ['#0f7a3a', '#ffffff', '9ja'],
  SPORTYBET: ['#e41b23', '#ffffff', 'Sporty'],
  BETKING: ['#1c2c5b', '#ffffff', 'King'],
  ONEXBET: ['#1a5a9a', '#ffffff', '1x'],
  MSSPORT: ['#f7d417', '#000000', 'MS'],
  BETWAY: ['#111111', '#ffffff', 'Betway'],
  NAIRABET: ['#d32f2f', '#ffffff', 'Naira'],
  MERRYBET: ['#00897b', '#ffffff', 'Merry'],
  BANGBET: ['#ff6d00', '#ffffff', 'Bang'],
  PARIPESA: ['#0b3d91', '#ffffff', 'Pari'],
};
const prettyName = (n: string) => (n === '9MOBILE' ? '9mobile' : n === 'AIRTEL' ? 'Airtel' : n === 'GLO' ? 'Glo' : n);
const toProvider = (id: string, name: string, code = name): Provider => {
  const b = BRAND[code.toUpperCase().replace(/\s+/g, '')] || ['#18181b', '#ffffff'];
  return { id, name: prettyName(name), short: b[2] || code.slice(0, 5), bg: b[0], fg: b[1] };
};

// Nigerian number prefixes → network name
const PREFIXES: Record<string, string[]> = {
  MTN: ['0803', '0806', '0703', '0706', '0813', '0816', '0810', '0814', '0903', '0906', '0913', '0916', '0704', '0707'],
  AIRTEL: ['0802', '0808', '0708', '0812', '0701', '0902', '0901', '0904', '0907', '0912', '0911'],
  GLO: ['0805', '0807', '0705', '0815', '0811', '0905', '0915'],
  '9MOBILE': ['0809', '0818', '0817', '0909', '0908'],
};
const normalisePhone = (raw: string) => {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('234')) d = `0${d.slice(3)}`;
  return d;
};
const detectNetwork = (phone: string) => Object.entries(PREFIXES).find(([, list]) => list.includes(phone.slice(0, 4)))?.[0] ?? null;

const PICKS: Partial<Record<CategoryId, number[]>> = {
  airtime: [100, 200, 500, 1000, 2000, 5000],
  electricity: [1000, 2000, 5000, 10000, 20000],
  betting: [500, 1000, 2000, 5000, 10000],
};

const errText = (e: any, fallback: string) => e?.response?.data?.error || e?.response?.data?.message || e?.message || fallback;

type Verify = { key: string; state: 'checking' | 'ok' | 'err'; name?: string; note?: string; msg?: string; plans?: { id: string; name: string; price: number; validity?: string | null }[]; min?: number };

interface Order {
  id: number;
  ref: string;
  type: VtuType;
  provider: string;
  title: string;
  amount: number;
  status: string;
  token: string | null;
  pins: string[];
  customerName: string | null;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

const ProviderTile: React.FC<{ p: Provider; size?: 'sm' | 'md' | 'lg' }> = ({ p, size = 'md' }) => {
  const s = size === 'sm' ? 'h-8 w-8 rounded-lg text-[9px]' : size === 'lg' ? 'h-12 w-12 rounded-2xl text-xs' : 'h-11 w-11 rounded-xl text-[10px]';
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [p.logo]);
  if (p.logo && !broken) {
    // the provider's own logo from WhogoPay
    return (
      <span className={`dx-icon flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-black/5 ${s}`}>
        <img src={p.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-contain p-1" />
      </span>
    );
  }
  return (
    <span className={`dx-icon flex shrink-0 items-center justify-center font-black uppercase tracking-tight shadow-sm ${s}`} style={{ background: p.bg, color: p.fg }}>
      {p.short}
    </span>
  );
};

const CopyBtn: React.FC<{ text: string }> = ({ text }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white dark:bg-brand dark:text-white active:scale-95"
    >
      {done ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {done ? 'Copied' : 'Copy'}
    </button>
  );
};

const STATUS_CLS: Record<string, string> = {
  completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  processing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  review: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  failed: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  refunded: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300',
};
const STATUS_LABEL: Record<string, string> = { review: 'Checking', processing: 'Processing' };
const TYPE_ICON: Record<VtuType, React.ElementType> = { airtime: PhoneCall, data: Wifi, electricity: Zap, cable: Tv, exam: GraduationCap, betting: Trophy };

/* ------------------------------------------------------------------ */

export const PayBills: React.FC = () => {
  const { balance, reload } = useWalletBalance();
  const [cat, setCat] = useState<CategoryId>('airtime');
  const [catalogs, setCatalogs] = useState<Partial<Record<CategoryId, any>>>({});
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [providerId, setProviderId] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [account, setAccount] = useState(''); // meter / smartcard / betting id
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid');
  const [amount, setAmount] = useState('');
  const [planId, setPlanId] = useState<string | null>(null);
  const [dataType, setDataType] = useState<string>('All');
  const [qty, setQty] = useState(1);
  const [verify, setVerify] = useState<Verify | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [orders, setOrders] = useState<Order[] | null>(null);

  const catalog = catalogs[cat];
  const enabled = catalog ? catalog.enabled !== false : true;

  /* -------- load catalog for the current tab -------- */
  const loadCatalog = useCallback(async (id: CategoryId, force = false) => {
    if (!force && catalogs[id]) return;
    setLoadErr(null);
    try {
      const res = await vtuService.catalog(VTU_OF[id]);
      setCatalogs((m) => ({ ...m, [id]: res.data?.catalog ?? { enabled: false } }));
    } catch (e: any) {
      setLoadErr(errText(e, 'Could not load this service.'));
    }
  }, [catalogs]);

  useEffect(() => {
    loadCatalog(cat);
  }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadOrders = useCallback(async () => {
    try {
      const res = await vtuService.orders(10);
      setOrders(res.data?.orders || []);
    } catch {
      setOrders((o) => o ?? []);
    }
  }, []);
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  /* -------- providers for this tab -------- */
  const providers: Provider[] = useMemo(() => {
    if (!catalog || catalog.enabled === false) return [];
    switch (cat) {
      case 'airtime':
      case 'data':
        return (catalog.networks || []).map((n: any) => ({ ...toProvider(String(n.id), n.name), logo: n.logo, pricing: pricingOf(n) }));
      case 'electricity':
        return (catalog.discos || []).map((d: any) => ({ ...toProvider(d.code, d.code), name: d.name || d.code, logo: d.logo, pricing: pricingOf(d) }));
      case 'tv':
        return (catalog.providers || []).map((p: any) => ({ ...toProvider(p.key, p.key), name: p.name }));
      case 'exam':
        return (catalog.exams || []).map((x: any) => ({ ...toProvider(x.id, x.id), name: x.name }));
      case 'betting':
        return (catalog.bookmakers || []).map((b: any) => ({ ...toProvider(b.id, b.name, b.id), name: b.name, logo: b.logo, pricing: pricingOf(b) }));
    }
  }, [cat, catalog]);

  const provider = providers.find((p) => p.id === providerId) ?? providers[0] ?? null;
  const pid = provider?.id ?? '';

  const catIndex = CATEGORIES.findIndex((c) => c.id === cat);
  const category = CATEGORIES[catIndex];

  const switchCategory = (id: CategoryId) => {
    if (id === cat) return;
    setCat(id);
    setProviderId('');
    setAmount('');
    setPlanId(null);
    setAccount('');
    setVerify(null);
    setDataType('All');
    setQty(1);
    if (id !== 'airtime' && id !== 'data') setPhone('');
  };

  const pickProvider = (id: string) => {
    setProviderId(id);
    setPlanId(null);
    setDataType('All');
    setVerify(null);
  };

  /* -------- phone (airtime / data) -------- */
  const needsPhone = cat === 'airtime' || cat === 'data';
  const phoneDigits = normalisePhone(phone);
  const phoneOk = /^0[789][01]\d{8}$/.test(phoneDigits);
  const detectedName = phoneOk ? detectNetwork(phoneDigits) : null;
  const detected = detectedName ? providers.find((p) => p.name.toUpperCase() === detectedName || p.short.toUpperCase() === detectedName) ?? null : null;
  const networkMismatch = needsPhone && detected && detected.id !== pid;

  /* -------- account (meter / smartcard / betting id) + name check -------- */
  const needsAccount = cat === 'electricity' || cat === 'tv' || cat === 'betting';
  const accountClean = cat === 'betting' ? account.trim() : account.replace(/\D/g, '');
  const accountOk = cat === 'electricity' || cat === 'tv' ? /^\d{6,15}$/.test(accountClean) : cat === 'betting' ? /^[A-Za-z0-9_\-.@]{3,40}$/.test(accountClean) : true;
  const verifyKey = `${cat}|${pid}|${accountClean}|${cat === 'electricity' ? meterType : ''}`;
  const verified = verify && verify.key === verifyKey && verify.state === 'ok' ? verify : null;
  const checking = verify?.key === verifyKey && verify.state === 'checking';
  const verifyErr = verify?.key === verifyKey && verify.state === 'err' ? verify.msg : null;

  const runVerify = async () => {
    if (!accountOk || !pid) return;
    const key = verifyKey;
    setVerify({ key, state: 'checking' });
    try {
      const params: Record<string, string> =
        cat === 'electricity'
          ? { type: 'electricity', disco: pid, meterNumber: accountClean, meterType }
          : cat === 'tv'
          ? { type: 'cable', cable: pid, iuc: accountClean }
          : { type: 'betting', bookmaker: pid, customerId: accountClean };
      const res = await vtuService.validate(params);
      const c = res.data?.customer || {};
      setVerify({
        key,
        state: 'ok',
        name: c.name,
        note: c.address || (c.outstanding ? `Outstanding: ${formatNaira(c.outstanding)}` : undefined),
        plans: c.plans,
        min: c.min || c.minimumPayable || undefined,
      });
      setPlanId(null);
    } catch (e: any) {
      setVerify({ key, state: 'err', msg: errText(e, 'We could not check this number.') });
    }
  };

  /* -------- plans (data / tv) -------- */
  const dataPlansAll: any[] = cat === 'data' && catalog?.plans ? catalog.plans.filter((p: any) => String(p.networkId) === pid) : [];
  const dataTypes = useMemo(() => ['All', ...Array.from(new Set(dataPlansAll.map((p) => String(p.type || '').trim()).filter(Boolean)))], [cat, pid, catalog]); // eslint-disable-line react-hooks/exhaustive-deps
  const plans: { id: string; name: string; sub: string; price: number }[] = useMemo(() => {
    if (cat === 'data') {
      return dataPlansAll
        .filter((p) => dataType === 'All' || String(p.type || '').trim() === dataType)
        .sort((a, b) => a.price - b.price)
        .map((p) => ({ id: p.id, name: p.size || p.name, sub: [String(p.type || '').trim(), p.validity].filter(Boolean).join(' · ') || p.name, price: p.price }));
    }
    if (cat === 'tv') return (verified?.plans || []).map((p) => ({ id: p.id, name: p.name, sub: p.validity || provider?.name || '', price: p.price }));
    return [];
  }, [cat, pid, catalog, dataType, verified]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = plans.find((p) => p.id === planId) ?? null;
  const needsPlan = cat === 'data' || cat === 'tv';

  /* -------- amount + totals -------- */
  const amountCat = cat === 'airtime' || cat === 'electricity' || cat === 'betting';
  const pricing = provider?.pricing;
  const baseMin = pricing?.min ?? catalog?.min ?? (cat === 'airtime' ? 50 : cat === 'betting' ? 100 : 500);
  const min = cat === 'betting' ? Math.max(baseMin, verified?.min || 0) : baseMin;
  const max = pricing?.max ?? catalog?.max ?? 500000;
  const amountNum = Math.floor(Number(amount) || 0);
  const amountOk = amountNum >= min && amountNum <= max;
  const exam = cat === 'exam' ? (catalog?.exams || []).find((x: any) => x.id === pid) : null;
  const maxQty = Math.min(Number(catalog?.maxQty || 10), exam?.available ?? 10);

  const face = amountCat ? amountNum : 0;
  const total = needsPlan
    ? plan?.price ?? 0
    : cat === 'exam'
    ? (exam?.price ?? 0) * qty
    : amountOk
    ? Math.max(1, Math.ceil((amountNum * (pricing?.discount ?? 100)) / 100 + (pricing?.fee ?? 0)))
    : 0;
  // positive = service fee, negative = discount
  const fee = amountCat && amountOk ? total - face : 0;
  const animTotal = useCountUp(total, 500);

  const ready =
    enabled &&
    !!provider &&
    (!needsPhone || phoneOk) &&
    (!needsAccount || !!verified) &&
    (needsPlan ? !!plan : cat === 'exam' ? !!exam && qty >= 1 && qty <= maxQty : amountOk) &&
    total > 0;

  const accountLabel = cat === 'electricity' ? 'Meter number' : cat === 'tv' ? 'Smartcard / IUC number' : cat === 'betting' ? `${provider?.name ?? 'Betting'} user ID` : '';
  const recipient = needsPhone ? phoneDigits || '—' : accountClean || '—';

  const receiptRows: [string, string][] = [
    ['Service', category.label === 'Power' ? 'Electricity' : category.label === 'TV' ? 'Cable TV' : category.label],
    ['Provider', provider?.name ?? '—'],
    ...(cat !== 'exam' ? [[needsPhone ? 'Phone' : accountLabel, recipient] as [string, string]] : []),
    ...(verified?.name ? [['Name', verified.name] as [string, string]] : []),
    ...(cat === 'electricity' ? [['Meter type', meterType === 'prepaid' ? 'Prepaid' : 'Postpaid'] as [string, string]] : []),
    ...(needsPlan ? [['Plan', plan ? `${plan.name}${plan.sub && cat === 'data' ? ` · ${plan.sub}` : ''}` : '—'] as [string, string]] : []),
    ...(cat === 'exam' ? [['Quantity', `${qty} PIN${qty > 1 ? 's' : ''}`] as [string, string]] : []),
    ...(amountCat
      ? [
          ['Value', formatNaira(face)] as [string, string],
          ...(fee !== 0 ? [[fee < 0 ? 'Discount' : 'Fee', `${fee < 0 ? '−' : ''}${formatNaira(Math.abs(fee))}`] as [string, string]] : []),
        ]
      : []),
  ];

  /* -------- pay -------- */
  const pay = async (): Promise<ConfirmResult> => {
    const body: Record<string, any> = { type: VTU_OF[cat] };
    if (cat === 'airtime') Object.assign(body, { network: Number(pid), phone: phoneDigits, amount: amountNum });
    if (cat === 'data') Object.assign(body, { network: Number(pid), phone: phoneDigits, planId });
    if (cat === 'electricity') Object.assign(body, { disco: pid, meterNumber: accountClean, meterType, amount: amountNum, customerName: verified?.name });
    if (cat === 'tv') Object.assign(body, { cable: pid, iuc: accountClean, planId });
    if (cat === 'exam') Object.assign(body, { examId: pid, quantity: qty });
    if (cat === 'betting') Object.assign(body, { bookmaker: pid, customerId: accountClean, amount: amountNum });
    try {
      const res = await vtuService.pay(body);
      const o: Order = res.data?.order;
      reload();
      loadOrders();
      setAmount('');
      setPlanId(null);
      const extra = o?.token ? ` Token: ${o.token}` : o?.pins?.length ? ` PIN${o.pins.length > 1 ? 's' : ''}: ${o.pins.join(', ')}` : '';
      if (o?.status === 'pending') return { tone: 'info', text: `Payment is processing. We'll update it under Recent payments.${extra}` };
      return {
        tone: 'ok',
        text: `Payment successful.${extra}`,
        action: o?.token || o?.pins?.length ? <CopyBtn text={o.token || o.pins.join('\n')} /> : undefined,
      };
    } catch (e: any) {
      reload();
      loadOrders();
      const code = e?.response?.data?.details?.code || e?.response?.data?.code;
      return { tone: code === 'REVIEW' ? 'info' : 'err', text: errText(e, 'Payment failed. Please try again.') };
    }
  };

  /* ================================================================== */

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 lg:pb-10">
      <PageHeader
        icon={Receipt}
        title="Pay Bills"
        subtitle="Airtime, data, electricity, TV, exam PINs and betting — in seconds."
        onRefresh={() => {
          reload();
          loadOrders();
          loadCatalog(cat, true);
        }}
      />

      {/* ============ CATEGORY TABS (sliding indicator) ============ */}
      <nav className={`${cardCls} dx-reveal relative p-1.5`} style={{ ['--d' as any]: '60ms' }} aria-label="Bill categories">
        <div className="relative grid grid-cols-6">
          <span
            className="dx-accent absolute inset-y-0 left-0 w-1/6 rounded-2xl shadow-lg shadow-black/20 transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]"
            style={{ transform: `translateX(${catIndex * 100}%)` }}
          />
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = c.id === cat;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => switchCategory(c.id)}
                aria-pressed={active}
                className={`relative z-10 flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-2.5 sm:flex-row sm:gap-2 sm:py-3.5 text-[10px] sm:text-sm font-semibold transition-colors duration-300 ${
                  active ? 'text-white dark:text-zinc-900' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px] transition-transform duration-500 ${active ? 'scale-110' : ''}`} />
                <span className="max-w-full truncate">{c.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,350px)]">
        {/* ============ FORM ============ */}
        <section key={cat} className={`${cardCls} dx-glow-border dx-reveal relative min-w-0 space-y-7 p-4 sm:p-7`} style={{ ['--d' as any]: '100ms' }}>
          <p className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Sparkles className="dx-twinkle h-3.5 w-3.5" /> {category.hint}
          </p>

          {loadErr && !catalog ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">{loadErr}</p>
              <button type="button" onClick={() => loadCatalog(cat, true)} className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white dark:bg-brand dark:text-white">
                <RefreshCw className="h-3.5 w-3.5" /> Try again
              </button>
            </div>
          ) : !catalog ? (
            <div className="space-y-4" aria-busy="true">
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-[92px] animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
                ))}
              </div>
              <div className="h-12 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
              <div className="h-12 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
            </div>
          ) : !enabled ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Receipt className="h-8 w-8 text-zinc-400" />
              <p className="text-base font-bold text-zinc-900 dark:text-white">Bill payments are coming soon</p>
              <p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">This service isn’t switched on yet. Please check back shortly.</p>
            </div>
          ) : providers.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">This service is not available right now. Please try again later.</p>
          ) : (
            <>
              {/* 1. provider */}
              <div>
                <StepTitle n={1} done title={needsPhone ? 'Select network' : cat === 'exam' ? 'Select exam' : 'Select provider'} extra={provider?.name} />
                <div className={`grid gap-2 ${providers.length > 4 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-4'}`}>
                  {providers.map((p, i) => {
                    const active = p.id === pid;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => pickProvider(p.id)}
                        aria-pressed={active}
                        className={`dx-tile dx-reveal relative flex flex-col items-center gap-2 rounded-2xl border p-3 ${
                          active ? 'dx-brand-chip-active bg-white dark:bg-white/[0.06]' : 'border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-white/[0.02]'
                        }`}
                        style={{ ['--brand' as any]: p.bg, ['--d' as any]: `${Math.min(i, 12) * 30}ms` }}
                      >
                        {active && (
                          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full" style={{ background: p.bg, color: p.fg }}>
                            <Check className="h-2.5 w-2.5 stroke-[3.5]" />
                          </span>
                        )}
                        <ProviderTile p={p} />
                        <span className="w-full truncate text-center text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. recipient */}
              {cat !== 'exam' && (
                <div>
                  {needsPhone ? (
                    <>
                      <StepTitle n={2} done={phoneOk} title="Phone number" extra={detected ? `Detected: ${detected.name}` : undefined} />
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 0803 123 4567"
                          className={`${fieldCls} py-3.5 pl-11 pr-14 tabular-nums tracking-wide`}
                        />
                        {detected && (
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 dx-reveal">
                            <ProviderTile p={detected} size="sm" />
                          </span>
                        )}
                      </div>
                      {networkMismatch && (
                        <button
                          type="button"
                          onClick={() => pickProvider(detected!.id)}
                          className="dx-reveal mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white underline underline-offset-2"
                        >
                          This looks like a {detected!.name} number — switch network
                        </button>
                      )}
                      {phone && !phoneOk && phoneDigits.length >= 11 && <p className="mt-2 text-xs font-medium text-rose-500">Enter a valid 11-digit Nigerian number.</p>}
                    </>
                  ) : (
                    <>
                      <StepTitle n={2} done={!!verified} title={accountLabel} />
                      {cat === 'electricity' && (
                        <div className="mb-3 inline-flex rounded-full bg-zinc-100 dark:bg-white/[0.05] p-1">
                          {(['prepaid', 'postpaid'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setMeterType(t)}
                              className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition-all ${
                                meterType === t ? 'bg-white dark:bg-white text-zinc-900 shadow' : 'text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <div className="relative min-w-0 flex-1">
                          {cat === 'betting' ? (
                            <Hash className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                          ) : (
                            <CreditCard className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                          )}
                          <input
                            inputMode={cat === 'betting' ? 'text' : 'numeric'}
                            value={account}
                            onChange={(e) => setAccount(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && runVerify()}
                            placeholder={cat === 'electricity' ? 'Meter number' : cat === 'tv' ? 'Smartcard / IUC number' : 'Your account / user ID'}
                            className={`${fieldCls} py-3.5 pl-11 pr-11 tabular-nums tracking-wide`}
                          />
                          {verified && <Check className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />}
                        </div>
                        <button
                          type="button"
                          disabled={!accountOk || checking || !!verified}
                          onClick={runVerify}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-brand px-4 text-xs font-bold text-white dark:bg-brand dark:text-white active:scale-95 disabled:opacity-40"
                        >
                          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                          {verified ? 'Verified' : 'Verify'}
                        </button>
                      </div>
                      {verified ? (
                        <div className="dx-reveal mt-3 flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3">
                          <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">{verified.name}</p>
                            {verified.note && <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">{verified.note}</p>}
                          </div>
                        </div>
                      ) : verifyErr ? (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-500">
                          <AlertCircle className="h-3.5 w-3.5" /> {verifyErr}
                        </p>
                      ) : (
                        <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">Tap Verify — we’ll show the account name before you pay.</p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 3. plan / amount / quantity */}
              <div>
                {needsPlan ? (
                  cat === 'tv' && !verified ? (
                    <>
                      <StepTitle n={3} title="Choose bouquet" />
                      <p className="rounded-2xl border border-dashed border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                        Verify your smartcard to see the bouquets available for it.
                      </p>
                    </>
                  ) : (
                    <>
                      <StepTitle n={3} done={!!plan} title={cat === 'tv' ? 'Choose bouquet' : 'Choose data plan'} extra={`${plans.length} plans`} />
                      {cat === 'data' && dataTypes.length > 2 && (
                        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
                          {dataTypes.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setDataType(t);
                                setPlanId(null);
                              }}
                              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
                                dataType === t ? 'bg-brand dark:bg-brand text-white dark:text-white' : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      )}
                      {plans.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">No plans available right now.</p>
                      ) : (
                        <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-3">
                          {plans.map((p, i) => {
                            const active = p.id === planId;
                            return (
                              <button
                                key={`${pid}-${p.id}`}
                                type="button"
                                onClick={() => setPlanId(p.id)}
                                className={`dx-tile dx-reveal relative rounded-2xl border p-3.5 text-left ${
                                  active ? 'dx-brand-chip-active bg-white dark:bg-white/[0.06]' : 'border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-white/[0.02]'
                                }`}
                                style={{ ['--brand' as any]: provider?.bg, ['--d' as any]: `${Math.min(i, 12) * 30}ms` }}
                              >
                                <span className="absolute inset-x-0 top-0 h-1 rounded-t-2xl transition-opacity" style={{ background: provider?.bg, opacity: active ? 1 : 0 }} />
                                <p className="break-words text-sm font-extrabold text-zinc-900 dark:text-white">{p.name}</p>
                                {cat === 'data' && <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">{p.sub}</p>}
                                <p className="mt-2 text-sm font-bold tabular-nums text-zinc-900 dark:text-white">{formatNaira(p.price)}</p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )
                ) : cat === 'exam' ? (
                  <>
                    <StepTitle n={2} done title="How many PINs?" extra={exam ? `${formatNaira(exam.price)} each` : undefined} />
                    <div className="flex items-center gap-3">
                      <button type="button" aria-label="Fewer" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 dark:bg-white/[0.06] dark:text-white active:scale-95 disabled:opacity-40">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{qty}</span>
                      <button type="button" aria-label="More" disabled={qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 dark:bg-white/[0.06] dark:text-white active:scale-95 disabled:opacity-40">
                        <Plus className="h-4 w-4" />
                      </button>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">Max {maxQty} per order</span>
                    </div>
                  </>
                ) : (
                  <>
                    <StepTitle n={3} done={amountOk} title="Amount" extra={`Min ${formatNaira(min)}`} />
                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-zinc-400">₦</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={min}
                        max={max}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className={`${fieldCls} py-3.5 pl-10 pr-4 text-lg font-extrabold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(PICKS[cat] || []).filter((v) => v >= min).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setAmount(String(v))}
                          className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
                            amountNum === v ? 'bg-brand dark:bg-brand text-white dark:text-white' : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          ₦{v.toLocaleString()}
                        </button>
                      ))}
                    </div>
                    {amount && !amountOk ? (
                      <p className="mt-2 text-xs font-medium text-rose-500">
                        Enter between {formatNaira(min)} and {formatNaira(max)}.
                      </p>
                    ) : fee < 0 ? (
                      <p className="mt-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">You save {formatNaira(-fee)}. You pay {formatNaira(total)}.</p>
                    ) : fee > 0 ? (
                      <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">Includes a {formatNaira(fee)} service fee.</p>
                    ) : null}
                  </>
                )}
              </div>

              {/* total + cta */}
              <div className="flex flex-col gap-4 border-t border-zinc-100 dark:border-white/[0.06] pt-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">You pay</p>
                  <p className="mt-1 truncate text-[clamp(1.75rem,7vw,2.5rem)] leading-none font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(animTotal)}</p>
                </div>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => setConfirmOpen(true)}
                  className="dx-btn-glow group inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:[animation:none]"
                >
                  Continue
                  <ArrowRight className="h-4 w-4 transition-transform" />
                </button>
              </div>
            </>
          )}
        </section>

        {/* ============ SIDE: live receipt ============ */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <WalletCard balance={balance} spend={total} />

          {provider && (
            <section className="dx-reveal" style={{ ['--d' as any]: '240ms' }}>
              <div className="mx-3 h-2 rounded-t-full bg-zinc-900 dark:bg-zinc-700" />
              <div key={`${cat}-${pid}`} className="dx-print dx-receipt relative -mt-1 border border-zinc-200 dark:border-white/[0.07] bg-white dark:bg-[#111113] px-5 pb-8 pt-5 shadow-xl shadow-black/[0.05]">
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: provider.bg }} />
                <div className="flex items-center gap-3">
                  <ProviderTile p={provider} size="lg" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">Receipt preview</p>
                    <p className="truncate font-bold text-zinc-900 dark:text-white">{provider.name}</p>
                  </div>
                </div>
                <dl className="mt-4 space-y-2 border-t border-dashed border-zinc-200 dark:border-white/10 pt-4 text-xs">
                  {receiptRows.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{k}</dt>
                      <dd className="min-w-0 truncate text-right font-semibold tabular-nums text-zinc-900 dark:text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex items-end justify-between border-t border-dashed border-zinc-200 dark:border-white/10 pt-4">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">Total</span>
                  <span className="text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{formatNaira(animTotal)}</span>
                </div>
                <div className="mt-4 flex h-8 items-end justify-center gap-[2px] opacity-70" aria-hidden>
                  {Array.from({ length: 38 }).map((_, i) => (
                    <span key={i} className="bg-brand dark:bg-brand" style={{ width: (i * 7) % 3 === 0 ? 3 : 1, height: `${60 + ((i * 37) % 40)}%` }} />
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="dx-reveal flex items-start gap-3 rounded-3xl border-2 border-dashed border-zinc-900/20 dark:border-white/20 p-5" style={{ ['--d' as any]: '300ms' }}>
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-zinc-900 dark:text-white" />
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              Double-check the number before paying — successful payments to a wrong number or meter can’t be reversed. Failed payments are refunded to your wallet automatically.
            </p>
          </section>
        </aside>
      </div>

      {/* ============ RECENT PAYMENTS ============ */}
      <section className={`${cardCls} dx-reveal p-4 sm:p-6`} style={{ ['--d' as any]: '200ms' }}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-white">
            <History className="h-4 w-4" /> Recent payments
          </h2>
          <button type="button" onClick={loadOrders} aria-label="Refresh payments" className="rounded-full p-2 text-zinc-500 dark:text-zinc-400 active:scale-95">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        {orders === null ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">Your bill payments will show here.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {orders.map((o) => {
              const Icon = TYPE_ICON[o.type] || Receipt;
              return (
                <li key={o.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 dark:bg-white/[0.06] dark:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">{o.title}</p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {o.ref} · {new Date(o.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-zinc-900 dark:text-white">{formatNaira(o.amount)}</p>
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS_CLS[o.status] || STATUS_CLS.pending}`}>
                        {STATUS_LABEL[o.status] || o.status}
                      </span>
                    </div>
                  </div>
                  {(o.token || o.pins?.length > 0) && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-white/[0.03] sm:ml-[52px]">
                      <p className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-zinc-900 dark:text-white">
                        {o.token ? `Token: ${o.token}` : `PIN${o.pins.length > 1 ? 's' : ''}: ${o.pins.join(' · ')}`}
                      </p>
                      <CopyBtn text={o.token || o.pins.join('\n')} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {provider && (
        <ConfirmSheet
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          balance={balance}
          total={total}
          cta={`Pay ${formatNaira(total)}`}
          ctaIcon={Receipt}
          header={
            <div className="flex items-center gap-3">
              <ProviderTile p={provider} size="lg" />
              <div className="min-w-0">
                <h3 className="font-bold text-zinc-900 dark:text-white">Confirm payment</h3>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{provider.name} · {receiptRows[0][1]}</p>
              </div>
            </div>
          }
          rows={receiptRows}
          onConfirm={pay}
        />
      )}
    </div>
  );
};

export default PayBills;
