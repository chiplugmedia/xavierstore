import React, { useEffect, useRef, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, ArrowRight, LayoutDashboard } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { SERVICE_PAGES } from '../../pages/public/Services';
import { BrandLogo, useSiteName } from '../brand/BrandLogo';
import { useAuth, getRoleHomePath } from '../../context/AuthContext';

const NAV_ITEMS: { label: string; id: string }[] = [
  { label: 'Home', id: 'top' },
  { label: 'Services', id: 'services' }, // dropdown
  { label: 'How It Works', id: 'how-it-works' },
  { label: 'FAQ', id: 'questions' },
];

export const Navbar: React.FC = () => {
  const site = useSiteName();
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = getRoleHomePath(user?.role);
  const location = useLocation();
  const navigate = useNavigate();
  const onServices = location.pathname.startsWith('/services');
  const [activeId, setActiveId] = useState('top');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false); // desktop dropdown
  const [mobileServicesOpen, setMobileServicesOpen] = useState(onServices);
  const servicesRef = useRef<HTMLLIElement>(null);
  // the glass bar gets a little more solid once the page scrolls under it
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close menus whenever the page changes
  useEffect(() => {
    setServicesOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // close the desktop dropdown on outside click / Escape
  useEffect(() => {
    if (!servicesOpen) return;
    const onDown = (e: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target as Node)) setServicesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setServicesOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [servicesOpen]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setActiveId(id);
    setMobileMenuOpen(false);

    if (id === 'top') {
      if (location.pathname !== '/') {
        navigate('/');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const isServiceActive = (to: string, kind: string) => location.pathname === to || (kind === 'boost' && location.pathname === '/services');

  // links sit in a recessed track; the active one is a raised white "key"
  const linkCls = (active: boolean) =>
    `relative px-3.5 py-1.5 rounded-full transition-all duration-200 ${
      active
        ? 'bg-white text-brand shadow-sm shadow-brand/20 ring-1 ring-black/5 dark:bg-white/15 dark:text-white dark:ring-white/10'
        : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-white'
    }`;

  const glass =
    'border border-white/70 dark:border-white/10 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_40px_-12px_rgba(37,99,235,0.28)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_10px_40px_-12px_rgba(0,0,0,0.6)]';

  const ServiceTile: React.FC<{ p: (typeof SERVICE_PAGES)[number]; compact?: boolean }> = ({ p, compact }) => {
    const Icon = p.icon;
    const active = isServiceActive(p.to, p.kind);
    return (
      <ServiceLink
        to={p.to}
        role="menuitem"
        className={`group flex items-center gap-3 rounded-2xl ${compact ? 'p-2' : 'p-2.5'} transition-colors ${
          active ? 'bg-brand/10 dark:bg-brand/20' : 'hover:bg-white/70 dark:hover:bg-white/[0.06]'
        }`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-md shadow-brand/25 transition-transform group-hover:scale-105">
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#09090B] dark:text-white">
            <span className="truncate">{p.label}</span>
            {p.soon && <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-600 dark:text-amber-400">Soon</span>}
          </span>
          <span className="flex items-center gap-1.5 truncate text-[11px] font-medium text-[#71717A]">
            {p.guest && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />}
            <span className="truncate">{p.guest ? 'No account needed' : p.desc}</span>
          </span>
        </span>
      </ServiceLink>
    );
  };

  return (
    <header className={`fixed inset-x-0 z-50 px-3 sm:px-4 lg:px-6 transition-[top] duration-300 ${scrolled ? 'top-2' : 'top-3 sm:top-4'}`}>
      <div
        className={`relative max-w-[1140px] mx-auto rounded-2xl transition-colors duration-300 ${glass} ${
          scrolled ? 'bg-white/70 dark:bg-[#0B0B0F]/70' : 'bg-white/45 dark:bg-[#0B0B0F]/45'
        }`}
      >
        {/* thin brand light along the bottom edge */}
        <span aria-hidden className="pointer-events-none absolute inset-x-8 -bottom-px h-px bg-gradient-to-r from-transparent via-brand/70 to-transparent" />

        <nav className="h-14 px-3 sm:px-4 flex items-center justify-between gap-3">
          {/* Left: logo */}
          <Link
            to="/"
            onClick={(e) => handleNavClick(e, 'top')}
            aria-label={`${site} Home`}
            className="inline-flex items-center select-none h-7 shrink-0"
          >
            <BrandLogo imgClassName="h-7 sm:h-8" wordmarkSize="text-lg sm:text-xl" />
          </Link>

          {/* Center: links in a recessed glass track */}
          <ul className="hidden lg:flex items-center gap-0.5 rounded-full bg-black/[0.04] p-1 text-[13px] font-semibold ring-1 ring-inset ring-black/5 dark:bg-white/[0.04] dark:ring-white/10">
            {NAV_ITEMS.map((item) =>
              item.id === 'services' ? (
                <li key={item.id} ref={servicesRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setServicesOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={servicesOpen}
                    className={`inline-flex items-center gap-1 ${linkCls(onServices || servicesOpen)}`}
                  >
                    {item.label}
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${servicesOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {servicesOpen && (
                    <div
                      role="menu"
                      className={`absolute left-1/2 top-full mt-4 w-[560px] -translate-x-1/2 rounded-3xl bg-white/80 p-3 dark:bg-[#0B0B0F]/85 ${glass}`}
                    >
                      <div className="flex items-center justify-between px-2.5 pb-2 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#71717A]">All services · {SERVICE_PAGES.length}</span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#71717A]">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> No account needed
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {SERVICE_PAGES.map((p) => (
                          <ServiceTile key={p.kind} p={p} />
                        ))}
                      </div>
                      <Link
                        to="/services"
                        className="mt-2 flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand to-brand-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand/25"
                      >
                        Browse every service <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  )}
                </li>
              ) : (
                <li key={item.id}>
                  <a
                    href={item.id === 'top' ? '/' : `#${item.id}`}
                    onClick={(e) => handleNavClick(e, item.id)}
                    className={`inline-flex ${linkCls(!onServices && activeId === item.id)}`}
                  >
                    {item.label}
                  </a>
                </li>
              )
            )}
          </ul>

          {/* Right: theme, account buttons, phone menu */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-gradient-to-r from-brand to-brand-600 text-white text-xs font-bold shadow-md shadow-brand/30 transition-transform active:scale-95"
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-full text-xs font-bold text-[#09090B] hover:bg-black/5 dark:text-white dark:hover:bg-white/10 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="group hidden sm:inline-flex items-center gap-1.5 h-9 pl-4 pr-1.5 rounded-full bg-gradient-to-r from-brand to-brand-600 text-white text-xs font-bold shadow-md shadow-brand/30 transition-transform active:scale-95"
                >
                  Get Started
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-full bg-black/[0.04] ring-1 ring-inset ring-black/10 text-[#09090B] dark:bg-white/[0.06] dark:ring-white/15 dark:text-white transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        {/* Phone menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-6rem)] overflow-y-auto px-3 pb-3 pt-2 border-t border-black/5 dark:border-white/10 space-y-1">
            {NAV_ITEMS.map((item) =>
              item.id === 'services' ? (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setMobileServicesOpen((v) => !v)}
                    aria-expanded={mobileServicesOpen}
                    className={`flex w-full items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                      onServices ? 'bg-white/80 text-brand shadow-sm dark:bg-white/10 dark:text-white' : 'text-[#52525B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {item.label}
                    <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${mobileServicesOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileServicesOpen && (
                    <div className="mt-1 grid gap-1 sm:grid-cols-2">
                      {SERVICE_PAGES.map((p) => (
                        <ServiceTile key={p.kind} p={p} compact />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={item.id}
                  href={item.id === 'top' ? '/' : `#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={`block px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                    !onServices && activeId === item.id ? 'bg-white/80 text-brand shadow-sm dark:bg-white/10 dark:text-white' : 'text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {item.label}
                </a>
              )
            )}

            <div className="pt-2 flex items-center gap-2.5 sm:hidden">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-full bg-gradient-to-r from-brand to-brand-600 text-white text-sm font-bold shadow-md shadow-brand/30"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-full bg-white/80 ring-1 ring-black/10 text-sm font-bold text-[#09090B] dark:bg-white/10 dark:ring-white/15 dark:text-white"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-full bg-gradient-to-r from-brand to-brand-600 text-white text-sm font-bold shadow-md shadow-brand/30"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
