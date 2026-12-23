import React, { useEffect, useRef, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown } from 'lucide-react';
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

  const linkCls = (active: boolean) =>
    `px-3 py-1.5 rounded-lg transition-colors duration-200 ${
      active ? 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-brand' : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-brand dark:hover:text-brand'
    }`;

  return (
    <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-4 lg:px-6">
      <div className="max-w-[1140px] mx-auto bg-white/90 dark:bg-[#141417]/85 border border-brand/20 dark:border-brand/30 rounded-xl shadow-lg shadow-brand/10 dark:shadow-black/40 transition-colors duration-300">
        <nav className="h-12 sm:h-[52px] px-3.5 sm:px-5 flex items-center justify-between gap-3">
          {/* Left: Wordmark Logo */}
          <Link
            to="/"
            onClick={(e) => handleNavClick(e, 'top')}
            aria-label={`${site} Home`}
            className="inline-flex items-center select-none h-7 shrink-0"
          >
            <BrandLogo imgClassName="h-7 sm:h-8" wordmarkSize="text-lg sm:text-xl" />
          </Link>

          {/* Center: Desktop Nav Links */}
          <ul className="hidden lg:flex items-center gap-1 text-[13px] font-semibold">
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
                      className="absolute left-1/2 top-full mt-3 w-72 -translate-x-1/2 rounded-2xl border border-brand/20 dark:border-brand/30 bg-white dark:bg-[#141417] p-2 shadow-xl shadow-black/10 dark:shadow-black/50"
                    >
                      {SERVICE_PAGES.map((p) => {
                        const Icon = p.icon;
                        return (
                          <ServiceLink
                            key={p.kind}
                            to={p.to}
                            role="menuitem"
                            className={`flex items-center gap-3 rounded-xl p-2.5 transition-colors ${isServiceActive(p.to, p.kind) ? 'bg-brand/10 dark:bg-brand/15' : 'hover:bg-brand/5 dark:hover:bg-brand/10'}`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white dark:bg-brand dark:text-white">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5 text-sm font-bold text-[#09090B] dark:text-white">
                                {p.label}
                                {p.soon && <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-600 dark:text-amber-400">Soon</span>}
                              </span>
                              <span className="block truncate text-[11px] font-medium text-[#71717A]">{p.desc}</span>
                            </span>
                          </ServiceLink>
                        );
                      })}
                    </div>
                  )}
                </li>
              ) : (
                <li key={item.id}>
                  <a
                    href={item.id === 'top' ? '/' : `#${item.id}`}
                    onClick={(e) => handleNavClick(e, item.id)}
                    className={linkCls(!onServices && activeId === item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              )
            )}
          </ul>

          {/* Right: Theme Toggle + Login + Get Started + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="hidden sm:inline-flex items-center justify-center h-8 px-3.5 rounded-lg bg-brand text-white hover:bg-brand-600 text-xs font-semibold shadow-sm shadow-brand/30 transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center justify-center h-8 px-3.5 rounded-lg border border-brand bg-transparent text-xs font-semibold text-brand hover:bg-brand/10 transition-colors"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center justify-center h-8 px-3.5 rounded-lg bg-brand text-white hover:bg-brand-600 text-xs font-semibold shadow-sm shadow-brand/30 transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center h-8 w-8 rounded-lg border border-brand/40 bg-transparent text-brand hover:bg-brand/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        {/* Mobile Responsive Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-4 pb-4 pt-2 border-t border-brand/15 dark:border-brand/20 space-y-1.5">
            {NAV_ITEMS.map((item) =>
              item.id === 'services' ? (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setMobileServicesOpen((v) => !v)}
                    aria-expanded={mobileServicesOpen}
                    className={`flex w-full items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      onServices ? 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-brand' : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-brand dark:hover:text-brand'
                    }`}
                  >
                    {item.label}
                    <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${mobileServicesOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileServicesOpen && (
                    <div className="mt-1 space-y-1 pl-3">
                      {SERVICE_PAGES.map((p) => {
                        const Icon = p.icon;
                        return (
                          <ServiceLink
                            key={p.kind}
                            to={p.to}
                            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${
                              isServiceActive(p.to, p.kind)
                                ? 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-brand'
                                : 'text-[#52525B] dark:text-[#A1A1AA]'
                            }`}
                          >
                            <Icon className="h-4 w-4" /> {p.label}
                            {p.soon && <span className="ml-auto rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-600 dark:text-amber-400">Soon</span>}
                          </ServiceLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={item.id}
                  href={item.id === 'top' ? '/' : `#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    !onServices && activeId === item.id
                      ? 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-brand'
                      : 'text-[#52525B] dark:text-[#A1A1AA]'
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
                  className="flex-1 text-center py-2.5 rounded-xl bg-brand text-white hover:bg-brand-600 text-sm font-semibold"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl border border-brand text-sm font-semibold text-brand"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl bg-brand text-white hover:bg-brand-600 text-sm font-semibold"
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
