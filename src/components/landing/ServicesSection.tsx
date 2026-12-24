import React, { useEffect, useRef, useState } from 'react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { useSiteName } from '../brand/BrandLogo';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  CalendarClock,
  CreditCard,
  Gift,
  PhoneCall,
  PlaneTakeoff,
  QrCode,
  Rocket,
  ShoppingBag,
  Zap,
} from 'lucide-react';

interface ServiceCardItem {
  title: string;
  description: string;
  tag: string;
  iconBg: string;
  icon: React.ComponentType<{ className?: string }>;
  /** the public services page for it */
  to: string;
  /** listed but not on sale yet */
  soon?: boolean;
  /** can be bought without an account (email + card): `to` opens that checkout */
  guest?: boolean;
}

// 10 cards: the first and last are wide, so they fill 4 full rows on desktop (6 on phones)
const SERVICES: ServiceCardItem[] = [
  {
    title: 'Boosting',
    description: 'Supercharge your existing social media with real followers, likes, views, and engagement. Fast, safe, and automated delivery.',
    tag: 'Instant Boost',
    iconBg: 'bg-gradient-to-tr from-[#EC4899] to-[#8B5CF6] text-white',
    icon: Rocket,
    to: '/services/boost',
  },
  {
    title: 'Buy Social Media Account',
    description: 'Verified, ready-to-use social media accounts and logs, delivered right after payment. Buy with just your email and a card.',
    tag: 'PVA Ready',
    iconBg: 'bg-[#10B981] text-white',
    icon: ShoppingBag,
    to: '/services/accounts',
    guest: true,
  },
  {
    title: 'Pay Bills',
    description: 'Airtime, data, electricity and cable TV — paid in seconds from your wallet.',
    tag: 'VTU & Utility',
    iconBg: 'bg-[#F59E0B] text-[#111111]',
    icon: Zap,
    to: '/services/bills',
  },
  {
    title: 'Buy Numbers',
    description: 'Virtual numbers for instant SMS verification across 4,000+ services.',
    tag: '4,000+ Services',
    iconBg: 'bg-[#2563EB] text-white',
    icon: PhoneCall,
    to: '/services/numbers',
  },
  {
    title: 'Rent Numbers',
    description: 'Long-term dedicated numbers you keep for repeat verifications.',
    tag: 'Dedicated',
    iconBg: 'bg-[#1D4ED8] text-white',
    icon: CalendarClock,
    to: '/services/numbers',
  },
  {
    title: 'eSIM',
    description: 'A line or mobile data on a digital SIM: no physical card, installed in minutes with a QR code.',
    tag: 'Digital SIM',
    iconBg: 'bg-[#0EA5E9] text-white',
    icon: QrCode,
    to: '/services/esim',
    guest: true,
  },
  {
    title: 'Sending of Gifts',
    description: 'Send gifts to friends and family, paid straight from your naira wallet.',
    tag: 'New',
    iconBg: 'bg-[#E11D48] text-white',
    icon: Gift,
    to: '/services/gifts',
  },
  {
    title: 'Flight Tickets',
    description: 'Book local and international flights. Your ticket arrives in your email as a PDF.',
    tag: 'New',
    iconBg: 'bg-[#7C3AED] text-white',
    icon: PlaneTakeoff,
    to: '/services/flights',
    guest: true,
  },
  {
    title: 'Account Verification',
    description: 'Get your social media profile verified with a ready-made verification package.',
    tag: 'Blue tick',
    iconBg: 'bg-[#1E40AF] text-white',
    icon: BadgeCheck,
    to: '/services/verification',
  },
  {
    title: 'Voice Notes',
    description: 'Turn text into natural-sounding voice notes in seconds, or a recording back into text. Pay per note from your wallet.',
    tag: 'AI Voice',
    iconBg: 'bg-[#0F766E] text-white',
    icon: AudioLines,
    to: '/services/voice',
  },
];

const ServiceCard: React.FC<{
  item: ServiceCardItem;
  index: number;
  inView: boolean;
  wide?: boolean;
}> = ({ item, index, inView, wide }) => {
  const Icon = item.icon;

  return (
    <ServiceLink
      to={item.to}
      style={{ transitionDelay: `${index * 85}ms` }}
      className={`relative flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#F4F4F5] p-4 shadow-sm transition-all duration-500 dark:border-white/10 dark:bg-[#141417] dark:shadow-none sm:p-6 active:scale-[0.98] ${
        wide ? 'col-span-2' : ''
      } ${inView ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
    >
      {/* Top Row: Colored Icon + Arrow */}
      <div className="relative z-10 mb-4 flex items-start justify-between gap-2 sm:mb-5">
        <div className={`relative flex h-10 w-10 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${item.iconBg} shadow-md`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white text-[#09090B] opacity-60 dark:border-white/10 dark:bg-[#09090B] dark:text-white">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Tag, Title & Copy */}
      <div className="relative z-10 flex flex-1 flex-col">
        <span
          className={`mb-2 self-start rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider sm:text-[10px] ${
            item.soon
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
              : 'border-black/10 bg-white/80 text-[#52525B] dark:border-white/10 dark:bg-white/5 dark:text-[#D4D4D8]'
          }`}
        >
          {item.tag}
        </span>
       
        <h3 className="mb-1.5 text-[15px] font-bold leading-snug text-[#09090B] dark:text-white sm:mb-2 sm:text-lg">{item.title}</h3>
        <p className="text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA] sm:text-sm">{item.description}</p>
      </div>
    </ServiceLink>
  );
};

export const ServicesSection: React.FC = () => {
  const site = useSiteName();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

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
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="services" className="mt-24 scroll-mt-24 relative">
      {/* Header */}
      <div
        className={`max-w-2xl mb-10 transition-all duration-700 ${
          inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
      >
        <div className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#52525B] dark:text-[#A1A1AA] mb-3">
          SERVICES
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#09090B] dark:text-white mb-3">
          One account. <span className="text-silver-shimmer">Every tool you need.</span>
        </h2>
        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          From boosting and social media accounts to numbers, bills, eSIM, flights and more, {site} brings it all
          together. eSIM, social media accounts and flight tickets can be bought with just your email and a card.
        </p>
      </div>

      {/* Bento grid — same layout on phone and desktop: first card wide, then 2 (phone) / 3 (desktop) per row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {SERVICES.map((item, idx) => (
          <ServiceCard key={item.title} item={item} index={idx} inView={inView} wide={idx === 0 || idx === SERVICES.length - 1} />
        ))}
      </div>
    </section>
  );
};

export default ServicesSection;
