import React, { useState } from 'react';
import { AppHome } from '../mobile/AppHome';
import {
  Hero,
  ServicesMarquee,
  WhoWeAre,
  HowItWorks,
  ServicesSection,
  FAQ,
  FinalCTA,
} from '../../components/landing';

export const Home: React.FC = () => {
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

  if (isAppMode) {
    return <AppHome />;
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-0">
      <Hero />
      <ServicesMarquee />
      <WhoWeAre />
      <HowItWorks />
      <ServicesSection />
      <FAQ />
      <FinalCTA />
    </div>
  );
};
