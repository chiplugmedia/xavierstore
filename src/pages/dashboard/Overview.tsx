import React, { useState, useEffect } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { Link, useNavigate } from 'react-router-dom';
import { AccountDetails } from '../../components/dashboard/PersonalAccount';
import { useAuth } from '../../context/AuthContext';
import { TransactionReceiptModal } from '../../components/common/TransactionReceiptModal';
import { useCountUp } from '../../hooks/useCountUp';
import { 
  dashboardService, 
  walletService, 
  shopService,
  userService,
  type UserVirtualAccount
} from '../../services/api';
import {
  Eye,
  EyeOff,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  Receipt,
  AlertCircle,
  HelpCircle,
  CreditCard,
  Building2,
  Sparkles,
  Wallet,
  ArrowRightLeft, 
  ArrowRight,
  Users,
  Rocket,
  BarChart3,
  Package,
  ShoppingBag,
  Smartphone,
  Clock,
  Copy,
  Check,
  Cpu,
  Gift,
  PlaneTakeoff, BadgeCheck, AudioLines
} from "lucide-react";

export const Overview: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Data State
  const [stats, setStats] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [orderSummary, setOrderSummary] = useState({ total: 0, pending: 0, accounts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Balance Visibility & Toggle State
  const [isBalanceBlurred, setIsBalanceBlurred] = useState(false);

  // Modals State
  const [fundWalletOpen, setFundWalletOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  // Online payment (Bachs checkout): what the admin has switched on, and which method was picked
  const [online, setOnline] = useState<{ enabled: boolean; methods: ('card' | 'bank_transfer')[]; min: number; dsociopay?: { enabled: boolean; min: number } } | null>(null);
  const [payMethod, setPayMethod] = useState<'card' | 'bank_transfer'>('card');
  // the user's personal Bachs account number (if offered)
  const [va, setVa] = useState<UserVirtualAccount | null>(null);

  // Amount Modal States
  const [cardAmount, setCardAmount] = useState('');
  const [cardSubmitting, setCardSubmitting] = useState(false);
  const [cardError, setCardError] = useState('');


  // Tooltip hover state for Analytics Chart
  const [hoveredDay, setHoveredDay] = useState<{ day: string; credit: number; debit: number } | null>(null);

  // Fetch Dashboard Data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const [statsRes, txRes, sumRes] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getTransactions(),
        shopService.orderSummary()
      ]);

      if (sumRes.status === 'fulfilled') {
        const s = sumRes.value?.data?.data?.summary || sumRes.value?.data?.summary;
        if (s) setOrderSummary({ total: Number(s.total) || 0, pending: Number(s.pending) || 0, accounts: Number(s.accounts) || 0 });
      }

      if (statsRes.status === 'fulfilled') {
        const statsData = statsRes.value?.data?.data || statsRes.value?.data;
        if (statsData && statsData.success !== false) {
          setStats(statsData);
        }
      }

      if (txRes.status === 'fulfilled') {
        const txData = txRes.value.data?.data || txRes.value.data || {};
        const earnings = txData.earnings || [];
        setTransactions(earnings);
      }
    } catch (err: any) {
      console.error('Failed to load dashboard:', err);
      setError(err.message || 'Failed to load dashboard details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    walletService
      .depositOptions()
      .then((res) => setOnline(res.data))
      .catch(() => setOnline({ enabled: false, methods: [], min: 100 }));
    userService
      .getVirtualAccount()
      .then((res) => setVa(res.data?.enabled ? res.data : { enabled: false }))
      .catch(() => setVa({ enabled: false }));
  }, []);

  // Format Helpers
  const formatNaira = (val: number | string) => {
    const num = Number(val || 0);
    return `₦${num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const safeParseDate = (dateVal: any): Date | null => {
    if (!dateVal) return null;
    if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? null : dateVal;
    if (typeof dateVal === 'string') {
      let d = new Date(dateVal);
      if (!isNaN(d.getTime())) return d;
      d = new Date(dateVal.trim().replace(' ', 'T'));
      if (!isNaN(d.getTime())) return d;
      d = new Date(dateVal.trim().replace(/-/g, '/'));
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  // Open the fund-wallet sheet
  const handleOpenFundWallet = () => setFundWalletOpen(true);

  // Online payment: create a Bachs checkout and go to its secure page.
  // Bachs sends the user back to /dashboard/deposit, which confirms the payment.
  const handleCardPayment = async () => {
    setCardError('');
    const min = online?.min ?? 100;
    const amt = parseFloat(cardAmount);
    if (!amt || isNaN(amt) || amt < min) {
      setCardError(`Minimum amount is ₦${min.toLocaleString()}`);
      return;
    }
    try {
      setCardSubmitting(true);
      const res = await walletService.initializeDeposit({ amount: amt, method: payMethod });
      const url = res.data?.checkoutUrl;
      if (!url) throw new Error('Unable to open the payment page.');
      window.location.href = url; // keep the spinner until the browser leaves
    } catch (err: any) {
      setCardError(err.response?.data?.error || err.message || 'Payment could not be started.');
      setCardSubmitting(false);
    }
  };


  // Computed Values
  const availableFunds = Number(stats?.availableBalance || user?.funds || 0);

  const canCard = !!online?.enabled && online.methods.includes('card');
  const canBank = !!online?.enabled && online.methods.includes('bank_transfer');
  const canDsocio = !!online?.dsociopay?.enabled;

  // Analytics Chart Data (Mon - Sun)
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  // Calculate daily aggregations or default metrics
  const chartData = daysOfWeek.map((day, idx) => {
    let credit = 0;
    let debit = 0;

    transactions.forEach((tx) => {
      const txDate = safeParseDate(tx.date);
      if (txDate) {
        // JS getDay(): 0 = Sun, 1 = Mon ...
        const jsDay = txDate.getDay();
        const monBasedIndex = jsDay === 0 ? 6 : jsDay - 1;
        if (monBasedIndex === idx) {
          const typeLower = (tx.type || '').toLowerCase();
          const amt = Number(tx.amount || 0);
          const isCred = ['deposit', 'first weekly roi', 'weekly roi', 'credit', 'daily income'].includes(typeLower);
          if (isCred) credit += amt;
          else debit += amt;
        }
      }
    });

    return { day, credit: Math.round(credit), debit: Math.round(debit) };
  });

  const maxChartVal = Math.max(1000, ...chartData.flatMap((d) => [d.credit, d.debit]));

  // Animated (count-up) figures
  const animBalance = useCountUp(availableFunds, 1400);
  const animOrders = useCountUp(orderSummary.total, 900);
  const animPending = useCountUp(orderSummary.pending, 900);
  const animAccounts = useCountUp(orderSummary.accounts, 900);
  // Hidden amounts are blurred (eye toggle)
  const balanceBlur = isBalanceBlurred ? 'dx-balance-blur' : '';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // "What's the move?" primary action tiles
  const moveTiles: {
    title: string;
    desc: string;
    icon: React.ElementType;
    to?: string;
    onClick?: () => void;
    tone: { card: string; icon: string; glow: string };
  }[] = [
    {
      title: "Boost Account",
      desc: "Grow your socials",
      icon: Rocket,
      to: "/dashboard/boost",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Buy Account",
      desc: "Ready-made social accounts",
      icon: ShoppingBag,
      to: "/dashboard/buy-account",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Pay Bills",
      desc: "Airtime, data, power & TV",
      icon: Receipt,
      to: "/dashboard/pay-bills",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Buy Number",
      desc: "Get SMS codes for any app",
      icon: Smartphone,
      to: "/dashboard/buy-number",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "eSIM",
      desc: "Mobile data on a digital SIM",
      icon: Cpu,
      to: "/dashboard/esim",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Sending of Gifts",
      desc: "Gifts delivered to loved ones",
      icon: Gift,
      to: "/dashboard/gifts",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Flight Tickets",
      desc: "Local & international flights",
      icon: PlaneTakeoff,
      to: "/dashboard/flights",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Verification",
      desc: "Get your social accounts verified",
      icon: BadgeCheck,
      to: "/dashboard/verification",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "Voice Notes",
      desc: "Custom voice notes made for you",
      icon: AudioLines,
      to: "/dashboard/voice-notes",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
    {
      title: "My Orders",
      desc: "Track & Manage orders",
      icon: Package,
      to: "/dashboard/orders",
      tone: {
        card: "from-white to-zinc-100 dark:from-[#18181b] dark:to-[#111113] border-zinc-200 dark:border-white/[0.07]",
        icon: "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
        glow: "",
      },
    },
  ];

  const moreTiles: {
    title: string;
    desc: string;
    icon: React.ElementType;
    to: string;
    iconCls: string;
  }[] = [
    {
      title: "Analytics",
      desc: "Order analytics and trends",
      icon: BarChart3,
      to: "/dashboard/analytics",
      iconCls:
        "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
    },
    {
      title: "Referral",
      desc: "Invite friends with your link",
      icon: Users,
      to: "/dashboard/referral",
      iconCls:
        "bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white",
    },
  ];

  const sectionTitle = (title: string, right?: React.ReactNode) => (
    <div className="flex items-end justify-between mb-3 sm:mb-4">
      <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
      {right}
    </div>
  );

  const cardBase = 'rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-white/80 dark:bg-[#141417]/80';

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-[260px] rounded-3xl bg-slate-200/70 dark:bg-white/[0.04] animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200/70 dark:bg-white/[0.04] animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-slate-200/70 dark:bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      {error && (
        <div className="dx-reveal p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={loadDashboardData} className="text-xs font-semibold underline">Retry</button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. HERO — WELCOME + WALLET + STATS */}
      {/* ======================================================== */}
      <section className="dx-reveal">
        <div className="relative py-1 sm:py-2">

          <div className="relative">
            {/* Row 1: greeting + name | Add Funds (same arrangement on every screen size) */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-zinc-900 dark:text-white">
                  <Sparkles className="dx-twinkle h-3.5 w-3.5 sm:h-4 sm:w-4 text-zinc-500 dark:text-zinc-300" />
                  <span className="truncate">{greeting}</span>
                </p>
               
              </div>

              <button
                type="button"
                onClick={handleOpenFundWallet}
                className="dx-btn-glow shrink-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full px-3.5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition-transform active:scale-95"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Add Funds
              </button>
            </div>

            {/* Row 2: wallet balance */}
            <div className="mt-5 sm:mt-7 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Wallet balance
              <button
                type="button"
                onClick={() => setIsBalanceBlurred(!isBalanceBlurred)}
                aria-pressed={isBalanceBlurred}
                aria-label={isBalanceBlurred ? 'Show balance' : 'Hide balance'}
                className="ml-0.5 rounded-full p-1 text-slate-400 transition-colors"
              >
                {isBalanceBlurred ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p
              className={`mt-1 max-w-full truncate text-[clamp(2rem,9vw,3.75rem)] leading-none font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums ${balanceBlur}`}
              aria-hidden={isBalanceBlurred}
            >
              {formatNaira(animBalance)}
            </p>

            {/* Row 3: fund pill */}
            <button
              type="button"
              onClick={handleOpenFundWallet}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-300 dark:border-white/15 bg-white/70 dark:bg-white/[0.06] px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-zinc-900 dark:text-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Fund by card or bank transfer
            </button>

            {/* Row 4: stat tiles — always 3 across, scaling down on small screens */}
            <div className="mt-5 sm:mt-8 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                {
                  label: 'Total Orders',
                  icon: Package,
                  value: Math.round(animOrders).toLocaleString(),
                  masked: false,
                  foot: <Link to="/dashboard/orders" className="text-slate-500 dark:text-slate-400">View orders →</Link>,
                },
                {
                  label: 'Pending',
                  icon: Clock,
                  value: Math.round(animPending).toLocaleString(),
                  masked: false,
                  foot: <Link to="/dashboard/orders" className="text-slate-500 dark:text-slate-400">{orderSummary.pending ? 'In progress →' : 'Nothing pending'}</Link>,
                },
                {
                  label: 'Accounts Bought',
                  icon: ShoppingBag,
                  value: Math.round(animAccounts).toLocaleString(),
                  masked: false,
                  foot: <Link to="/dashboard/buy-account" className="text-slate-500 dark:text-slate-400">Buy more →</Link>,
                },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.label}
                    className="dx-reveal min-w-0 rounded-xl sm:rounded-2xl border border-white/80 dark:border-white/[0.06] bg-white/70 dark:bg-black/20 p-2.5 sm:p-4 transition-colors"
                    style={{ ['--d' as any]: `${250 + i * 90}ms` }}
                  >
                    <p className="flex min-w-0 items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.12em] text-slate-500 dark:text-slate-400">
                      <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
                      <span className="truncate">{s.label}</span>
                    </p>
                    <p
                      className="mt-1 sm:mt-1.5 truncate text-[clamp(0.85rem,3.8vw,1.5rem)] font-extrabold tabular-nums text-slate-900 dark:text-white"
                    >
                      <span className={s.masked ? balanceBlur : ''}>{s.value}</span>
                    </p>
                    <p className="mt-0.5 sm:mt-1 truncate text-[10px] sm:text-[11px] font-medium">{s.foot}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>


      {/* ======================================================== */}
      {/* 3. WHAT'S THE MOVE? */}
      {/* ======================================================== */}
      <section>
        {sectionTitle("What's the move?", <span className="text-xs text-slate-500 dark:text-slate-400">Pick an action</span>)}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {moveTiles.map((t, i) => {
            const Icon = t.icon;
            const cls = `dx-tile dx-reveal group text-left flex flex-col justify-between min-h-[136px] sm:min-h-[152px] rounded-2xl border bg-gradient-to-br ${t.tone.card} p-4 ${t.tone.glow} ${
              moveTiles.length % 2 === 1 && i === moveTiles.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            }`;
            const inner = (
              <>
                <div className="flex items-start justify-between">
                  <span className={`dx-icon flex h-11 w-11 items-center justify-center rounded-xl ${t.tone.icon}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowUpRight className="dx-arrow h-4 w-4 text-slate-400 dark:text-slate-500 opacity-70" />
                </div>
                <div className="mt-4">
                  <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white">{t.title}</p>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{t.desc}</p>
                </div>
              </>
            );
            const style = { ['--d' as any]: `${200 + i * 70}ms` };
            return t.to ? (
              <ServiceLink key={t.title} to={t.to} className={cls} style={style}>{inner}</ServiceLink>
            ) : (
              <button key={t.title} type="button" onClick={t.onClick} className={cls} style={style}>{inner}</button>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. MORE */}
      {/* ======================================================== */}
      <section>
        {sectionTitle('More')}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {moreTiles.map((t, i) => {
            const Icon = t.icon;
            return (
              <Link
                key={t.title}
                to={t.to}
                onClick={t.to === '/dashboard/notifications' ? () => localStorage.setItem('user_last_read_notif_time', Date.now().toString()) : undefined}
                className={`dx-tile dx-reveal group flex items-center gap-3 ${cardBase} p-3.5`}
                style={{ ['--d' as any]: `${300 + i * 60}ms` }}
              >
                <span className={`dx-icon flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${t.iconCls}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">{t.title}</span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{t.desc}</span>
                </span>
                <ArrowRight className="dx-arrow dx-arrow-x h-4 w-4 text-slate-400" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. ANALYTICS + RECENT ACTIVITY */}
      {/* ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        {/* Analytics */}
        <div className={`dx-reveal lg:col-span-7 order-2 lg:order-1 ${cardBase} p-4 sm:p-5`} style={{ ['--d' as any]: '120ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold">
                <BarChart3 className="h-4 w-4 text-zinc-900 dark:text-white" /> This week
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Credits vs debits by day</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-gradient-to-t from-brand-600 to-brand-300 dark:from-brand-600 dark:to-brand-300" /> Credits</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-white/15" /> Debits</span>
            </div>
          </div>

          <div className="relative mt-5 h-56">
            {/* Gridlines */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              {[0, 1, 2, 3].map((g) => (
                <div key={g} className="border-b border-dashed border-slate-200 dark:border-white/[0.06]" />
              ))}
            </div>

            {/* Tooltip */}
            <div
              className={`absolute right-0 top-0 z-20 flex items-center gap-3 rounded-lg bg-slate-900/90 dark:bg-white/10 px-3 py-1.5 text-[11px] text-white transition-all duration-200 ${
                hoveredDay ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'
              }`}
            >
              {hoveredDay && (
                <>
                  <span className="font-bold">{hoveredDay.day}</span>
                  <span className="text-white">+{formatNaira(hoveredDay.credit)}</span>
                  <span className="text-slate-300">-{formatNaira(hoveredDay.debit)}</span>
                </>
              )}
            </div>

            <div className="relative z-10 grid h-full grid-cols-7 gap-1.5 sm:gap-3">
              {chartData.map((d, i) => {
                const creditH = Math.min(100, Math.max(3, (d.credit / maxChartVal) * 100));
                const debitH = Math.min(100, Math.max(3, (d.debit / maxChartVal) * 100));
                const isToday = ((new Date().getDay() + 6) % 7) === i;
                return (
                  <div
                    key={d.day}
                    onClick={() => setHoveredDay((cur) => (cur?.day === d.day ? null : d))}
                    className="group flex h-full cursor-pointer flex-col items-center justify-end"
                  >
                    <div className="flex h-[calc(100%-1.5rem)] w-full items-end justify-center gap-1">
                      <div
                        className="dx-bar w-2.5 sm:w-3.5 rounded-full bg-gradient-to-t from-brand-600 to-brand-300 dark:from-brand-600 dark:to-brand-300 transition-[filter]"
                        style={{ height: `${creditH}%`, ['--d' as any]: `${300 + i * 60}ms` }}
                      />
                      <div
                        className="dx-bar w-2.5 sm:w-3.5 rounded-full bg-zinc-300 dark:bg-white/15 transition-[filter]"
                        style={{ height: `${debitH}%`, ['--d' as any]: `${340 + i * 60}ms` }}
                      />
                    </div>
                    <span className={`mt-2 text-[11px] font-semibold ${isToday ? 'text-zinc-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent activity */}
        <div className={`dx-reveal lg:col-span-5 order-1 lg:order-2 overflow-hidden ${cardBase}`} style={{ ['--d' as any]: '60ms' }}>
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06] px-4 sm:px-5 py-4">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <Receipt className="h-4 w-4 text-zinc-900 dark:text-white" /> Recent activity
            </h3>
            <Link to="/dashboard/transactions" className="group inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 dark:text-white">
              View all <ArrowRight className="h-3.5 w-3.5 transition-transform" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {transactions.length > 0 ? (
              transactions.slice(0, 4).map((row, idx) => {
                const type = row.type || 'Transaction';
                const amount = Number(row.amount || 0);
                const parsedDate = safeParseDate(row.date);
                const date = parsedDate
                  ? parsedDate.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                  : row.date || '-';
                const isCredit = ['deposit', 'first weekly roi', 'weekly roi', 'credit', 'daily income'].includes(type.toLowerCase());

                return (
                  <button
                    key={row.id || idx}
                    type="button"
                    onClick={() => setSelectedReceipt(row)}
                    className="dx-reveal group flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors"
                    style={{ ['--d' as any]: `${200 + idx * 70}ms` }}
                    title="View receipt"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform ${
                        isCredit ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}>
                        {isCredit ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold capitalize">{type}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{date}</p>
                      </div>
                    </div>
                    <p className={`shrink-0 text-sm font-bold tabular-nums ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {isCredit ? '+' : '-'}{formatNaira(Math.abs(amount))}
                    </p>
                  </button>
                );
              })
            ) : (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900/[0.06] dark:bg-white/10 text-zinc-900">
                  <Receipt className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold">No activity yet</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Fund your wallet to get started.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. FUND WALLET MODAL */}
      {/* ======================================================== */}
      {fundWalletOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 dx-backdrop"
            onClick={() => setFundWalletOpen(false)}
          ></div>

          {/* Sheet */}
          <div className="dx-sheet relative z-50 bg-white dark:bg-[#141417] w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl p-6 max-h-[90vh] overflow-y-auto transition-colors duration-300 border border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setFundWalletOpen(false)}
              className="absolute top-5 right-5 text-gray-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              className="w-11 h-11 flex items-center justify-center rounded-xl mb-4 bg-zinc-900/[0.06] dark:bg-white/10"
              
            >
              <ArrowDownLeft className="w-5 h-5 text-zinc-900 dark:text-white" />
            </div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Fund your wallet</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              Choose how you want to fund
            </p>

            {va?.enabled && va.status === 'active' && va.account && (
              <div className="mt-5">
                <AccountDetails account={va.account} sandbox={va.sandbox} compact />
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {va?.enabled && va.status !== 'active' && (
                <button
                  type="button"
                  onClick={() => { setFundWalletOpen(false); navigate('/dashboard/deposit'); }}
                  className="w-full flex items-center justify-between border border-slate-200 dark:border-white/15 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-left text-sm font-semibold text-gray-800 dark:text-white">
                    <Building2 className="w-5 h-5 shrink-0 text-gray-500 dark:text-slate-400" />
                    <span>
                      {va.status === 'pending' ? 'Your account number is being verified' : 'Get your own account number'}
                      <span className="block text-[11px] font-medium text-gray-500 dark:text-slate-400">
                        {va.status === 'pending' ? 'Tap to check' : 'A permanent bank account in your name — transfer any time'}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-gray-400" />
                </button>
              )}
              {canCard && (
                <button
                  type="button"
                  onClick={() => { setPayMethod('card'); setCardError(''); setFundWalletOpen(false); setCardModalOpen(true); }}
                  className="w-full flex items-center justify-between border border-slate-200 dark:border-white/15 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-gray-800 dark:text-white">
                    <CreditCard className="w-5 h-5 text-gray-500 dark:text-slate-400" />
                    Pay with card
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-gray-400" />
                </button>
              )}
              {canBank && (
                <button
                  type="button"
                  onClick={() => { setPayMethod('bank_transfer'); setCardError(''); setFundWalletOpen(false); setCardModalOpen(true); }}
                  className="w-full flex items-center justify-between border border-slate-200 dark:border-white/15 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-left text-sm font-semibold text-gray-800 dark:text-white">
                    <Building2 className="w-5 h-5 shrink-0 text-gray-500 dark:text-slate-400" />
                    <span>
                      One-time transfer
                      <span className="block text-[11px] font-medium text-gray-500 dark:text-slate-400">Get an account number for this payment</span>
                    </span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-gray-400" />
                </button>
              )}
              {canDsocio && (
                <button
                  type="button"
                  onClick={() => { setFundWalletOpen(false); navigate('/dashboard/deposit'); }}
                  className="w-full flex items-center justify-between border border-slate-200 dark:border-white/15 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-left text-sm font-semibold text-gray-800 dark:text-white">
                    <CreditCard className="w-5 h-5 shrink-0 text-gray-500 dark:text-slate-400" />
                    <span>
                      Pay with DsocioPay
                      <span className="block text-[11px] font-medium text-gray-500 dark:text-slate-400">Card, transfer, your own account number or USDT</span>
                    </span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-gray-400" />
                </button>
              )}
              {online && va && !va.enabled && !canCard && !canBank && !canDsocio && (
                <p className="rounded-xl border border-slate-200 dark:border-white/15 px-4 py-3.5 text-sm text-gray-500 dark:text-slate-400">
                  Online payments are unavailable right now.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => { setFundWalletOpen(false); navigate('/dashboard/deposit'); }}
              className="w-full mt-5 text-sm font-semibold text-gray-800 dark:text-white bg-gray-100 dark:bg-white/10 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
            >
              More deposit options
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 9. CARD PAYMENT MODAL */}
      {/* ======================================================== */}
      {cardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 dx-backdrop"
            onClick={() => setCardModalOpen(false)}
          ></div>

          {/* Modal Container */}
          <div className="dx-sheet relative z-50 bg-white dark:bg-[#141417] w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl p-6 max-h-[90vh] overflow-y-auto transition-colors duration-300 border border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setCardModalOpen(false)}
              className="absolute top-5 right-5 text-gray-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              className="w-11 h-11 flex items-center justify-center rounded-xl mb-4 bg-zinc-900/[0.06] dark:bg-white/10"
              
            >
              {payMethod === 'card' ? <CreditCard className="w-5 h-5 text-zinc-900 dark:text-white" /> : <Building2 className="w-5 h-5 text-zinc-900 dark:text-white" />}
            </div>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{payMethod === 'card' ? 'Pay with card' : 'Pay by bank transfer'}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {payMethod === 'card'
                ? 'Enter an amount. You will pay on a secure page with your debit card.'
                : 'Enter an amount. You will get an account number to transfer the exact amount to.'}
            </p>

            {cardError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 text-xs font-semibold">
                {cardError}
              </div>
            )}

            <label className="block text-sm font-medium text-gray-700 dark:text-white mt-5 mb-2">
              Amount to Fund
            </label>

            <div className="flex items-center gap-2 border border-gray-300 dark:border-white/15 rounded-xl px-4 py-3 dark:bg-white/[0.04]">
              <span className="text-gray-400 dark:text-slate-400 font-semibold">₦</span>
              <input
                type="number"
                min={online?.min ?? 100}
                value={cardAmount}
                onChange={(e) => setCardAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full bg-transparent outline-none text-sm font-semibold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500"
              />
            </div>

            <button
              type="button"
              disabled={cardSubmitting}
              onClick={handleCardPayment}
              className="w-full mt-6 dx-accent text-white font-semibold py-3.5 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              {cardSubmitting ? 'Opening secure payment…' : 'Continue to Pay'}
            </button>
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      <TransactionReceiptModal
        isOpen={!!selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        transaction={selectedReceipt}
        currentUser={user}
      />
    </div>
  );
};
