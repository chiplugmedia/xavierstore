import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatedOutlet } from '../components/motion/AnimatedOutlet';
import { Navbar, Footer } from '../components/landing';

export function PublicLayout() {
  const location = useLocation();
  const [isAppMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('mode') === 'app' || urlParams.get('app') === 'true') {
      try {
        localStorage.setItem('logtek_is_app', 'true');
      } catch {}
      return true;
    }
    try {
      if (localStorage.getItem('logtek_is_app') === 'true') return true;
    } catch {}
    const isCapacitor = Boolean((window as any).Capacitor?.isNativePlatform?.());
    const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || Boolean((navigator as any).standalone);
    return isCapacitor || isStandalone;
  });

  if (isAppMode && location.pathname === '/') {
    return <Outlet />;
  }

  // Home page uses the glowing "neon" style in both themes (see .home-neon in index.css)
  const isHome = location.pathname === '/';

  return (
    <div
      className={`min-h-screen flex flex-col overflow-x-hidden bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white transition-colors duration-300 selection:bg-brand selection:text-white ${
        isHome ? 'home-neon' : ''
      }`}
    >
      <Navbar />
      <main className="flex-1">
        <AnimatedOutlet />
      </main>
      <Footer />
    </div>
  );
}
