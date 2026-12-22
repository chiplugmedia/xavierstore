import React, { useState } from 'react';
import { useSiteName } from '../brand/BrandLogo';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap } from 'lucide-react';

export const FinalCTA: React.FC = () => {
  const site = useSiteName();
  const [coords, setCoords] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y });
  };

  return (
    <section className="mt-24">
      <div
        className="relative px-6 py-16 sm:py-20 text-center overflow-hidden bg-transparent"
      >
        {/* Top Traveling Silver Beam */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden">
          <div className="animate-step-flow absolute top-0 h-[2px] w-44 bg-gradient-to-r from-transparent via-brand dark:via-brand to-transparent opacity-80" />
        </div>

        {/* Interactive Cursor Spotlight */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(420px circle at ${coords.x}% ${coords.y}%, rgba(212, 212, 216, 0.16), transparent 70%)`,
          }}
        />

        {/* Masked Grid & Orbital Rings */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
          <div
            className="absolute inset-0 opacity-30 dark:opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              maskImage: 'radial-gradient(circle at center, black 25%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 75%)',
            }}
          />

          <div className="animate-spin-orbit absolute left-1/2 top-1/2 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] rounded-full border border-dashed border-black/10 dark:border-white/15">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-brand dark:bg-brand" />
          </div>

          <div className="animate-spin-orbit-reverse absolute left-1/2 top-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full border border-black/[0.06] dark:border-white/[0.06]" />
        </div>

        {/* Floating Micro-Badges (Desktop) */}
        <div className="hidden lg:flex animate-float-bob absolute left-8 top-8 items-center gap-1.5 rounded-full border border-black/10 dark:border-white/15 bg-white/80 dark:bg-[#09090B]/80 px-3 py-1.5 text-[11px] font-semibold text-[#09090B] dark:text-[#D4D4D8]">
          <Zap className="h-3.5 w-3.5" />
          <span>Instant Delivery</span>
        </div>

        <div className="hidden lg:flex animate-float-bob-reverse absolute right-8 bottom-8 items-center gap-1.5 rounded-full border border-black/10 dark:border-white/15 bg-white/80 dark:bg-[#09090B]/80 px-3 py-1.5 text-[11px] font-semibold text-[#09090B] dark:text-[#D4D4D8]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Escrow Protected</span>
        </div>

        {/* Centered CTA Content */}
        <div className="relative z-10 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white/80 dark:bg-[#09090B]/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#09090B] dark:text-[#E4E4E7] mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ready to Scale</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#09090B] dark:text-white leading-tight">
            Ready to grow <span className="text-silver-shimmer">your presence?</span>
          </h2>

          <p className="mt-3 text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-md mx-auto">
            Join 150,634+ registered members using {site} every day.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to="/register"
              className="btn-sheen w-full sm:w-auto min-w-[230px] h-13 px-7 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg shadow-black/15 dark:shadow-white/10 transition-all group"
            >
              <span>Start an order</span>
              <ArrowRight className="h-4 w-4 transition-transform" />
            </Link>

            <Link
              to="/login"
              className="w-full sm:w-auto h-13 px-6 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-[#09090B]/80 text-[#09090B] dark:text-[#E4E4E7] text-sm font-semibold inline-flex items-center justify-center transition-all"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
