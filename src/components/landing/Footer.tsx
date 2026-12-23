import React, { useEffect, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { FaInstagram, FaTelegramPlane, FaTiktok } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { BrandLogo, useSiteName } from '../brand/BrandLogo';
import { SERVICE_PAGES } from '../../pages/public/Services';


const COMPANY_LINKS = [
  { label: 'How It Works', href: '#how-it-works', isAnchor: true },
  { label: 'Questions', href: '#questions', isAnchor: true },
];

const LEGAL_LINKS = [
  { label: 'Terms', href: '/terms' },
  { label: 'Privacy', href: '/privacy' },
];

const SOCIALS = [
  { label: 'Instagram', icon: FaInstagram, href: '#' },
  { label: 'TikTok', icon: FaTiktok, href: '#' },
  { label: 'X', icon: FaXTwitter, href: '#' },
  { label: 'Telegram', icon: FaTelegramPlane, href: '#' },
];

export const Footer: React.FC = () => {
  const site = useSiteName();
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 240);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-24 relative overflow-hidden border-t border-white/20 bg-brand text-white transition-colors duration-300">
      {/* Animated Top Border Beam */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden">
        <div className="animate-step-flow absolute top-0 h-[2px] w-48 bg-gradient-to-r from-transparent via-white to-transparent opacity-80" />
      </div>

      {/* Subtle Radial Spotlight */}

      <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-0 pt-14 pb-6">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 pb-12 border-b border-white/20">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-flex items-center select-none">
              <BrandLogo imgClassName="h-9" wordmarkSize="text-2xl" onBrand />
            </Link>

            <p className="mt-3 text-sm leading-relaxed text-white/90 max-w-xs">
              Social boosts, verified accounts, virtual numbers, VTU &amp; bill
              payments — all from one simple wallet.
            </p>

            {/* Social Icons */}
            <div className="mt-5 flex items-center gap-2.5">
              {SOCIALS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    aria-label={item.label}
                    className="h-9 w-9 rounded-xl border border-white/30 bg-white/10 text-white hover:bg-white hover:text-brand flex items-center justify-center transition-all"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Services Column */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Services
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              {SERVICE_PAGES.map((item) => (
                <li key={item.kind}>
                  <ServiceLink to={item.to} className="transition-colors hover:text-white hover:underline underline-offset-4">
                    {item.label}
                    {item.soon && <span className="ml-1.5 text-[10px] font-bold uppercase opacity-70">Soon</span>}
                  </ServiceLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              {COMPANY_LINKS.map((item) => (
                <li key={item.label}>
                  {item.isAnchor ? (
                    <a href={item.href} className="transition-colors hover:text-white hover:underline underline-offset-4">
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.href} className="transition-colors hover:text-white hover:underline underline-offset-4">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Legal
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              {LEGAL_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.href} className="transition-colors hover:text-white hover:underline underline-offset-4">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 text-center sm:text-left text-xs text-white/85 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>
            &copy; {new Date().getFullYear()} {site}. All
            rights reserved.
          </p>
          <p>
            Developed by{" "}
            <a
              href="https://chiplugs.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white transition-colors"
            >
              Chiplug
            </a>
          </p>
        </div>

        {/* Animated Semi-Transparent Watermark Wordmark */}
        <div
          aria-hidden="true"
          className="relative mt-8 pt-2 flex items-center justify-center overflow-hidden select-none pointer-events-none"
          style={{
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.85) 15%, rgba(0,0,0,0.08) 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.85) 15%, rgba(0,0,0,0.08) 100%)",
          }}
        >
          {/* Subtle Motion Orbital Ring Behind Watermark */}
          <div className="animate-spin-orbit absolute left-1/2 top-1/2 w-[380px] h-[380px] rounded-full border border-dashed border-white/25" />

          <div className="animate-float-bob font-brand font-normal tracking-tight leading-[0.9] whitespace-nowrap text-[13vw] sm:text-[11vw] lg:text-[140px] text-white opacity-20">
            {site}
          </div>
        </div>
      </div>

      {/* Hanging Circular Back-to-Top Button on Right Side */}
      {showBackToTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 h-11 w-11 rounded-full bg-brand text-white border-2 border-white shadow-xl shadow-brand/30 hover:bg-brand-600 flex items-center justify-center transition-all duration-300 cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </footer>
  );
};

export default Footer;
