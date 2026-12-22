import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { useSiteName } from '../brand/BrandLogo';
import { useAuth, getRoleHomePath } from '../../context/AuthContext';

/* ------------------------------------------------------------------ */
/* Split hero: copy + buttons on the left, app mockup on the right.    */
/* Works in light and dark mode (every colour has a dark: pair).       */
/* ------------------------------------------------------------------ */

const STATS = [
  { value: '150k+', label: 'Members' },
  { value: '11k+', label: 'Orders delivered' },
  { value: '4,000+', label: 'Services' },
];

const SERVICES = [
  { label: 'Boost', icon: Rocket },
  { label: 'Numbers', icon: Smartphone },
  { label: 'Accounts', icon: ShoppingBag },
  { label: 'Bills', icon: Receipt },
];

const ORDERS = [
  { icon: FaInstagram, iconBg: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]', title: 'Instagram Followers', meta: '1,000 · ₦1,850', done: true },
  { icon: FaTiktok, iconBg: 'bg-black', title: 'TikTok Views', meta: '10,000 · ₦900', done: true },
  { icon: FaWhatsapp, iconBg: 'bg-[#25D366]', title: 'WhatsApp OTP', meta: 'Number · ₦650', done: false },
];

/** The phone on the right: a picture of the app, not a working screen */
const HeroVisual: React.FC<{ site: string }> = ({ site }) => (
  <div className="relative mx-auto w-full max-w-[460px] py-6 select-none" aria-hidden>
    {/* glow behind the phone */}
    <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB]/20 blur-3xl dark:bg-[#2563EB]/40" />

    {/* phone */}
    <div className="relative mx-auto w-[280px] sm:w-[310px] rounded-[46px] border-[10px] border-[#0F172A] bg-[#0F172A] shadow-[0_40px_90px_-30px_rgba(37,99,235,0.55)] dark:border-[#1E293B] dark:bg-[#1E293B]">
      <div className="relative overflow-hidden rounded-[36px] bg-[#F6F8FF] dark:bg-[#070C1C]">
        {/* notch */}
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#0F172A] dark:bg-[#1E293B]" />

        <div className="px-4 pb-5 pt-10">
          {/* header */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Good morning</div>
              <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">Welcome to {site}</div>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#2563EB] shadow-sm dark:bg-white/10 dark:text-[#93C5FD]">
              <Bell className="h-4 w-4" />
            </span>
          </div>

          {/* wallet card */}
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] p-4 text-white shadow-lg shadow-[#2563EB]/40">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75">Wallet balance</div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight">₦24,500.00</div>
            <div className="mt-3 flex gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-bold text-[#1D4ED8]">
                <Plus className="h-3 w-3" /> Fund wallet
              </span>
              <span className="inline-flex items-center rounded-lg bg-white/15 px-2.5 py-1.5 text-[10px] font-bold">History</span>
            </div>
          </div>

          {/* services */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {SERVICES.map(({ label, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center gap-1.5 rounded-xl bg-white py-2.5 shadow-sm dark:bg-white/5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#2563EB]/25 dark:text-[#93C5FD]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[9px] font-bold text-[#334155] dark:text-[#CBD5E1]">{label}</span>
              </div>
            ))}
          </div>

          {/* orders */}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0F172A] dark:text-white">Recent orders</span>
            <span className="text-[10px] font-semibold text-[#2563EB] dark:text-[#93C5FD]">See all</span>
          </div>
          <div className="mt-2 space-y-2">
            {ORDERS.map(({ icon: Icon, iconBg, title, meta, done }) => (
              <div key={title} className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 shadow-sm dark:bg-white/5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold text-[#0F172A] dark:text-white">{title}</div>
                  <div className="text-[9px] text-[#64748B] dark:text-[#94A3B8]">{meta}</div>
                </div>
                {done ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Done
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-400">
                    <Clock className="h-3 w-3" /> Live
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* floating cards */}
    <div className="animate-float-bob absolute right-0 top-16 hidden sm:flex items-center gap-2.5 rounded-2xl border border-black/5 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-[#2563EB]/15 dark:border-white/10 dark:bg-[#0F172A]/95">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black text-white">
        <FaTiktok className="h-4 w-4" />
      </span>
      <div>
        <div className="text-xs font-extrabold text-[#0F172A] dark:text-white">+12,400 views</div>
        <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Delivered in 3m</div>
      </div>
    </div>

    <div className="animate-float-bob-reverse absolute -left-2 bottom-24 hidden sm:block rounded-2xl border border-black/5 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-[#2563EB]/15 dark:border-white/10 dark:bg-[#0F172A]/95">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#93C5FD]">OTP received</div>
      <div className="mt-1.5 flex gap-1">
        {['4', '8', '2', '1'].map((d, i) => (
          <span key={i} className="flex h-7 w-6 items-center justify-center rounded-md bg-[#2563EB]/10 text-sm font-extrabold text-[#0F172A] dark:bg-white/10 dark:text-white">
            {d}
          </span>
        ))}
      </div>
    </div>
  </div>
);

export const Hero: React.FC = () => {
  const site = useSiteName();
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = getRoleHomePath(user?.role);

  return (
    <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 overflow-hidden">
      {/* Background: glow orbs + blue grid, fading out at the bottom */}
      <div
        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
        style={{ maskImage: 'linear-gradient(to bottom, black 70%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, black 70%, transparent)' }}
      >
        <div className="neon-orb left-[25%] top-[12%] h-[320px] w-[520px] bg-[#2563EB]/15 dark:bg-[#2563EB]/40" />
        <div className="neon-orb left-[78%] top-[30%] h-[300px] w-[300px] bg-[#3B82F6]/15 dark:bg-[#1D4ED8]/35" style={{ animationDelay: '-4s' }} />
        <div
          className="absolute inset-0 opacity-70 dark:opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(96,165,250,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(96,165,250,0.12) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse at 50% 40%, black 25%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%, black 25%, transparent 72%)',
          }}
        />
      </div>

      <div className="relative z-10 grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
        {/* ============ LEFT: content ============ */}
        <div className="text-center lg:text-left">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-[#2563EB]/15 bg-white/80 px-4 py-1.5 shadow-sm dark:border-white/15 dark:bg-[#141417]/90 dark:shadow-none">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F172A] dark:text-[#E4E4E7]">
              Boosting · Accounts · Numbers · Bills
            </span>
          </div>

          <h1
            style={{ animationDelay: '70ms' }}
            className="animate-fade-up mt-6 font-extrabold text-4xl sm:text-5xl lg:text-[46px] xl:text-[54px] leading-[1.08] tracking-tight text-[#0F172A] dark:text-white"
          >
            Boost, verify &amp; pay bills
            <br />
            <span className="text-silver-shimmer">all from one naira wallet</span>
          </h1>

          <p
            style={{ animationDelay: '140ms' }}
            className="animate-fade-up mt-6 text-base sm:text-lg text-[#475569] dark:text-[#A1A1AA] max-w-xl mx-auto lg:mx-0 leading-relaxed"
          >
            Instant social boosting, virtual numbers, premium accounts and everyday bill payments. Fund your {site} wallet once and
            get everything delivered in minutes.
          </p>

          <div
            style={{ animationDelay: '210ms' }}
            className="animate-fade-up mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5"
          >
            <Link
              to="/services"
              className="btn-sheen w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-13 px-7 rounded-xl bg-brand text-white text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all group"
            >
              <span>Explore the marketplace</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to={isAuthenticated ? dashboardPath : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-13 px-6 rounded-xl border border-[#0F172A]/15 bg-white/80 text-[#0F172A] dark:border-white/15 dark:bg-[#141417]/80 dark:text-[#E4E4E7] text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors hover:border-[#2563EB]/50"
            >
              {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              <span>{isAuthenticated ? 'Dashboard' : 'Create account'}</span>
            </Link>
          </div>

          {/* stats */}
          <div
            style={{ animationDelay: '280ms' }}
            className="animate-fade-up mt-10 grid max-w-md grid-cols-3 gap-3 mx-auto lg:mx-0"
          >
            {STATS.map((s) => (
              <div key={s.label} className="rounded-2xl border border-[#2563EB]/10 bg-white/70 px-3 py-3.5 text-center lg:text-left dark:border-white/10 dark:bg-[#141417]/85">
                <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">{s.value}</div>
                <div className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-[#64748B] dark:text-[#A1A1AA]">{s.label}</div>
              </div>
            ))}
          </div>

          {/* trust */}
          <div
            style={{ animationDelay: '350ms' }}
            className="animate-fade-up mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs font-medium text-[#475569] dark:text-[#A1A1AA]"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#93C5FD]" />
              Verified sellers only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#93C5FD]" />
              Escrow-protected payments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#93C5FD]" />
              Easy cancellation
            </span>
          </div>
        </div>

        {/* ============ RIGHT: image ============ */}
        <div style={{ animationDelay: '200ms' }} className="animate-fade-up">
          <HeroVisual site={site} />
        </div>
      </div>
    </section>
  );
};

export default Hero;
