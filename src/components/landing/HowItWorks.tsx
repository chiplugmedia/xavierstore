import React, { useEffect, useRef, useState } from 'react';
import { Send, TrendingUp, UserPlus, Wallet } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Create Account',
    description: 'Sign up in seconds with just your email. No complicated verification needed.',
    icon: UserPlus,
  },
  {
    step: '02',
    title: 'Add Funds',
    description:
      'Top up your wallet using your preferred payment method. Multiple options available.',
    icon: Wallet,
  },
  {
    step: '03',
    title: 'Place Order',
    description:
      'Select your service, enter your link, and watch the magic happen instantly.',
    icon: Send,
  },
  {
    step: '04',
    title: 'See Results',
    description:
      'Track your order in real-time and watch your engagement grow exponentially.',
    icon: TrendingUp,
  },
];

export const HowItWorks: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (hoveredStep !== null) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [hoveredStep]);

  const highlighted = hoveredStep !== null ? hoveredStep : activeStep;

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="mt-24 scroll-mt-24 relative overflow-hidden py-4"
    >
      {/* Subtle Ambient Silver Glow */}

      {/* Centered Header */}
      <div
        className={`relative z-10 text-center mb-14 transition-all duration-700 ${
          inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
      >
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-black/10 dark:border-white/15 bg-[#F4F4F5] dark:bg-[#141417] text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] mb-4">
          <span className="h-1.5 w-1.5 rounded-full bg-brand dark:bg-brand animate-pulse" />
          Simple Process
        </span>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#09090B] dark:text-white mb-3">
          How It <span className="text-silver-shimmer">Works</span>
        </h2>
        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-xl mx-auto">
          Get started in just a few simple steps. It&apos;s never been easier to grow your social
          media presence.
        </p>
      </div>

      {/* 4 Step Cards with Animated Energy Track */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Continuous Desktop Connecting Track + Traveling Light Beam */}
        <div className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-[2px] bg-black/10 dark:bg-white/10 overflow-hidden pointer-events-none rounded-full">
          <div className="animate-step-flow absolute top-0 h-full w-28 bg-gradient-to-r from-transparent via-brand dark:via-brand to-transparent" />
        </div>

        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          const isHighlighted = highlighted === idx;

          return (
            <div
              key={item.step}
              style={{ transitionDelay: `${idx * 110}ms` }}
              className={`relative z-10 transition-all duration-700 ${
                inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div
                className={`group relative h-full rounded-2xl border p-6 overflow-hidden transition-all duration-500 ${
                  isHighlighted
                    ? 'border-[#09090B]/40 dark:border-white/40 bg-white dark:bg-[#18181D] -translate-y-1.5 shadow-xl shadow-black/10 dark:shadow-[0_18px_45px_-15px_rgba(255,255,255,0.12)]'
                    : 'border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] shadow-sm dark:shadow-none'
                }`}
              >
                {/* Active Top Silver Edge Highlight */}
                <div
                  className={`absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand dark:via-brand to-transparent transition-opacity duration-500 ${
                    isHighlighted ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Top Row: Step Number + Animated Icon Tile */}
                <div className="flex items-center justify-between mb-5">
                  <div
                    className={`text-5xl font-extrabold tracking-tight select-none transition-colors duration-500 ${
                      isHighlighted
                        ? 'text-[#09090B]/30 dark:text-white/35'
                        : 'text-black/15 dark:text-white/15'
                    }`}
                  >
                    {item.step}
                  </div>

                  <div
                    className={`relative h-10 w-10 rounded-xl border flex items-center justify-center transition-all duration-500 ${
                      isHighlighted
                        ? 'bg-brand text-white border-brand dark:bg-brand dark:text-white dark:border-brand scale-110'
                        : 'bg-white dark:bg-[#09090B] text-[#52525B] dark:text-[#A1A1AA] border-black/10 dark:border-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {isHighlighted && (
                      <span className="absolute -inset-1 rounded-xl border border-black/20 dark:border-white/30 animate-ping opacity-40 pointer-events-none" />
                    )}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-[#09090B] dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default HowItWorks;
