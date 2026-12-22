import React, { useEffect } from 'react';
import { setPageTitle, useSiteName } from '../../components/brand/BrandLogo';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home, LifeBuoy, LogIn } from 'lucide-react';

export const NotFound: React.FC = () => {
  const site = useSiteName();
  const navigate = useNavigate();

  useEffect(() => {
    setPageTitle('404 — Page Not Found');
  }, []);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white overflow-hidden transition-colors duration-300 selection:bg-brand selection:text-white">
      {/* Motion Graphics Backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        {/* Radial Silver Spotlight */}

        {/* Masked Perspective Grid */}
        <div
          className="absolute inset-0 opacity-35 dark:opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(circle at center, black 25%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 72%)',
          }}
        />

        {/* Rotating Concentric Orbital Rings */}
        <div className="animate-spin-orbit absolute left-1/2 top-1/2 w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] rounded-full border border-dashed border-black/10 dark:border-white/15">
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-brand dark:bg-brand shadow-[0_0_12px_rgba(255,255,255,0.6)]" />
        </div>

        <div className="animate-spin-orbit-reverse absolute left-1/2 top-1/2 w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] rounded-full border border-black/[0.06] dark:border-white/[0.07]">
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-[#71717A] dark:bg-[#A1A1AA]" />
        </div>
      </div>

    

      {/* Main Centered Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-6 pt-28 pb-12">
        <div className="w-full max-w-2xl text-center">
          {/* Status Pill */}
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-[#F4F4F5]/90 dark:bg-[#141417]/90 px-4 py-1.5 mb-6 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#09090B] dark:text-[#E4E4E7]">
              Error 404 &middot; Route Not Found
            </span>
          </div>

          {/* Floating Giant 404 */}
          <div className="animate-float-bob select-none mb-2">
            <span className="font-extrabold italic tracking-tighter text-[24vw] sm:text-[148px] leading-none text-silver-shimmer">
              404
            </span>
          </div>

          {/* Headline */}
          <h1 className="animate-fade-up text-3xl sm:text-5xl font-extrabold tracking-tight text-[#09090B] dark:text-white mb-4">
            This page <span className="text-silver-shimmer">went nowhere.</span>
          </h1>

          {/* Subtitle */}
          <p className="animate-fade-up text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-lg mx-auto leading-relaxed mb-8">
            The link you followed may be broken, moved, or no longer exists. Let&apos;s get you
            back to growing your presence on {site}.
          </p>

          {/* Action Buttons */}
          <div className="animate-fade-up flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-10">
            <Link
              to="/"
              className="btn-sheen w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-sm font-bold shadow-lg shadow-black/10 dark:shadow-white/5 transition-all"
            >
              <Home className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>

            <button
              type="button"
              onClick={handleGoBack}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-[#141417]/80 text-[#09090B] dark:text-[#E4E4E7] text-sm font-semibold transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Go Back</span>
            </button>
          </div>

          {/* Quick Links Row */}
          <div className="animate-fade-up grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto">
            <Link
              to="/#services"
              className="flex items-center justify-center gap-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5]/80 dark:bg-[#141417]/80 px-4 py-3 text-xs font-semibold text-[#09090B] dark:text-[#D4D4D8] transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore Services</span>
            </Link>
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5]/80 dark:bg-[#141417]/80 px-4 py-3 text-xs font-semibold text-[#09090B] dark:text-[#D4D4D8] transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Account Login</span>
            </Link>
            <a
              href="mailto:support@xavierstoree.com"
              className="flex items-center justify-center gap-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5]/80 dark:bg-[#141417]/80 px-4 py-3 text-xs font-semibold text-[#09090B] dark:text-[#D4D4D8] transition-colors"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              <span>Email Support</span>
            </a>
          </div>
        </div>
      </main>

    </div>
  );
};

export default NotFound;
