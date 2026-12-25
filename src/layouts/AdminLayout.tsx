import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, Navigate } from 'react-router-dom';
import { AnimatedOutlet } from '../components/motion/AnimatedOutlet';
import { useAuth } from '../context/AuthContext';
import { secureStorage } from '../utils/secureStorage';
import { useTheme } from '../context/ThemeContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { adminService, supportService, adminManualDepositService } from '../services/api';
import { BrandLogo } from '../components/brand/BrandLogo';
import { SETTINGS_SECTIONS } from '../pages/admin/Settings';
import { BarChart3, Bell, BellOff, ChevronDown, Headset, House, IdCard, Landmark, Megaphone, Menu, Package, Power, Receipt, SatelliteDish, SlidersHorizontal, Store, UserPlus, UserX, Users, Wallet, X } from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { logout, user } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();

  // admin panel uses the brand palette (blue #2563EB / white) — see .admin-brand in index.css
  useEffect(() => {
    document.documentElement.classList.add('admin-brand');
    return () => document.documentElement.classList.remove('admin-brand');
  }, []);

  // tickets waiting for an admin reply (sidebar badge), refreshed on navigation and every minute
  const [waitingTickets, setWaitingTickets] = useState(0);
  const [waitingSlips, setWaitingSlips] = useState(0);
  useEffect(() => {
    let alive = true;
    const check = () =>
      supportService
        .adminList({ status: 'open', page: 1 })
        .then((res) => alive && setWaitingTickets(Number(res.data?.stats?.open) || 0))
        .catch(() => {});
    const checkSlips = () =>
      adminManualDepositService
        .list({ status: 'pending', page: 1 })
        .then((res) => alive && setWaitingSlips(Number(res.data?.stats?.pending) || 0))
        .catch(() => {});
    checkSlips();
    check();
    const t = setInterval(() => {
      check();
      checkSlips();
    }, 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [location.pathname]);

  const token = secureStorage.getAuthToken();
  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [timeStr, setTimeStr] = useState('');
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  // Submenu Accordion states
  const [depositsOpen, setDepositsOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [providerOpen, setProviderOpen] = useState(() => /^\/admin\/(codedfone|service-provider|buy-accounts|globalgle|verification|voice-notes)/.test(window.location.pathname));
  const [settingsOpen, setSettingsOpen] = useState(() => window.location.pathname.startsWith('/admin/settings'));
  // open the Settings dropdown whenever a settings page is shown (e.g. from the profile menu)
  useEffect(() => {
    if (location.pathname.startsWith('/admin/settings')) setSettingsOpen(true);
  }, [location.pathname]);

  // Header Dropdown states
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Live Notification state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const fetchAdminNotifications = async () => {
    try {
      const res = await adminService.getNotifications({ limit: 8 });
      const payload = res.data?.data || res.data;
      const acts = payload.activities || [];
      setNotifications(acts);

      // Check against admin's last read timestamp
      const lastRead = Number(localStorage.getItem('admin_last_read_notif_time') || 0);
      if (lastRead > 0) {
        const newCount = acts.filter((a: any) => (a.timestamp || 0) > lastRead).length;
        setUnreadCount(newCount);
      } else {
        setUnreadCount(payload.unreadCount || Math.min(acts.length, 5));
      }
    } catch (e) {
      console.warn('Failed to load notifications in AdminLayout:', e);
    }
  };

  useEffect(() => {
    fetchAdminNotifications();
    const interval = setInterval(fetchAdminNotifications, 25000);
    return () => clearInterval(interval);
  }, []);

  const formatRelativeTime = (ts: number, fallback: string) => {
    if (!ts) return fallback || '';
    const now = Date.now();
    const diffSec = Math.floor((now - ts) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return fallback;
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'remittance':
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        );
      case 'kyc':
        return (
          <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 dark:bg-sky-500/10 dark:border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 mt-0.5">
            <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        );
      case 'registration':
        return (
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 dark:bg-indigo-500/10 dark:border-indigo-500/20 flex items-center justify-center text-brand dark:text-brand shrink-0 mt-0.5">
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        );
      case 'system':
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        );
    }
  };

  // Auto-expand accordions based on active URL
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/admin/deposits') || path.startsWith('/admin/manual-deposits')) setDepositsOpen(true);
    if (path.startsWith('/admin/users') || path.startsWith('/admin/admins')) setUsersOpen(true);
    if (path.startsWith('/admin/codedfone') || path.startsWith('/admin/service-provider') || path.startsWith('/admin/buy-accounts') || path.startsWith('/admin/numbers') || path.startsWith('/admin/globalgle') || path.startsWith('/admin/gifts-flights') || path.startsWith('/admin/verification') || path.startsWith('/admin/voice-notes')) setProviderOpen(true);
  }, [location.pathname]);

  // Live UTC Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Helper to check active state including query params
  const isSublinkActive = (targetPath: string) => {
    const [targetBase, targetQuery] = targetPath.split('?');
    if (location.pathname !== targetBase) return false;

    const currentParams = new URLSearchParams(location.search);
    currentParams.delete('page');
    currentParams.delete('limit');

    if (!targetQuery) {
      return currentParams.toString() === '';
    }

    const targetParams = new URLSearchParams(targetQuery);
    let isMatch = true;

    targetParams.forEach((val, key) => {
      const cur = currentParams.get(key);
      if (!cur) {
        isMatch = false;
      } else if (key === 'status' && (val === 'suspended' || val === 'banned')) {
        if (cur !== 'suspended' && cur !== 'banned') isMatch = false;
      } else if (key === 'verified' && (val === '2' || val === 'approved')) {
        if (cur !== '2' && cur !== 'approved') isMatch = false;
      } else if (cur.toLowerCase() !== val.toLowerCase()) {
        isMatch = false;
      }
    });

    return isMatch;
  };

  const isRouteActive = (basePath: string) => {
    if (basePath === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(basePath);
  };

  // Dynamic page title
  const getPageTitle = (pathname: string) => {
    if (pathname === '/admin') return 'Dashboard';
    if (pathname.startsWith('/admin/analytics')) return 'Analytics';
    if (pathname.startsWith('/admin/deposits')) return 'Deposits Queue';
    if (pathname.startsWith('/admin/manual-deposits')) return 'Manual Deposits';
    if (pathname.startsWith('/admin/bank-transfers')) return 'Bank Transfers';
    if (pathname.startsWith('/admin/virtual-accounts')) return 'Virtual Accounts';
    if (pathname.startsWith('/admin/codedfone')) return 'SMM Panel';
    if (pathname.startsWith('/admin/buy-accounts')) return 'Buy Accounts';
    if (pathname.startsWith('/admin/numbers')) return 'Buy Number';
    if (pathname.startsWith('/admin/globalgle')) return 'Globalgle API';
    if (pathname.startsWith('/admin/gifts-flights/esim')) return 'eSIM Products';
    if (pathname.startsWith('/admin/gifts-flights')) return 'Gifts & Flights';
    if (pathname.startsWith('/admin/verification')) return 'Account Verification';
    if (pathname.startsWith('/admin/voice-notes')) return 'Voice Notes';
    if (pathname.startsWith('/admin/service-provider/bills')) return 'Bill Payment Provider';
    if (pathname.startsWith('/admin/guest-orders')) return 'Guest Orders';
    if (pathname.startsWith('/admin/store-accounts')) return 'Store Accounts';
    if (pathname.startsWith('/admin/orders')) return 'Users Orders';
    if (pathname.startsWith('/admin/bills')) return 'Bills Orders';
    if (pathname.startsWith('/admin/support')) return 'Support Tickets';
    if (pathname.startsWith('/admin/users')) return 'Users Management';
    if (pathname.startsWith('/admin/admins')) return 'Admins';
    if (pathname.startsWith('/admin/edit-user')) return 'User Profile';
    if (pathname.startsWith('/admin/settings')) return 'System Settings';
    if (pathname.startsWith('/admin/broadcast')) return 'Broadcast Announcements';
    if (pathname.startsWith('/admin/notifications')) return 'System Notifications & Activities';
    return 'Admin Control Panel';
  };

  const username = user?.username || 'Administrator';
  const email = user?.email || 'admin@xavierstoree.com';

  // Cohesive Light & Dark mode styling helpers (matches DashboardLayout.tsx)
  const navItemClass = (active: boolean) =>
    `nav-item group flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm transition-all duration-200 ${
      active
        ? 'bg-blue-50 dark:bg-blue-900/30 text-brand dark:text-brand font-semibold border border-blue-200/80 dark:border-blue-500/30 shadow-sm'
        : 'text-slate-700 dark:text-slate-300 font-medium'
    }`;

  const navIconBoxClass = (active: boolean) =>
    `w-7 h-7 rounded-lg flex items-center justify-center transition shrink-0 ${
      active
        ? 'bg-brand dark:bg-brand text-white shadow-sm'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
    }`;

  const accordionBtnClass = (activeOrOpen: boolean) =>
    `nav-parent group w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
      activeOrOpen
        ? 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-900 dark:text-white font-medium'
        : 'text-slate-700 dark:text-slate-300 font-medium'
    }`;

  const accordionChevronClass = (isOpen: boolean) =>
    `nav-chevron h-3 w-3 shrink-0 ml-auto transition-transform duration-300 ${
      isOpen ? 'text-brand dark:text-brand rotate-180' : 'text-slate-400 dark:text-slate-500'
    }`;

  const sublinkClass = (active: boolean) =>
    `nav-sublink block px-3 py-2 rounded-lg text-xs transition ${
      active
        ? 'text-brand dark:text-brand bg-blue-50 dark:bg-blue-900/30 font-bold border-l-2 border-brand dark:border-brand'
        : 'text-slate-600 dark:text-slate-400'
    }`;

  return (
    <div className="flex min-h-screen relative overflow-x-hidden bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-700 dark:selection:text-indigo-200 transition-colors duration-300">
      {/* Ambient Glow background elements */}

      {/* ============================= MOBILE OVERLAY ============================= */}
      <div
        id="sidebarOverlay"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 bg-slate-900/50 dark:bg-slate-950/70 z-40 transition-opacity duration-300 lg:hidden ${
          mobileMenuOpen ? 'opacity-100 block' : 'opacity-0 pointer-events-none hidden'
        }`}
      />

      {/* ============================= SIDEBAR ============================= */}
      <aside
        id="sidebar"
        className={`fixed lg:static inset-y-0 left-0 z-50 w-80 shrink-0 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 ease-out shadow-lg lg:shadow-none ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo Header */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Link to="/admin" className="brand-row flex items-center gap-3">
            <BrandLogo imgClassName="h-9" wordmarkSize="text-2xl" />
          </Link>

          {/* Mobile close button */}
          <button
            id="closeSidebarBtn"
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 transition shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto custom-scroll px-4 py-6 space-y-6" aria-label="Admin navigation">
          {/* SECTION: MAIN */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Main
            </div>
            <Link
              to="/admin"
              className={navItemClass(location.pathname === '/admin')}
            >
              <div className={navIconBoxClass(location.pathname === '/admin')}>
                <House className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Dashboard</span>
            </Link>
            <Link
              to="/admin/analytics"
              className={navItemClass(location.pathname.startsWith('/admin/analytics'))}
            >
              <div className={navIconBoxClass(location.pathname.startsWith('/admin/analytics'))}>
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Analytics</span>
            </Link>
          </div>

          {/* SECTION: FINANCE */}
          <div className="space-y-1">
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Finance
            </div>

            {/* Deposits Submenu */}
            <div className="nav-group">
              <button
                type="button"
                onClick={() => setDepositsOpen(!depositsOpen)}
                aria-expanded={depositsOpen}
                className={accordionBtnClass(isRouteActive('/admin/deposits') || depositsOpen)}
              >
                <div className={navIconBoxClass(isRouteActive('/admin/deposits'))}>
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="nav-label whitespace-nowrap">Deposits</span>
                <ChevronDown className={accordionChevronClass(depositsOpen)} aria-hidden="true" />
              </button>

              {depositsOpen && (
                <div className="nav-submenu pl-12 pr-2 mt-1 space-y-1">
                  <Link
                    to="/admin/deposits"
                    className={sublinkClass(isSublinkActive('/admin/deposits'))}
                  >
                    All Deposits
                  </Link>
                  <Link
                    to="/admin/deposits?status=pending"
                    className={sublinkClass(isSublinkActive('/admin/deposits?status=pending'))}
                  >
                    Pending Deposits
                  </Link>
                  <Link
                    to="/admin/deposits?status=successful"
                    className={sublinkClass(isSublinkActive('/admin/deposits?status=successful'))}
                  >
                    Approved Deposits
                  </Link>
                  <Link
                    to="/admin/manual-deposits"
                    className={`${sublinkClass(isRouteActive('/admin/manual-deposits'))} flex items-center`}
                  >
                    Manual Slips
                    {waitingSlips > 0 && (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                        {waitingSlips > 99 ? '99+' : waitingSlips}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/admin/bank-transfers"
                    className={sublinkClass(isRouteActive('/admin/bank-transfers'))}
                  >
                    Bank Transfers
                  </Link>
                </div>
              )}
            </div>

            {/* Virtual Accounts */}
            <Link
              to="/admin/virtual-accounts"
              className={navItemClass(isRouteActive('/admin/virtual-accounts'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/virtual-accounts'))}>
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Virtual Accounts</span>
            </Link>

            {/* Service providers: WhogoPay (bills) + CodedFone (SMM panel) + Sujan Department (Buy Accounts) */}
            <div className="nav-group">
              <button
                type="button"
                onClick={() => setProviderOpen(!providerOpen)}
                aria-expanded={providerOpen}
                className={accordionBtnClass(isRouteActive('/admin/codedfone') || isRouteActive('/admin/service-provider') || isRouteActive('/admin/buy-accounts') || providerOpen)}
              >
                <div className={navIconBoxClass(isRouteActive('/admin/codedfone') || isRouteActive('/admin/service-provider') || isRouteActive('/admin/buy-accounts'))}>
                  <SatelliteDish className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="nav-label whitespace-nowrap">Service Provider</span>
                <ChevronDown className={accordionChevronClass(providerOpen)} aria-hidden="true" />
              </button>

              {providerOpen && (
                <div className="nav-submenu pl-12 pr-2 mt-1 space-y-1">
                  <Link
                    to="/admin/service-provider/bills"
                    className={sublinkClass(isRouteActive('/admin/service-provider/bills'))}
                  >
                    Bill Payment
                  </Link>
                  <Link
                    to="/admin/codedfone"
                    className={sublinkClass(isRouteActive('/admin/codedfone'))}
                  >
                    SMM Panel
                  </Link>
                  <Link
                    to="/admin/buy-accounts"
                    className={sublinkClass(isRouteActive('/admin/buy-accounts'))}
                  >
                    Buy Accounts (3rd party)
                  </Link>
                  <Link
                    to="/admin/numbers"
                    className={sublinkClass(isRouteActive('/admin/numbers'))}
                  >
                    Buy Number (5sim)
                  </Link>
                  <Link
                    to="/admin/globalgle"
                    className={sublinkClass(isRouteActive('/admin/globalgle'))}
                  >
                    Globalgle API
                  </Link>
                  <Link
                    to="/admin/gifts-flights/esim"
                    className={sublinkClass(location.pathname.startsWith('/admin/gifts-flights/esim'))}
                  >
                    eSIM Products
                  </Link>
                  <Link
                    to="/admin/gifts-flights/gifts"
                    className={sublinkClass(isRouteActive('/admin/gifts-flights') && !location.pathname.startsWith('/admin/gifts-flights/esim'))}
                  >
                    Gifts &amp; Flights
                  </Link>
                  <Link
                    to="/admin/verification"
                    className={sublinkClass(isRouteActive('/admin/verification'))}
                  >
                    Account Verification
                  </Link>
                  <Link
                    to="/admin/voice-notes"
                    className={sublinkClass(isRouteActive('/admin/voice-notes'))}
                  >
                    Voice Notes
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* SECTION: USER & STAFF MANAGEMENT */}
          <div className="space-y-1">
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Users &amp; Orders
            </div>

            {/* Users Submenu */}
            <div className="nav-group">
              <button
                type="button"
                onClick={() => setUsersOpen(!usersOpen)}
                aria-expanded={usersOpen}
                className={accordionBtnClass(isRouteActive('/admin/users') || usersOpen)}
              >
                <div className={navIconBoxClass(isRouteActive('/admin/users'))}>
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="nav-label whitespace-nowrap">Users Management</span>
                <ChevronDown className={accordionChevronClass(usersOpen)} aria-hidden="true" />
              </button>

              {usersOpen && (
                <div className="nav-submenu pl-12 pr-2 mt-1 space-y-1">
                  <Link
                    to="/admin/users"
                    className={sublinkClass(isSublinkActive('/admin/users'))}
                  >
                    All Users
                  </Link>
                  <Link
                    to="/admin/users?status=active"
                    className={sublinkClass(isSublinkActive('/admin/users?status=active'))}
                  >
                    Active Users
                  </Link>
                  <Link
                    to="/admin/users?status=suspended"
                    className={sublinkClass(
                      isSublinkActive('/admin/users?status=suspended') ||
                      isSublinkActive('/admin/users?status=banned')
                    )}
                  >
                    Banned Users
                  </Link>
                  <Link
                    to="/admin/admins"
                    className={sublinkClass(isRouteActive('/admin/admins'))}
                  >
                    Admins
                  </Link>
                </div>
              )}
            </div>

            {/* Users Orders */}
            <Link
              to="/admin/orders"
              className={navItemClass(isRouteActive('/admin/orders'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/orders'))}>
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Users Orders</span>
            </Link>

            {/* Store Accounts: accounts the admin stocks himself */}
            <Link
              to="/admin/store-accounts"
              className={navItemClass(isRouteActive('/admin/store-accounts'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/store-accounts'))}>
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Store Accounts</span>
            </Link>

            {/* Guest Orders (bought without an account) */}
            <Link
              to="/admin/guest-orders"
              className={navItemClass(isRouteActive('/admin/guest-orders'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/guest-orders'))}>
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Guest Orders</span>
            </Link>

            {/* Bill Payments (VTU) */}
            <Link
              to="/admin/bills"
              className={navItemClass(isRouteActive('/admin/bills'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/bills'))}>
                <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Bills Orders</span>
            </Link>

            {/* Support Tickets */}
            <Link
              to="/admin/support"
              className={navItemClass(isRouteActive('/admin/support'))}
            >
              <div className={navIconBoxClass(isRouteActive('/admin/support'))}>
                <Headset className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Support Tickets</span>
              {waitingTickets > 0 && (
                <span className="nav-label ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                  {waitingTickets > 99 ? '99+' : waitingTickets}
                </span>
              )}
            </Link>
          </div>

          {/* SECTION: SYSTEM */}
          <div className="space-y-1">
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              System
            </div>

            {/* System Settings Submenu */}
            <div className="nav-group">
              <button
                type="button"
                onClick={() => setSettingsOpen(!settingsOpen)}
                aria-expanded={settingsOpen}
                className={accordionBtnClass(isRouteActive('/admin/settings') || settingsOpen)}
              >
                <div className={navIconBoxClass(isRouteActive('/admin/settings'))}>
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="nav-label whitespace-nowrap">System Settings</span>
                <ChevronDown className={accordionChevronClass(settingsOpen)} aria-hidden="true" />
              </button>

              {settingsOpen && (
                <div className="nav-submenu pl-12 pr-2 mt-1 space-y-1">
                  {SETTINGS_SECTIONS.map((sec) => (
                    <Link
                      key={sec.key}
                      to={`/admin/settings/${sec.key}`}
                      className={sublinkClass(location.pathname === `/admin/settings/${sec.key}`)}
                    >
                      {sec.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Broadcast */}
            <Link
              to="/admin/broadcast"
              className={navItemClass(location.pathname === '/admin/broadcast')}
            >
              <div className={navIconBoxClass(location.pathname === '/admin/broadcast')}>
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Broadcast Announcements</span>
            </Link>

            {/* Notifications Feed */}
            <Link
              to="/admin/notifications"
              className={navItemClass(location.pathname === '/admin/notifications')}
            >
              <div className={navIconBoxClass(location.pathname === '/admin/notifications')}>
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="nav-label whitespace-nowrap">Notifications &amp; Activity</span>
              {unreadCount > 0 && (
                <span className="ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </nav>

        {/* Admin Profile Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <div className="user-card-inner flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 transition-all">
            <div className="relative">
              <img
                src="/WhiteManBG.jfif"
                alt="Profile"
                className="w-10 h-10 rounded-xl object-cover ring-2 ring-indigo-500/30 shadow-md shrink-0"
                onError={(e: any) => {
                  e.currentTarget.src = '/WhiteManBG.jfif';
                }}
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900"></span>
            </div>
            <div className="user-info min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate leading-tight">{username}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{email}</p>
            </div>
            <button
              onClick={() => setLogoutModalOpen(true)}
              type="button"
              title="Logout"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 transition cursor-pointer"
            >
              <Power className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* ============================= MAIN CONTENT AREA ============================= */}
      <div className="flex-1 min-w-0 flex flex-col z-10">
        {/* Top Header */}
        <header className="h-20 shrink-0 flex items-center justify-between gap-4 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 sticky top-0 z-30 transition-colors duration-300">
          <div className="flex items-center gap-4 min-w-0">
            {/* Mobile menu button */}
            <button
              id="mobileMenuBtn"
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 transition shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 id="pageTitle" className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                {getPageTitle(location.pathname)}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block">Control &amp; Administration Panel</p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <ThemeToggle />


            {/* Notification Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                id="notificationBtn"
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  const nextState = !notificationOpen;
                  setNotificationOpen(nextState);
                  setProfileOpen(false);
                  if (nextState) {
                    const now = Date.now();
                    localStorage.setItem('admin_last_read_notif_time', now.toString());
                    setUnreadCount(0);
                    adminService.markNotificationsRead().catch(() => {});
                  }
                }}
                className="relative w-10 h-10 flex items-center justify-center rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 transition-all cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-lg shadow-rose-500/50">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Menu */}
              {notificationOpen && (
                <div
                  id="notificationMenu"
                  className="fixed inset-x-3 top-20 sm:top-auto sm:inset-x-auto sm:absolute sm:right-0 mt-2 sm:w-96 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 transition-all text-slate-800 dark:text-slate-200 max-h-[80vh] flex flex-col"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Site Activities
                      </h3>
                      {notifications.length > 0 && (
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          ({notifications.length} recent)
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 ? (
                      <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20 px-2 py-0.5 rounded-full">
                        {unreadCount} New
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                        Up to date
                      </span>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 custom-scroll">
                    {notifications.length === 0 ? (
                      <div className="py-8 px-4 text-center text-slate-400 text-xs">
                        <BellOff className="mx-auto mb-2 block h-5 w-5" aria-hidden="true" />
                        No recent site activities
                      </div>
                    ) : (
                      notifications.map((item: any) => (
                        <Link
                          key={item.id}
                          to={item.link || '/admin/notifications'}
                          onClick={() => setNotificationOpen(false)}
                          className="flex items-start gap-3 p-3.5 transition group cursor-pointer"
                        >
                          {getNotificationIcon(item.type)}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate transition">
                                {item.title}
                              </p>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono whitespace-nowrap">
                                {formatRelativeTime(item.timestamp, item.date)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5 leading-relaxed">
                              {item.message}
                            </p>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>

                  <Link
                    to="/admin/notifications"
                    onClick={() => setNotificationOpen(false)}
                    className="block text-center py-2.5 text-[11px] font-bold text-brand dark:text-brand bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 transition"
                  >
                    View All Platform Activities →
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                id="profileBtn"
                type="button"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationOpen(false);
                }}
                className="flex items-center gap-3 p-1.5 pl-3 rounded-2xl bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 transition-all cursor-pointer"
              >
                <div className="text-right leading-tight hidden sm:block">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{username}</p>
                  <p className="text-[10px] text-brand dark:text-brand font-mono font-semibold">Administration</p>
                </div>

                <img
                  src="/WhiteManBG.jfif"
                  alt="Profile"
                  className="w-8 h-8 rounded-xl object-cover ring-1 ring-slate-300 dark:ring-slate-700 shadow shrink-0"
                  onError={(e: any) => {
                    e.currentTarget.src = '/WhiteManBG.jfif';
                  }}
                />

                <ChevronDown
                  id="profileChevron"
                  className={`h-3 w-3 shrink-0 text-slate-400 pr-1 hidden sm:block transition-transform duration-300 ${
                    profileOpen ? 'rotate-180 text-brand dark:text-brand' : ''
                  }`}
                 aria-hidden="true" />
              </button>

              {/* Profile Menu */}
              {profileOpen && (
                <div
                  id="profileMenu"
                  className="absolute right-0 mt-3 w-56 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 transition-all text-slate-800 dark:text-slate-200"
                >
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 sm:hidden">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{username}</p>
                    <p className="text-[10px] text-brand dark:text-brand font-mono font-semibold">Administration</p>
                  </div>
                  <Link
                    to="/admin"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
                  >
                    <House className="h-4 w-4 shrink-0 text-brand dark:text-brand" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-brand dark:text-brand" aria-hidden="true" />
                    System Settings
                  </Link>
                  <div className="border-t border-slate-100 dark:border-slate-800"></div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-400 transition cursor-pointer text-left"
                  >
                    <Power className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto custom-scroll">
          <AnimatedOutlet />
        </main>
      </div>

      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={logout}
      />
    </div>
  );
};
