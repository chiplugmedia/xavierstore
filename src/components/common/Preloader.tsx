import React, { useEffect, useState } from 'react';
import { BrandLogo, useBranding, useSiteName } from '../brand/BrandLogo';
import { logoUrl } from '../../services/api';

interface PreloaderProps {
  /** If provided, overrides default internal display timer */
  isLoading?: boolean;
  minDuration?: number;
}

/** Built-in animated "Te" mark (plays once in ~1.3s, then holds) */
const DEFAULT_ANIM = { light: '/brand/xavierstore-mark-light-loader.webp', dark: '/brand/xavierstore-mark-dark-loader.webp' };

export const Preloader: React.FC<PreloaderProps> = ({ isLoading, minDuration = 1600 }) => {
  const site = useSiteName();
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const v = useBranding();
  // wait for the branding info so the default animation doesn't swap to an uploaded icon mid-play
  const icon = v
    ? (() => {
        const light = v.icon_light ? logoUrl('icon_light', v.icon_light) : null;
        const dark = v.icon_dark ? logoUrl('icon_dark', v.icon_dark) : light;
        return { light: light || DEFAULT_ANIM.light, dark: dark || DEFAULT_ANIM.dark };
      })()
    : null;

  useEffect(() => {
    if (isLoading !== undefined) {
      if (!isLoading) {
        setFading(true);
        const timer = setTimeout(() => setVisible(false), 500);
        return () => clearTimeout(timer);
      } else {
        setVisible(true);
        setFading(false);
      }
      return;
    }

    const fadeTimer = setTimeout(() => {
      setFading(true);
      const removeTimer = setTimeout(() => {
        setVisible(false);
      }, 500);
      return () => clearTimeout(removeTimer);
    }, minDuration);

    return () => clearTimeout(fadeTimer);
  }, [isLoading, minDuration]);

  if (!visible) return null;

  return (
    <div
      id="pageLoader"
      aria-label={`Loading ${site}`}
      className={`fixed inset-0 bg-white dark:bg-[#09090B] flex items-center justify-center z-[9999] transition-all duration-500 ease-out overflow-hidden ${
        fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Masked Grid Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35 dark:opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(circle at center, black 20%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 20%, transparent 70%)',
        }}
      />

      {/* Ambient Radial Spotlight */}

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Motion Graphic Orbital Emblem */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-7">
          {/* Outer Dashed Orbit Ring */}
          <div className="animate-loader-ring-reverse absolute inset-0 rounded-full border border-dashed border-black/15 dark:border-white/20">
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-brand dark:bg-brand shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
          </div>

          {/* Middle Segmented SVG Arc Ring */}
          <svg
            viewBox="0 0 100 100"
            className="animate-loader-ring absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="70 40 25 40"
              strokeLinecap="round"
              className="text-brand/40 dark:text-brand/60"
            />
          </svg>

          {/* Soft Ping Halo */}
          <div className="absolute inset-5 rounded-full border border-black/10 dark:border-white/15 animate-ping" />

          {/* Center: the animated "Te" icon (or the icon uploaded in Admin → Settings) */}
          <div className="relative h-20 w-20">
            {icon && (
              <>
                <img src={icon.light} alt="" draggable={false} className="block h-20 w-20 object-contain dark:hidden" />
                <img src={icon.dark} alt="" draggable={false} className="hidden h-20 w-20 object-contain dark:block" />
              </>
            )}
          </div>
        </div>

        {/* Brand logo (uploaded image, or the Audiowide wordmark) */}
        <div className="animate-fade-up select-none">
          <BrandLogo imgClassName="h-10 sm:h-12" wordmarkSize="text-3xl sm:text-4xl" />
        </div>

        {/* Sleek Silver Beam Loader */}
        <div className="w-48 h-1 mt-5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden relative">
          <span className="absolute top-0 h-full rounded-full bg-gradient-to-r from-brand-300 via-brand to-brand-300 dark:from-brand-400 dark:via-brand dark:to-brand-300 animate-lineLoader shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
        </div>

       
      </div>
    </div>
  );
};
