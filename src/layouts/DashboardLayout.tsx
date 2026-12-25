import React, { useState, useEffect, useRef } from 'react';
import { ServiceLink } from '../components/common/ServiceLink';
import { Link, useLocation, Navigate } from 'react-router-dom';
import { AnimatedOutlet } from '../components/motion/AnimatedOutlet';
import { motion } from 'framer-motion';
import { SupportChatWidget } from '../components/support/SupportChat';
import { TelegramSupport } from '../components/support/TelegramSupport';
import { useAuth } from '../context/AuthContext';
import { secureStorage } from '../utils/secureStorage';
import { getAvatarUrl, handleAvatarError } from '../utils/avatar';
import { useTheme } from '../context/ThemeContext';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { dashboardService } from '../services/api';
import { useCountUp } from '../hooks/useCountUp';
import {
  Home,
  ArrowDownLeft,
  ArrowRightLeft,
  User,
  ShieldCheck,
  Bell,
  LogOut,
  ChevronDown,
  HelpCircle,
  BarChart3,
  Users,
  Settings,
  Lock,
  KeyRound,
  Moon,
  Sun,
  Menu,
  Fingerprint,
  Wallet,
  Plus,
  Eye,
  EyeOff,
  ChevronRight,
  Rocket,
  ShoppingBag,
  Store,
  Smartphone,
  Cpu,
  Gift,
  PlaneTakeoff,
  BadgeCheck,
  AudioLines,
  Receipt,
  Package,
  History,
} from 'lucide-react';
import { BrandLogo, useSiteName } from '../components/brand/BrandLogo';

type NavItem = {
  to: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
  /** shows a "Soon" tag (service not open yet) */
  soon?: boolean;
};

export const DashboardLayout: React.FC = () => {
  const site = useSiteName();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  const [securityMenuOpen, setSecurityMenuOpen] = useState(false);
  const [historyMenuOpen, setHistoryMenuOpen] = useState(false);
  const [analyticsMenuOpen, setAnalyticsMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [sidebarBalance, setSidebarBalance] = useState<number>(Number(user?.funds || 0));
  const [hideBalance, setHideBalance] = useState(false);

  const animatedBalance = useCountUp(sidebarBalance, 1400);

  // Header: glass-on-scroll + account dropdown
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const onDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setProfileOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileOpen]);

  useEffect(() => { setProfileOpen(false); }, [location.pathname]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await dashboardService.getStats();
        const data = res.data?.data || res.data;
        const count = data?.unreadCount;
        if (data?.availableBalance !== undefined) {
          setSidebarBalance(Number(data.availableBalance || 0));
        }
        const lastRead = Number(localStorage.getItem('user_last_read_notif_time') || 0);
        if (lastRead > 0 && Date.now() - lastRead < 24 * 60 * 60 * 1000) {
          setUnreadCount(0);
        } else if (count !== undefined) {
          setUnreadCount(Number(count || 0));
        }
      } catch {
        // silent fallback
      }
    };
    fetchStats();
  }, [location.pathname]);

  useEffect(() => {
    if (
      location.pathname.startsWith('/dashboard/transaction-pin') ||
      location.pathname.startsWith('/dashboard/change-password') ||
      location.pathname.startsWith('/dashboard/biometrics')
    ) {
      setSecurityMenuOpen(true);
    }
    if (location.pathname.startsWith('/dashboard/transactions') || location.pathname.startsWith('/dashboard/orders')) {
      setHistoryMenuOpen(true);
    }
    if (location.pathname.startsWith('/dashboard/analytics') || location.pathname.startsWith('/dashboard/referral')) {
      setAnalyticsMenuOpen(true);
    }
  }, [location.pathname]);

  const token = secureStorage.getAuthToken();
  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const handleResetNotifications = () => {
    localStorage.setItem('user_last_read_notif_time', Date.now().toString());
    setUnreadCount(0);
    dashboardService.getTransactions(true).catch(() => {});
  };

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const sections: { title: string; items: NavItem[] }[] = [
    {
      title: 'Buy',
      items: [
        { to: '/dashboard/boost', label: 'Boost Account', icon: Rocket },
        { to: '/dashboard/buy-account', label: 'Buy Account', icon: ShoppingBag },
        { to: '/dashboard/store-accounts', label: 'Store Accounts', icon: Store },
        { to: '/dashboard/buy-number', label: 'Buy Number', icon: Smartphone },
        { to: '/dashboard/pay-bills', label: 'Pay Bills', icon: Receipt },
        { to: '/dashboard/esim', label: 'eSIM', icon: Cpu },
        { to: '/dashboard/gifts', label: 'Sending of Gifts', icon: Gift },
        { to: '/dashboard/flights', label: 'Flight Tickets', icon: PlaneTakeoff },
        { to: '/dashboard/verification', label: 'Verification', icon: BadgeCheck },
        { to: '/dashboard/voice-notes', label: 'Voice Notes', icon: AudioLines },
      ],
    },
    {
      title: 'Wallet',
      items: [
        { to: '/dashboard/deposit', label: 'Add Funds', icon: ArrowDownLeft },
      ],
    },
  ];

  const analyticsItems: NavItem[] = [
    { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/dashboard/referral', label: 'Referral', icon: Users },
  ];

  const historyItems: NavItem[] = [
    { to: '/dashboard/transactions', label: 'Transactions', icon: ArrowRightLeft },
    { to: '/dashboard/orders', label: 'Orders', icon: Package },
  ];

  const securityItems: NavItem[] = [
    { to: '/dashboard/transaction-pin', label: 'Transaction PIN', icon: Lock },
    { to: '/dashboard/change-password', label: 'Change Password', icon: KeyRound },
    { to: '/dashboard/biometrics', label: 'Biometrics', icon: Fingerprint },
  ];

  const renderNavLink = (item: NavItem, small = false) => {
    const active = isActive(item.to);
    const Icon = item.icon;
    return (
      <ServiceLink
        key={item.to}
        to={item.to}
        onClick={item.to === '/dashboard/notifications' ? handleResetNotifications : undefined}
        className={`dx-nav-item group relative flex items-center gap-3 rounded-xl px-3 ${small ? 'py-2' : 'py-2.5'} text-sm ${
          active
            ? 'bg-zinc-900/[0.06] dark:bg-white/10 dark:bg-white/[0.06] text-slate-900 dark:text-white font-semibold'
            : 'text-slate-600 dark:text-slate-400 font-medium'
        }`}
      >
        {active && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full dx-accent" />
        )}
        <span
          className={`flex ${small ? 'h-7 w-7' : 'h-8 w-8'} items-center justify-center rounded-full shrink-0 transition-all duration-300 ${
            active
              ? 'dx-accent text-white shadow-lg shadow-black/15'
              : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
          }`}
        >
          <Icon className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        </span>
        <span className="truncate">{item.label}</span>
        {item.soon && (
          <span className="ml-auto rounded-full bg-brand/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand">Soon</span>
        )}
        {!!item.badge && item.badge > 0 && (
          <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-brand dark:bg-brand dark:text-white text-white text-[10px] font-bold flex items-center justify-center">
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </ServiceLink>
    );
  };

  const renderDropdown = (
    title: string | null,
    label: string,
    Icon: React.ElementType,
    items: NavItem[],
    open: boolean,
    toggle: () => void,
    delay: string
  ) => {
    const childActive = items.some((i) => isActive(i.to));
    return (
      <div className={title ? 'dx-reveal mt-5' : 'mt-0.5'} style={title ? { ['--d' as any]: delay } : undefined}>
        {title && <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">{title}</p>}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={`dx-nav-item group w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
            childActive ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium text-slate-600 dark:text-slate-400'
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              childActive ? 'dx-accent shadow-lg shadow-black/15' : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span>{label}</span>
          <ChevronDown className={`ml-auto h-4 w-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>
        <div className={`grid transition-all duration-300 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="mt-1 ml-4 pl-3 border-l border-slate-200 dark:border-white/[0.08] space-y-0.5">
              {items.map((item) => renderNavLink(item, true))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const pageTitles: [string, string][] = [
    ['/dashboard/deposit', 'Add Funds'],
    ['/dashboard/boost', 'Boost Account'],
    ['/dashboard/buy-account', 'Buy Account'],
    ['/dashboard/buy-number', 'Buy Number'],
    ['/dashboard/pay-bills', 'Pay Bills'],
    ['/dashboard/orders', 'Orders'],
    ['/dashboard/support', 'Support'],
    ['/dashboard/analytics', 'Analytics'],
    ['/dashboard/referral', 'Referral'],
    ['/dashboard/transactions', 'Transactions'],
    ['/dashboard/profile', 'Profile'],
    ['/dashboard/notifications', 'Notifications'],
    ['/dashboard/transaction-pin', 'Transaction PIN'],
    ['/dashboard/change-password', 'Change Password'],
    ['/dashboard/biometrics', 'Biometrics'],
    ['/dashboard/menu', 'Menu'],
  ];
  const pageTitle = pageTitles.find(([path]) => location.pathname.startsWith(path))?.[1] || 'Overview';

  const iconBtn =
    'group relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300 transition-all duration-300 active:scale-90';

  const mobileTabs: NavItem[] = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/dashboard/deposit', label: 'Fund', icon: ArrowDownLeft },
    { to: '/dashboard/boost', label: 'Boost', icon: Rocket },
    { to: '/dashboard/transactions', label: 'History', icon: ArrowRightLeft },
    { to: '/dashboard/menu', label: 'Menu', icon: Menu },
  ];

  const menuActive =
    ['/dashboard/menu', '/dashboard/profile', '/dashboard/transaction-pin', '/dashboard/change-password', '/dashboard/biometrics'].some((p) =>
      location.pathname.startsWith(p)
    );

  const formattedSidebarBalance = `₦${animatedBalance.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09090b] dark:text-white transition-colors duration-500 font-sans">
      {/* Ambient aurora (fixed, behind everything) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-0" aria-hidden="true">
        <div className="dx-orb -top-40 left-1/3 h-[28rem] w-[28rem] bg-zinc-300/30 dark:bg-zinc-500/10" />
        <div className="dx-orb top-1/2 -right-40 h-[26rem] w-[26rem] bg-zinc-200/40 dark:bg-white/[0.04]" style={{ animationDelay: '-5s' }} />
        <div className="dx-orb -bottom-40 left-0 h-[22rem] w-[22rem] bg-zinc-300/30 dark:bg-zinc-600/10" style={{ animationDelay: '-9s' }} />
      </div>

      {/* ========================================== */}
      {/* DESKTOP SIDEBAR */}
      {/* ========================================== */}
      <aside className="hidden md:flex fixed top-0 left-0 z-[60] h-screen w-64 lg:w-72 flex-col border-r border-slate-200/80 dark:border-white/[0.06] bg-white/80 dark:bg-[#0f0f11]/90">
        {/* Logo + theme */}
        <div className="flex h-20 items-center justify-between px-5 border-b border-slate-200/80 dark:border-white/[0.06]">
          <Link to="/dashboard" className="flex items-center">
            <BrandLogo imgClassName="max-h-12 h-10" wordmarkSize="text-2xl" />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 transition-all"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Balance card */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
          <div className="dx-reveal relative overflow-hidden rounded-2xl p-4 dx-silver shadow-xl shadow-black/10 ring-1 ring-black/5 dark:ring-white/10">
            <div className="absolute inset-0 dx-dots text-black/10 dark:text-white/10" />
            <div className="relative flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-600 dark:text-zinc-300">
                <Wallet className="h-3.5 w-3.5" /> Your balance
              </span>
              <button
                type="button"
                onClick={() => setHideBalance((v) => !v)}
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                className="text-zinc-500 dark:text-zinc-400 transition-colors"
              >
                {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="relative mt-2 flex items-end justify-between gap-2">
              <p
                className={`text-xl lg:text-2xl font-extrabold tracking-tight truncate transition-all duration-300 ${hideBalance ? 'dx-balance-blur' : ''}`}
                aria-hidden={hideBalance}
              >
                {formattedSidebarBalance}
              </p>
              <Link
                to="/dashboard/deposit"
                className="flex shrink-0 items-center gap-1 rounded-full dx-accent shadow-md shadow-black/20 px-3 py-1.5 text-xs font-semibold transition-all"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Link>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-hide px-3 py-4">
          {renderNavLink({ to: '/dashboard', label: 'Home', icon: Home })}

          {sections.map((section, si) => (
            <React.Fragment key={section.title}>
              <div className="dx-reveal mt-5" style={{ ['--d' as any]: `${(si + 1) * 70}ms` }}>
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                  {section.title}
                </p>
                <div className="space-y-0.5">{section.items.map((item) => renderNavLink(item))}</div>

                {/* History (collapsible) — inside Wallet, under Add Funds */}
                {section.title === 'Wallet' &&
                  renderDropdown(null, 'History', History, historyItems, historyMenuOpen, () => setHistoryMenuOpen((v) => !v), '0ms')}
              </div>
            </React.Fragment>
          ))}

          {/* Account: Analytics (▾ Analytics · Referral), Profile, Notifications, Support, Settings (▾) */}
          <div className="dx-reveal mt-5" style={{ ['--d' as any]: '240ms' }}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">Account</p>
            <div className="space-y-0.5">
              {renderDropdown(null, 'Analytics & Referral', BarChart3, analyticsItems, analyticsMenuOpen, () => setAnalyticsMenuOpen((v) => !v), '0ms')}
              {renderNavLink({ to: '/dashboard/profile', label: 'Profile', icon: User })}
              {renderNavLink({ to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: unreadCount })}
              {renderNavLink({ to: '/dashboard/support', label: 'Support', icon: HelpCircle })}
              {renderDropdown(null, 'Settings', Settings, securityItems, securityMenuOpen, () => setSecurityMenuOpen((v) => !v), '0ms')}
            </div>
          </div>
        </nav>

        {/* Footer: user chip + logout */}
        <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.06]">
          <div className="flex items-center gap-3 rounded-2xl bg-slate-100/70 dark:bg-white/[0.04] p-2.5">
            <div className="h-9 w-9 rounded-full p-[2px] dx-silver-ring shrink-0">
              <img
                src={getAvatarUrl(user?.image, user?.kyc_selfie)}
                alt="Profile"
                className="h-full w-full rounded-full object-cover bg-slate-200 dark:bg-slate-800"
                onError={handleAvatarError}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold capitalize">{user?.firstname || user?.username}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">@{user?.username}</p>
            </div>
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              title="Logout"
              aria-label="Logout"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500">
            v1.1.1 · © {new Date().getFullYear()} {site} 
          </p>
        </div>
      </aside>

      {/* ========================================== */}
      {/* MAIN VIEWPORT */}
      {/* ========================================== */}
      <div className="relative z-10 md:ml-64 lg:ml-72 flex min-h-screen flex-col overflow-x-hidden">
        {/* ================= HEADER ================= */}
        <header
          className={`sticky top-0 z-30 transition-all duration-500 ${
            scrolled
              ? 'bg-white/75 dark:bg-[#09090b]/75 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.15)]'
              : 'bg-transparent'
          }`}
        >
          <div className="mx-auto flex h-16 sm:h-[72px] max-w-[1280px] items-center justify-between gap-3 px-3 sm:px-6">
            {/* Left: logo (mobile) / breadcrumb + page title */}
            <div className="flex min-w-0 items-center gap-3">
              <Link to="/dashboard" className="md:hidden shrink-0">
                <BrandLogo imgClassName="h-6 sm:h-8 !max-w-[104px] sm:!max-w-[150px]" wordmarkSize="text-base sm:text-lg" />
              </Link>
              <span className="hidden sm:block md:hidden h-6 w-px bg-zinc-200 dark:bg-white/10" />
              <div key={pageTitle} className="dx-reveal hidden sm:block min-w-0">
                
                <h1 className="truncate text-base sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                  {pageTitle}
                </h1>
              </div>
            </div>

            {/* Right: balance, theme, notifications, account */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <div className="inline-flex min-w-0 items-center gap-1 sm:gap-1.5 rounded-full border border-zinc-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] py-1 pl-2.5 sm:pl-3 pr-1 text-[11px] sm:text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                <Wallet className="hidden sm:block h-3.5 w-3.5 shrink-0" />
                <span
                  className={`max-w-[6.5rem] sm:max-w-[9rem] truncate font-extrabold tabular-nums text-zinc-900 dark:text-white transition-all duration-300 ${hideBalance ? 'dx-balance-blur' : ''}`}
                  aria-hidden={hideBalance}
                >
                  {formattedSidebarBalance}
                </span>
                <button
                  type="button"
                  onClick={() => setHideBalance((v) => !v)}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                  className="p-0.5 text-zinc-400"
                >
                  {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <Link
                  to="/dashboard/deposit"
                  aria-label="Add funds"
                  title="Add funds"
                  className="dx-accent flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Link>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light mode' : 'Dark mode'}
                className={iconBtn}
              >
                <span key={isDark ? 'sun' : 'moon'} className="dx-sheet flex">
                  {isDark ? <Sun className="h-4 w-4 transition-transform duration-500" /> : <Moon className="h-4 w-4 transition-transform duration-500" />}
                </span>
              </button>

              <Link to="/dashboard/notifications" onClick={handleResetNotifications} title="Notifications" aria-label="Notifications" className={iconBtn}>
                <Bell className="h-4 w-4 origin-top transition-transform duration-300" />
                {unreadCount > 0 && (
                  <span className="dx-pulse-ring absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand dark:bg-brand px-1 text-[10px] font-bold text-white dark:text-white ring-2 ring-white dark:ring-[#09090b]">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* Account dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="flex items-center gap-2 rounded-full border border-zinc-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] p-1 sm:pr-3 transition-all duration-300 active:scale-95"
                >
                  <span className="relative h-8 w-8 rounded-full p-[2px] dx-silver-ring shrink-0">
                    <img
                      src={getAvatarUrl(user?.image, user?.kyc_selfie)}
                      alt="Profile"
                      className="h-full w-full rounded-full object-cover bg-zinc-200 dark:bg-zinc-800"
                      onError={handleAvatarError}
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#09090b]" />
                  </span>
                  <span className="hidden sm:block max-w-[110px] truncate text-sm font-semibold capitalize text-zinc-900 dark:text-white">
                    {user?.firstname || user?.username}
                  </span>
                  <ChevronDown className={`hidden sm:block h-4 w-4 text-zinc-400 transition-transform duration-300 ${profileOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="dx-sheet absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#141417]/95 shadow-2xl shadow-black/15"
                  >
                    <div className="dx-silver relative px-4 py-4">
                      <div className="absolute inset-0 dx-dots text-black/10 dark:text-white/10" />
                      <p className="relative truncate text-sm font-bold capitalize">
                        {[user?.firstname, user?.lastname].filter(Boolean).join(' ') || user?.username}
                      </p>
                      <p className="relative truncate text-xs opacity-70">@{user?.username}</p>
                    </div>
                    <div className="p-1.5">
                      {[
                        { to: '/dashboard/profile', label: 'Profile', icon: User },
                        { to: '/dashboard/transaction-pin', label: 'Security', icon: ShieldCheck },
                        { to: '/dashboard/support', label: 'Help & Support', icon: HelpCircle },
                      ].map((item, i) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            role="menuitem"
                            className="dx-reveal group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-colors"
                            style={{ ['--d' as any]: `${i * 40}ms` }}
                          >
                            <Icon className="h-4 w-4 text-zinc-400 transition-colors" />
                            {item.label}
                            <ChevronRight className="ml-auto h-4 w-4 text-zinc-300 dark:text-zinc-600 transition-transform" />
                          </Link>
                        );
                      })}
                    </div>
                    <div className="border-t border-zinc-200 dark:border-white/[0.06] p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => { setProfileOpen(false); setLogoutModalOpen(true); }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Silver shimmer line, visible once scrolled */}
          <div
            className={`h-px w-full bg-gradient-to-r from-transparent via-zinc-400 dark:via-white/40 to-transparent bg-[length:200%_100%] transition-opacity duration-500 ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ animation: 'dxGradientPan 6s ease infinite' }}
          />
        </header>

        {/* Page content */}
        <main className="flex-1 mx-auto w-full max-w-[1280px] px-3 sm:px-6 py-5 pb-28 md:pb-10">
          <AnimatedOutlet />
        </main>

        <SupportChatWidget />
        <TelegramSupport />

        {/* ========================================== */}
        {/* MOBILE FLOATING DOCK */}
        {/* ========================================== */}
        <nav className="md:hidden fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] inset-x-3 z-40">
          <div className="dx-glass mx-auto max-w-md flex items-center justify-around rounded-[1.75rem] px-1.5 py-1.5">
            {mobileTabs.map((tab) => {
              const active = tab.to === '/dashboard/menu' ? menuActive : isActive(tab.to);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`relative flex flex-1 flex-col items-center justify-center gap-1 rounded-[1.35rem] py-2 transition-colors duration-300 active:scale-90 ${
                    active ? 'text-brand dark:text-brand' : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dx-glass-lens"
                      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
                      className="dx-glass-lens absolute inset-0 rounded-[1.35rem]"
                    />
                  )}
                  <Icon className={`relative h-[18px] w-[18px] transition-transform duration-300 ${active ? 'scale-110' : ''}`} strokeWidth={active ? 2.4 : 2} />
                  <span className={`relative text-[10px] leading-none ${active ? 'font-bold' : 'font-semibold'}`}>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={logout}
      />
    </div>
  );
};
