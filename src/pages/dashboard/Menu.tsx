import React, { useState, useEffect } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { useSiteName } from '../../components/brand/BrandLogo';
import { Link } from 'react-router-dom';
import { userService } from '../../services/api';
import { getAvatarUrl, handleAvatarError } from '../../utils/avatar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { LogoutConfirmModal } from '../../components/common/LogoutConfirmModal';
import {
  User,
  KeyRound,
  Lock,
  Moon,
  Sun,
  ShieldCheck,
  Headphones,
  BarChart3,
  Users,
  Info,
  ChevronRight,
  LogOut,
  Fingerprint,
  Rocket,
  ShoppingBag,
  Smartphone,
  Receipt,
  Package,
  Cpu,
  Gift,
  PlaneTakeoff, BadgeCheck, AudioLines
} from 'lucide-react';

type Row = { to: string; icon: React.ElementType; title: string; desc?: string; soon?: boolean };

const RowLink: React.FC<{ row: Row; delay: number }> = ({ row, delay }) => {
  const Icon = row.icon;
  return (
    <Link
      to={row.to}
      className="dx-reveal flex items-center justify-between gap-3 p-4 transition-colors active:bg-zinc-50 dark:active:bg-white/[0.04]"
      style={{ ['--d' as any]: `${delay}ms` }}
    >
      <span className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/[0.07] dark:text-white">
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-white">{row.title}</span>
          {row.desc && <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{row.desc}</span>}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
    </Link>
  );
};

const Group: React.FC<{ title: string; delay: number; children: React.ReactNode }> = ({ title, delay, children }) => (
  <section className="dx-reveal" style={{ ['--d' as any]: `${delay}ms` }}>
    <p className="mb-2.5 ml-1 text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">{title}</p>
    <div className="divide-y divide-zinc-100 overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:divide-white/[0.05] dark:border-white/[0.07] dark:bg-[#111113]">
      {children}
    </div>
  </section>
);

export const Menu: React.FC = () => {
  const site = useSiteName();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const res = await userService.getProfile();
        setProfile(res.data?.user || null);
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const displayUser = profile || user || {};
  const avatarSrc = getAvatarUrl(displayUser.image, displayUser.kyc_selfie);

  const services: Row[] = [
    { to: '/dashboard/boost', icon: Rocket, title: 'Boost' },
    { to: '/dashboard/buy-account', icon: ShoppingBag, title: 'Accounts' },
    { to: '/dashboard/buy-number', icon: Smartphone, title: 'Numbers' },
    { to: '/dashboard/pay-bills', icon: Receipt, title: 'Bills' },
    { to: '/dashboard/esim', icon: Cpu, title: 'eSIM' },
    { to: '/dashboard/gifts', icon: Gift, title: 'Gifts' },
    { to: '/dashboard/flights', icon: PlaneTakeoff, title: 'Flights' },
    { to: '/dashboard/verification', icon: BadgeCheck, title: 'Verify' },
    { to: '/dashboard/voice-notes', icon: AudioLines, title: 'Voice' },
  ];

  const profileRows: Row[] = [
        { to: '/dashboard/profile', icon: User, title: 'Personal Information', desc: 'Manage your personal information' },
    { to: '/dashboard/orders', icon: Package, title: 'My Orders', desc: 'Track boosts, accounts, numbers & bills' },
    { to: '/dashboard/analytics', icon: BarChart3, title: 'Analytics', desc: 'Your spending and orders over time' },
    { to: '/dashboard/referral', icon: Users, title: 'Referral', desc: 'Invite friends with your link' },
  ];
  const securityRows: Row[] = [
    { to: '/dashboard/transaction-pin', icon: KeyRound, title: 'Transaction PIN', desc: 'Set your transaction PIN' },
    { to: '/dashboard/change-password', icon: Lock, title: 'Change Password', desc: 'Update your login password' },
    { to: '/dashboard/biometrics', icon: Fingerprint, title: 'Biometrics', desc: 'Face ID & fingerprint login' },
  ];
  const otherRows: Row[] = [
    { to: '/privacy', icon: ShieldCheck, title: 'Privacy Policy', desc: 'Our privacy practices and your data rights' },
    { to: '/dashboard/support', icon: Headphones, title: 'Help and Support', desc: 'Chat with us or read the FAQ' },
    { to: '/about', icon: Info, title: `About ${site}`, desc: 'Learn more about us' },
  ];

  return (
    <div className="mx-auto max-w-[620px] space-y-6 pb-28 lg:pb-10">
      {/* PROFILE CARD */}
      <Link to="/dashboard/profile" className="dx-silver dx-glow-border dx-reveal relative block overflow-hidden rounded-3xl p-5" style={{ ['--d' as any]: '0ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <span className="dx-orb -right-12 -top-16 h-48 w-48" />
        <div className="relative flex items-center gap-4">
          <span className="dx-silver-ring relative shrink-0 rounded-full p-[3px]">
            <img src={avatarSrc} onError={handleAvatarError} alt="Profile" className="h-16 w-16 rounded-full border-[3px] border-white object-cover dark:border-zinc-900" />
          </span>
          <div className="min-w-0 flex-1">
            {loading && !displayUser.firstname ? (
              <span className="block h-5 w-40 animate-pulse rounded bg-black/10 dark:bg-white/10" />
            ) : (
              <h2 className="truncate text-lg font-extrabold capitalize tracking-tight">
                {displayUser.firstname || ''} {displayUser.lastname || ''}
              </h2>
            )}
            <p className="truncate text-xs opacity-70">{displayUser.email || ''}</p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 opacity-60" />
        </div>
      </Link>

      {/* SERVICES */}
      <section className="dx-reveal" style={{ ['--d' as any]: '60ms' }}>
        <p className="mb-2.5 ml-1 text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">Services</p>
        <div className="grid grid-cols-4 gap-2.5">
          {services.map((s, i) => {
            const Icon = s.icon;
            return (
              <ServiceLink
                key={s.to}
                to={s.to}
                className="dx-tile dx-reveal relative flex flex-col items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-1 py-3.5 dark:border-white/[0.07] dark:bg-[#111113]"
                style={{ ['--d' as any]: `${100 + i * 50}ms` }}
              >
                <span className="dx-accent flex h-10 w-10 items-center justify-center rounded-xl shadow-lg shadow-black/15">
                  <Icon className="dx-icon h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">{s.title}</span>
                {s.soon && (
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">Soon</span>
                )}
              </ServiceLink>
            );
          })}
        </div>
      </section>

      <Group title="Profile" delay={140}>
        {profileRows.map((r, i) => <RowLink key={r.to} row={r} delay={160 + i * 40} />)}
      </Group>

      <Group title="Security" delay={200}>
        {securityRows.map((r, i) => <RowLink key={r.to} row={r} delay={220 + i * 40} />)}
        <div className="flex items-center justify-between gap-3 p-4">
          <span className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/[0.07] dark:text-white">
              {isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </span>
            <span>
              <span className="block text-sm font-semibold text-zinc-900 dark:text-white">Appearance</span>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">{isDark ? 'Dark mode' : 'Light mode'}</span>
            </span>
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch light/dark mode"
            aria-pressed={isDark}
            className={`relative h-7 w-12 rounded-full transition-colors duration-300 ${isDark ? 'dx-accent' : 'bg-zinc-300'}`}
          >
            <span
              className={`absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-zinc-900 shadow-md transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] dark:bg-zinc-900 dark:text-white ${
                isDark ? 'translate-x-5' : ''
              }`}
            >
              {isDark ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            </span>
          </button>
        </div>
      </Group>

      <Group title="Others" delay={260}>
        {otherRows.map((r, i) => <RowLink key={r.to} row={r} delay={280 + i * 40} />)}
      </Group>

      <button
        type="button"
        onClick={() => setLogoutModalOpen(true)}
        className="dx-reveal flex w-full items-center justify-center gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4 transition-transform active:scale-[0.98]"
        style={{ ['--d' as any]: '320ms' }}
      >
        <LogOut className="h-5 w-5 text-rose-500" />
        <span className="text-sm font-bold text-rose-500">Sign Out Safely</span>
      </button>

      <p className="py-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
        Version 1.0.0 <span className="mx-2">•</span> © {new Date().getFullYear()} {site}
      </p>

      <LogoutConfirmModal isOpen={logoutModalOpen} onClose={() => setLogoutModalOpen(false)} onConfirm={logout} />
    </div>
  );
};
