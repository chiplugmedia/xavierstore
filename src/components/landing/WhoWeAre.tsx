import React, { useEffect, useRef, useState } from 'react';
import { useSiteName } from '../brand/BrandLogo';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CheckCircle2, Heart, MessageSquareText, Phone, ShieldCheck, Sparkles, TrendingUp, Wallet, Zap } from 'lucide-react';
import { useAuth, getRoleHomePath } from '../../context/AuthContext';

/* ------------------------------------------------------------------ */
/* "Who we are" — copy on the left, photo on the right with animated   */
/* feature cards orbiting it. Motion is CSS only (see .wa-* in         */
/* index.css) and switches off for reduced-motion users.               */
/* ------------------------------------------------------------------ */

const POINTS = [
  { icon: TrendingUp, title: 'Social growth', text: 'Followers, likes and views for every major platform — delivered in minutes.' },
  { icon: Phone, title: 'Verification numbers', text: 'Get a number, receive your OTP, done. Pay only for what you use.' },
  { icon: BadgeCheck, title: 'Ready accounts', text: 'Aged and fresh social accounts, checked before they are listed.' },
  { icon: ShieldCheck, title: 'Safe wallet', text: 'Fund once, spend anywhere on the site. Every naira is tracked.' },
];

const TAGS = ['Instant delivery', '24/7 support', 'Secure payments', 'Refill guarantee'];

export const WhoWeAre: React.FC = () => {
  const site = useSiteName();
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const ctaPath = isAuthenticated ? getRoleHomePath(user?.role) : '/register';

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rise = (delay: number) => ({
    className: `transition-all duration-700 ease-out ${inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`,
    style: { transitionDelay: `${delay}ms` },
  });

  return (
    <section ref={ref} id="who-we-are" className={`wa-root relative mt-24 scroll-mt-24 overflow-x-clip py-8 ${inView ? 'wa-on' : ''}`}>
      <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        {/* ============ LEFT: copy ============ */}
        <div className="relative z-10 order-2 lg:order-1">
          <div {...rise(0)}>
            <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#F4F4F5] px-4 py-1.5 text-xs font-semibold text-[#09090B] dark:border-white/15 dark:bg-[#141417] dark:text-[#E4E4E7]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand dark:bg-brand" />
              Who We Are
            </span>
          </div>

          <h2 {...rise(80)} className={`${rise(80).className} mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight text-[#09090B] dark:text-white sm:text-4xl md:text-5xl`}>
            The engine behind <br className="hidden sm:block" />
            your next <span className="wa-word text-silver-shimmer">trend</span>.
          </h2>

          <p {...rise(160)} className={`${rise(160).className} mt-4 max-w-xl text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA] sm:text-base`}>
            {site} is one place for everything your online presence needs: grow your socials, buy ready accounts, get verification numbers
            and pay bills — all from a single wallet, with real-time tracking on every order.
          </p>

          {/* feature points */}
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {POINTS.map((p, i) => {
              const Icon = p.icon;
              const r = rise(240 + i * 90);
              return (
                <li key={p.title} style={r.style} className={`${r.className} wa-point relative overflow-hidden rounded-2xl border border-black/10 bg-[#F4F4F5] p-4 dark:border-white/10 dark:bg-[#141417]`}>
                  <span className="wa-point-line absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent dark:via-brand" style={{ animationDelay: `${i * 1.1}s` }} />
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[#09090B] dark:text-white">{p.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">{p.text}</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* tags */}
          <div {...rise(640)} className={`${rise(640).className} mt-6 flex flex-wrap gap-2`}>
            {TAGS.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 px-3 py-1 text-[11px] font-semibold text-[#3F3F46] dark:border-white/10 dark:text-[#D4D4D8]">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t}
              </span>
            ))}
          </div>

          <div {...rise(720)} className={`${rise(720).className} mt-8 flex flex-wrap gap-3`}>
            <Link
              to={ctaPath}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white active:scale-95 dark:bg-brand dark:text-white"
            >
              {isAuthenticated ? 'Go to Dashboard' : `Join ${site}`} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-black/15 px-6 py-3 text-sm font-bold text-[#09090B] active:scale-95 dark:border-white/20 dark:text-white"
            >
              See services
            </Link>
          </div>
        </div>

        {/* ============ RIGHT: animated photo ============ */}
        <div className="relative order-1 mx-auto w-full max-w-[440px] lg:order-2">
          <div {...rise(120)}>
            <div className="wa-stage relative aspect-[1920/2050]">
              {/* orbit rings */}
              <div className="wa-ring pointer-events-none absolute -inset-6 rounded-[44px] border border-dashed border-black/15 dark:border-white/15" />
              <div className="wa-ring-rev pointer-events-none absolute -inset-12 hidden rounded-[56px] border border-black/[0.06] dark:border-white/[0.06] sm:block" />

              {/* rotating silver border */}
              <div className="wa-frame absolute inset-0 rounded-[36px] p-[2px]">
                <div className="relative h-full w-full overflow-hidden rounded-[34px] bg-[#E4E4E7] dark:bg-[#141417]">
                  <img
                    src="/img/who-we-are-xavierstore.webp"
                    alt={`${site}: get all digital tools in one place`}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                  {/* sheen sweep + bottom fade */}
                  <span className="wa-sheen pointer-events-none absolute inset-0" />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent" />
                  {/* scan line */}
                  <span className="wa-scan pointer-events-none absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />

                  {/* bottom caption */}
                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-white">
                    <span className="flex items-center gap-2 text-xs font-bold">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                      Live · orders running
                    </span>
                    <span className="font-brand text-sm">{site}</span>
                  </div>
                </div>
              </div>

              {/* corner brackets */}
              {['-left-2 -top-2 border-l-2 border-t-2 rounded-tl-2xl', '-right-2 -top-2 border-r-2 border-t-2 rounded-tr-2xl', '-left-2 -bottom-2 border-b-2 border-l-2 rounded-bl-2xl', '-right-2 -bottom-2 border-b-2 border-r-2 rounded-br-2xl'].map((c, i) => (
                <span key={i} className={`wa-corner pointer-events-none absolute h-8 w-8 border-brand dark:border-brand ${c}`} style={{ animationDelay: `${i * 0.15}s` }} />
              ))}

              {/* ---- floating feature cards ---- */}
              {/* 1. order completed */}
              <div className="wa-chip wa-float-a absolute -left-4 top-[12%] sm:-left-14" style={{ ['--wa-d' as any]: '0.5s' }}>
                <div className="flex items-center gap-2.5 rounded-2xl border border-black/10 bg-white px-3 py-2.5 shadow-xl shadow-black/10 dark:border-white/10 dark:bg-[#18181B]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
                    <Heart className="h-4 w-4" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">Order completed</span>
                    <span className="block text-sm font-extrabold tabular-nums text-[#09090B] dark:text-white">
                      +<span className="wa-count">1,000</span> likes
                    </span>
                  </span>
                </div>
              </div>

              {/* 2. OTP received */}
              <div className="wa-chip wa-float-b absolute -right-3 top-[30%] sm:-right-12" style={{ ['--wa-d' as any]: '0.8s' }}>
                <div className="rounded-2xl border border-black/10 bg-white px-3 py-2.5 shadow-xl shadow-black/10 dark:border-white/10 dark:bg-[#18181B]">
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                    <MessageSquareText className="h-3.5 w-3.5" /> OTP received
                  </span>
                  <span className="mt-1 flex gap-1">
                    {['4', '8', '2', '1', '3'].map((d, i) => (
                      <span
                        key={i}
                        className="wa-digit flex h-7 w-6 items-center justify-center rounded-md bg-[#F4F4F5] font-mono text-sm font-extrabold text-[#09090B] dark:bg-white/10 dark:text-white"
                        style={{ animationDelay: `${1.1 + i * 0.12}s` }}
                      >
                        {d}
                      </span>
                    ))}
                  </span>
                </div>
              </div>

              {/* 3. growth bars */}
              <div className="wa-chip wa-float-a absolute -left-3 bottom-[22%] sm:-left-16" style={{ ['--wa-d' as any]: '1.1s' }}>
                <div className="rounded-2xl border border-black/10 bg-white px-3 py-2.5 shadow-xl shadow-black/10 dark:border-white/10 dark:bg-[#18181B]">
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                    <TrendingUp className="h-3.5 w-3.5" /> Followers
                  </span>
                  <span className="mt-1.5 flex h-10 items-end gap-1">
                    {[35, 50, 42, 66, 58, 82, 100].map((h, i) => (
                      <span
                        key={i}
                        className="wa-bar w-2.5 origin-bottom rounded-t-sm bg-gradient-to-t from-brand-300 to-brand dark:from-brand-700 dark:to-brand"
                        style={{ height: `${h}%`, animationDelay: `${1.3 + i * 0.08}s` }}
                      />
                    ))}
                  </span>
                </div>
              </div>

              {/* 4. wallet */}
              <div className="wa-chip wa-float-b absolute -right-2 bottom-[8%] sm:-right-10" style={{ ['--wa-d' as any]: '1.4s' }}>
                <div className="flex items-center gap-2.5 rounded-2xl bg-brand px-3 py-2.5 text-white shadow-xl shadow-black/20 dark:bg-brand dark:text-white">
                  <Wallet className="h-4 w-4" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-60">Wallet funded</span>
                    <span className="block text-sm font-extrabold tabular-nums">₦5,000.00</span>
                  </span>
                </div>
              </div>

              {/* 5. instant badge (top-right) */}
              <div className="wa-chip absolute -top-4 right-6" style={{ ['--wa-d' as any]: '1.7s' }}>
                <span className="wa-spark inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-[11px] font-bold text-[#09090B] shadow-lg dark:border-white/15 dark:bg-[#18181B] dark:text-white">
                  <Zap className="h-3.5 w-3.5" /> Instant
                </span>
              </div>

              {/* 6. orbiting dot with sparkle */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[112%] -translate-x-1/2 -translate-y-1/2">
                <div className="wa-orbit relative h-full w-full rounded-full">
                  <span className="absolute -top-2 left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-brand text-white shadow-[0_0_14px_rgba(161,161,170,0.9)] dark:bg-brand dark:text-white">
                    <Sparkles className="h-2.5 w-2.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhoWeAre;
