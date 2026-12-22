import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Clock,
  Eye,
  Fingerprint,
  HeartHandshake,
  Layers,
  Rocket,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
  CheckCircle2,
  LayoutDashboard,
  UserPlus,
} from 'lucide-react';
import { useSiteName, setPageTitle } from '../../components/brand/BrandLogo';
import { SERVICE_PAGES } from './Services';
import { BrandIcon, SOCIAL_BRANDS, type BrandId } from '../../data/socialBrands';
import { useAuth, getRoleHomePath } from '../../context/AuthContext';

/* ------------------------------------------------------------------ */
/* About — black / white / silver, motion on scroll, no hover effects. */
/* ------------------------------------------------------------------ */

const ease = [0.22, 1, 0.36, 1] as const;
const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.6, ease, delay: i * 0.08 } }),
};
const inView = { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount: 0.2 } } as const;

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#F4F4F5] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#09090B] dark:border-white/15 dark:bg-[#141417] dark:text-[#E4E4E7]">
    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand dark:bg-brand" />
    {children}
  </span>
);

const PLATFORMS = Object.keys(SOCIAL_BRANDS) as BrandId[];

const FACTS = [
  { value: '1', label: 'Naira wallet for everything' },
  { value: `${PLATFORMS.length}+`, label: 'Platforms supported' },
  { value: '24/7', label: 'Automated delivery & support' },
  { value: '₦0', label: 'To create an account' },
];

const PROBLEMS = [
  'A different website for every service',
  'Dollar prices and foreign cards that get declined',
  'Orders you can’t track and support that never replies',
];

const VALUES = [
  { icon: Zap, title: 'Fast by default', text: 'Orders start automatically the moment you pay — no waiting for someone to approve them.' },
  { icon: Eye, title: 'Nothing hidden', text: 'You see the price before you pay, and every naira in or out of your wallet has a receipt.' },
  { icon: ShieldCheck, title: 'Safe money', text: 'Transaction PIN, biometric login, login alerts and automatic sign-out keep your wallet yours.' },
  { icon: HeartHandshake, title: 'Real people', text: 'Open a support ticket from your dashboard any time. Failed or partial orders are refunded to your wallet.' },
];

const PROMISES = [
  { icon: Banknote, title: 'Priced in naira', text: 'Fund with card, bank transfer or your own personal account number.' },
  { icon: Clock, title: 'Live order tracking', text: 'Watch every order go from pending to completed in real time.' },
  { icon: BadgeCheck, title: 'Checked accounts', text: 'Accounts are checked before they are listed for sale.' },
  { icon: Fingerprint, title: 'Your account, locked', text: 'PIN for payments and passkey / fingerprint sign-in.' },
];

export function About() {
  const site = useSiteName();
  const { isAuthenticated, user } = useAuth();
  const ctaPath = isAuthenticated ? getRoleHomePath(user?.role) : '/register';

  useEffect(() => setPageTitle('About Us'), []);

  return (
    <div className="mx-auto max-w-[1280px] overflow-x-clip px-6 lg:px-8">
      {/* =========================== HERO =========================== */}
      <section className="relative pb-16 pt-32 text-center sm:pb-24 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 select-none overflow-hidden" aria-hidden>
          <div
            className="absolute inset-0 opacity-35 dark:opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
              maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
            }}
          />
          <div className="animate-spin-orbit absolute left-1/2 top-1/2 h-[440px] w-[440px] rounded-full border border-dashed border-black/10 dark:border-white/10 sm:h-[620px] sm:w-[620px]">
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-brand dark:bg-brand" />
          </div>
        </div>

        <motion.div className="relative z-10 mx-auto max-w-3xl" initial="hidden" animate="show">
          <motion.div variants={rise} custom={0}>
            <Eyebrow>About {site}</Eyebrow>
          </motion.div>
          <motion.h1
            variants={rise}
            custom={1}
            className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-[#09090B] dark:text-white sm:text-5xl md:text-6xl"
          >
            Growing online
            <br />
            <span className="text-silver-shimmer">shouldn’t be complicated.</span>
          </motion.h1>
          <motion.p variants={rise} custom={2} className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#52525B] dark:text-[#A1A1AA] sm:text-lg">
            {site} brings social growth, ready-made accounts, verification numbers and bill payments into one simple
            dashboard — paid from one naira wallet, delivered automatically, tracked from start to finish.
          </motion.p>
          <motion.div variants={rise} custom={3} className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {SERVICE_PAGES.map((s) => {
              const Icon = s.icon;
              return (
                <span
                  key={s.kind}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#3F3F46] dark:border-white/10 dark:bg-[#141417]/80 dark:text-[#D4D4D8]"
                >
                  <Icon className="h-3.5 w-3.5" /> {s.label}
                </span>
              );
            })}
          </motion.div>
        </motion.div>
      </section>

      {/* =========================== FACTS =========================== */}
      <motion.section {...inView} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {FACTS.map((f, i) => (
          <motion.div
            key={f.label}
            variants={rise}
            custom={i}
            className="rounded-2xl border border-black/10 bg-[#F4F4F5] px-5 py-6 text-center dark:border-white/10 dark:bg-[#141417]"
          >
            <div className="text-3xl font-extrabold tracking-tight text-[#09090B] tabular-nums dark:text-white sm:text-4xl">{f.value}</div>
            <div className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">{f.label}</div>
          </motion.div>
        ))}
      </motion.section>

      {/* =========================== STORY =========================== */}
      <section className="mt-24 grid items-center gap-14 lg:mt-32 lg:grid-cols-2 lg:gap-16">
        <motion.div {...inView}>
          <motion.div variants={rise} custom={0}>
            <Eyebrow>Our story</Eyebrow>
          </motion.div>
          <motion.h2 variants={rise} custom={1} className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#09090B] dark:text-white sm:text-4xl">
            Built for creators and businesses <span className="text-silver-shimmer">who just want it to work.</span>
          </motion.h2>
          <motion.p variants={rise} custom={2} className="mt-5 leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
            Growing a page or a brand online used to mean juggling many sites at once:
          </motion.p>
          <ul className="mt-4 space-y-2.5">
            {PROBLEMS.map((p, i) => (
              <motion.li key={p} variants={rise} custom={3 + i} className="flex items-start gap-3 text-sm text-[#3F3F46] dark:text-[#D4D4D8]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A1A1AA]" />
                <span className="line-through decoration-[#A1A1AA]/70">{p}</span>
              </motion.li>
            ))}
          </ul>
          <motion.p variants={rise} custom={6} className="mt-5 leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
            We built {site} to fix that. One account, one wallet in naira, and every service you need in the same place —
            with clear prices, automatic delivery and a receipt for everything.
          </motion.p>
        </motion.div>

        {/* One wallet → four services diagram */}
        <motion.div {...inView} className="relative mx-auto w-full max-w-[460px]">
          <div className="relative aspect-square">
            <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden>
              {[
                [200, 200, 70, 70],
                [200, 200, 330, 70],
                [200, 200, 70, 330],
                [200, 200, 330, 330],
              ].map(([x1, y1, x2, y2], i) => (
                <motion.line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  className="stroke-[#A1A1AA] dark:stroke-[#52525B]"
                  strokeWidth={1.5}
                  strokeDasharray="5 6"
                  variants={{ hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1, transition: { duration: 0.9, delay: 0.3 + i * 0.12, ease } } }}
                />
              ))}
              <circle cx="200" cy="200" r="120" fill="none" className="stroke-black/[0.06] dark:stroke-white/[0.06]" strokeWidth={1} />
            </svg>

            {/* centre wallet */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                variants={{ hidden: { scale: 0.8, opacity: 0 }, show: { scale: 1, opacity: 1, transition: { duration: 0.6, ease } } }}
                className="flex w-[42%] flex-col items-center rounded-3xl bg-brand px-3 py-5 text-center text-white shadow-2xl shadow-black/25 dark:bg-brand dark:text-white"
              >
                <Wallet className="h-6 w-6" />
                <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] opacity-60">One wallet</span>
                <span className="mt-0.5 text-lg font-extrabold tabular-nums sm:text-xl">₦ Naira</span>
              </motion.div>
            </div>

            {/* corner services (the diagram has 4 corners: the 4 main services) */}
            {SERVICE_PAGES.slice(0, 4).map((s, i) => {
              const Icon = s.icon;
              const pos = ['left-0 top-0', 'right-0 top-0', 'left-0 bottom-0', 'right-0 bottom-0'][i];
              return (
                <motion.div
                  key={s.kind}
                  variants={rise}
                  custom={4 + i}
                  className={`absolute ${pos} w-[36%] rounded-2xl border border-black/10 bg-white p-3 shadow-lg shadow-black/5 dark:border-white/10 dark:bg-[#18181B]`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F4F5] text-[#09090B] dark:bg-white/10 dark:text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="mt-2 block text-xs font-bold leading-tight text-[#09090B] dark:text-white sm:text-sm">{s.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-[#71717A] dark:text-[#A1A1AA] sm:text-[11px]">{s.desc}</span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* =========================== WHAT WE DO =========================== */}
      <section className="mt-24 lg:mt-32">
        <motion.div {...inView} className="mx-auto max-w-2xl text-center">
          <motion.div variants={rise} custom={0}>
            <Eyebrow>What we do</Eyebrow>
          </motion.div>
          <motion.h2 variants={rise} custom={1} className="mt-4 text-3xl font-extrabold tracking-tight text-[#09090B] dark:text-white sm:text-4xl">
            Four services. One dashboard.
          </motion.h2>
        </motion.div>

        <motion.div {...inView} className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_PAGES.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.kind} variants={rise} custom={i}>
                <Link
                  to={s.to}
                  className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-black/10 bg-[#F4F4F5] p-6 active:scale-[0.98] dark:border-white/10 dark:bg-[#141417]"
                >
                  <span className="absolute right-5 top-5 font-mono text-xs font-bold text-[#A1A1AA]">0{i + 1}</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white dark:bg-brand dark:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-extrabold text-[#09090B] dark:text-white">{s.label}</h3>
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">{s.desc}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#09090B] dark:text-white">
                    {s.soon ? 'Coming soon' : 'See prices'} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* platforms */}
        <motion.div {...inView} className="mt-8 rounded-3xl border border-black/10 p-6 dark:border-white/10 sm:p-8">
          <motion.p variants={rise} className="text-center text-xs font-bold uppercase tracking-[0.18em] text-[#71717A] dark:text-[#A1A1AA]">
            Growth for the platforms you use
          </motion.p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {PLATFORMS.map((id, i) => (
              <motion.div
                key={id}
                variants={{ hidden: { opacity: 0, scale: 0.6 }, show: { opacity: 1, scale: 1, transition: { delay: 0.15 + i * 0.04, type: 'spring', stiffness: 380, damping: 22 } } }}
              >
                <BrandIcon id={id} size="lg" />
                <span className="sr-only">{SOCIAL_BRANDS[id].name}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* =========================== VALUES =========================== */}
      <section className="mt-24 lg:mt-32">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <motion.div {...inView} className="lg:sticky lg:top-28 lg:self-start">
            <motion.div variants={rise} custom={0}>
              <Eyebrow>How we work</Eyebrow>
            </motion.div>
            <motion.h2 variants={rise} custom={1} className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#09090B] dark:text-white sm:text-4xl">
              The rules we <span className="text-silver-shimmer">don’t bend.</span>
            </motion.h2>
            <motion.p variants={rise} custom={2} className="mt-4 max-w-md leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
              Your money and your accounts are on the line every time you order. These four principles shape every feature we ship.
            </motion.p>
          </motion.div>

          <motion.ol {...inView} className="grid gap-4 sm:grid-cols-2">
            {VALUES.map((v, i) => {
              const Icon = v.icon;
              return (
                <motion.li
                  key={v.title}
                  variants={rise}
                  custom={i}
                  className="relative overflow-hidden rounded-3xl border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#111113]"
                >
                  <span className="pointer-events-none absolute -right-2 -top-6 select-none text-[96px] font-extrabold leading-none text-black/[0.04] dark:text-white/[0.04]" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-black/10 bg-[#F4F4F5] text-[#09090B] dark:border-white/10 dark:bg-white/5 dark:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-[#09090B] dark:text-white">{v.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">{v.text}</p>
                </motion.li>
              );
            })}
          </motion.ol>
        </div>
      </section>

      {/* =========================== PROMISE (dark band) =========================== */}
      <motion.section
        {...inView}
        className="relative mt-24 overflow-hidden rounded-[2rem] bg-[#09090B] px-6 py-12 text-white dark:border dark:border-white/10 dark:bg-[#0B0B0D] sm:px-10 sm:py-14 lg:mt-32"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden" aria-hidden>
          <div className="animate-step-flow absolute top-0 h-[2px] w-44 bg-gradient-to-r from-transparent via-white to-transparent opacity-80" />
        </div>
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          aria-hidden
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(161,161,170,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.25) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at top right, black 10%, transparent 60%)',
            WebkitMaskImage: 'radial-gradient(ellipse at top right, black 10%, transparent 60%)',
          }}
        />
        <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <motion.span variants={rise} custom={0} className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#A1A1AA]">
              <Layers className="h-3.5 w-3.5" /> Our promise
            </motion.span>
            <motion.h2 variants={rise} custom={1} className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Every order, <span className="text-[#A1A1AA]">accounted for.</span>
            </motion.h2>
            <motion.ul variants={rise} custom={2} className="mt-6 space-y-2.5">
              {['Price shown before you pay', 'Instant refund to wallet if an order fails', 'Receipt for every transaction'].map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-sm text-[#D4D4D8]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-white" /> {t}
                </li>
              ))}
            </motion.ul>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PROMISES.map((p, i) => {
              const Icon = p.icon;
              return (
                <motion.div key={p.title} variants={rise} custom={2 + i} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <Icon className="h-5 w-5 text-[#E4E4E7]" />
                  <h3 className="mt-3 text-sm font-bold">{p.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{p.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* =========================== CTA =========================== */}
      <motion.section {...inView} className="relative py-24 text-center sm:py-28">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="animate-spin-orbit absolute left-1/2 top-1/2 h-[340px] w-[340px] rounded-full border border-dashed border-black/10 dark:border-white/15 sm:h-[460px] sm:w-[460px]">
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-brand dark:bg-brand" />
          </div>
        </div>
        <div className="relative z-10 mx-auto max-w-xl">
          <motion.div variants={rise} custom={0}>
            <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#09090B] dark:border-white/15 dark:bg-[#09090B]/80 dark:text-[#E4E4E7]">
              <Sparkles className="h-3.5 w-3.5" /> Join us
            </span>
          </motion.div>
          <motion.h2 variants={rise} custom={1} className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#09090B] dark:text-white sm:text-4xl md:text-5xl">
            Your next trend <span className="text-silver-shimmer">starts here.</span>
          </motion.h2>
          <motion.p variants={rise} custom={2} className="mx-auto mt-3 max-w-md text-sm text-[#52525B] dark:text-[#A1A1AA] sm:text-base">
            Create a free account, fund your wallet and place your first order in minutes.
          </motion.p>
          <motion.div variants={rise} custom={3} className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={ctaPath}
              className="btn-sheen inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-7 text-sm font-extrabold text-white shadow-lg shadow-black/15 active:scale-95 dark:bg-brand dark:text-white sm:w-auto"
            >
              {isAuthenticated ? <LayoutDashboard className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {isAuthenticated ? 'Go to dashboard' : `Join ${site} free`}
            </Link>
            <Link
              to="/services"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-black/15 px-6 text-sm font-bold text-[#09090B] active:scale-95 dark:border-white/15 dark:text-[#E4E4E7] sm:w-auto"
            >
              <Rocket className="h-4 w-4" /> Explore services
            </Link>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
}

export { About as AboutSite };
export default About;
