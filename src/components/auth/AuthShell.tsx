import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { ThemeToggle } from '../landing/ThemeToggle';
import { BrandLogo, useSiteName } from '../brand/BrandLogo';

export interface AuthHighlight {
  value: string;
  label: string;
}

interface AuthShellProps {
  eyebrow: string;
  title: string;
  highlightText: string;
  subtitle: string;
  highlights?: AuthHighlight[];
  formTitle: string;
  formSubtitle: string;
  children: React.ReactNode;
}

const DEFAULT_HIGHLIGHTS: AuthHighlight[] = [
  { value: '14,534+', label: 'Active Members' },
  { value: '99.9%', label: 'Instant Uptime' },
  { value: '4,000+', label: 'OTP Services' },
  { value: '24/7', label: 'Live Support' },
];

export const AuthShell: React.FC<AuthShellProps> = ({
  eyebrow,
  title,
  highlightText,
  subtitle,
  highlights = DEFAULT_HIGHLIGHTS,
  formTitle,
  formSubtitle,
  children,
}) => {
  const site = useSiteName();
  return (
    <div className="relative min-h-screen flex flex-col bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white overflow-x-hidden transition-colors duration-300 selection:bg-brand selection:text-white">
      {/* Motion Graphics Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden select-none">
        <div
          className="absolute inset-0 opacity-35 dark:opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
            maskImage: 'radial-gradient(circle at center, black 25%, transparent 78%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 78%)',
          }}
        />
      </div>


      {/* Main Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        {/* Left Showcase Panel */}
        <div className="hidden lg:flex flex-col justify-center relative">
          {/* Orbital Accent Ring */}
          <div className="animate-spin-orbit absolute left-1/2 top-1/2 w-[460px] h-[460px] rounded-full border border-dashed border-black/10 dark:border-white/10 pointer-events-none">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-brand dark:bg-brand" />
          </div>

          <div className="relative z-10 max-w-lg">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-[#F4F4F5] dark:bg-[#141417] px-3.5 py-1.5 mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#09090B] dark:text-[#D4D4D8]">
                {eyebrow}
              </span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#09090B] dark:text-white mb-5">
              {title} <span className="text-silver-shimmer">{highlightText}</span>
            </h1>

            <p className="text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed mb-9">
              {subtitle}
            </p>

            {/* 2x2 Bento Stats */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {highlights.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5]/90 dark:bg-[#141417]/85 p-5 shadow-sm dark:shadow-none"
                >
                  <div className="text-2xl font-extrabold text-[#09090B] dark:text-white">
                    {item.value}
                  </div>
                  <div className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mt-1">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Floating Trust Strip */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#09090B] dark:text-white" />
                Escrow-Protected Wallet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-[#09090B] dark:text-white" />
                Automated Instant Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#09090B] dark:text-white" />
                24/7 Support
              </span>
            </div>
          </div>
        </div>

        {/* Right Form Column (No Card Background) */}
        <div className="w-full max-w-md mx-auto">
          <div className="relative p-2 sm:p-4 bg-transparent">
            {/* Logo at Top of Form */}
            <div className="flex flex-col items-center text-center mb-6">
              <Link to="/" aria-label={`${site} Home`} className="inline-flex items-center select-none mb-4">
                <BrandLogo imgClassName="h-11" wordmarkSize="text-3xl" />
              </Link>

              <h2 className="text-2xl font-extrabold tracking-tight text-[#09090B] dark:text-white">
                {formTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">{formSubtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthShell;
