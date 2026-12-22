import React from 'react';
import { Award, FileCheck2, GraduationCap, Lightbulb, Radio, Signal, Smartphone, Wifi, Zap } from 'lucide-react';
import { SiTiktok } from 'react-icons/si';
import { FaFacebookF, FaInstagram, FaTelegramPlane, FaWhatsapp, FaYoutube } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

/* ------------------------------------------------------------------ */
/* Two crossed "tape" ribbons scrolling in opposite directions:        */
/*  - blue ribbon (tilted up)   → social platforms, scrolls left       */
/*  - light ribbon (tilted down) → airtime, data, bills, exam pins     */
/* Pauses on hover; still for reduced-motion users (see .ribbon-*).   */
/* ------------------------------------------------------------------ */

interface Item {
  label: string;
  category: string;
  icon: React.ElementType;
  iconBg: string;
}

const SOCIAL: Item[] = [
  { label: 'TikTok Growth', category: 'Social media', icon: SiTiktok, iconBg: 'bg-black text-white' },
  { label: 'Instagram Boost', category: 'Social media', icon: FaInstagram, iconBg: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white' },
  { label: 'Facebook', category: 'Social media', icon: FaFacebookF, iconBg: 'bg-[#1877F2] text-white' },
  { label: 'YouTube', category: 'Social media', icon: FaYoutube, iconBg: 'bg-[#FF0000] text-white' },
  { label: 'X (Twitter)', category: 'Social media', icon: FaXTwitter, iconBg: 'bg-black text-white' },
  { label: 'WhatsApp', category: 'Social media', icon: FaWhatsapp, iconBg: 'bg-[#25D366] text-white' },
  { label: 'Telegram', category: 'Social media', icon: FaTelegramPlane, iconBg: 'bg-[#229ED9] text-white' },
];

const BILLS: Item[] = [
  { label: 'MTN VTU & Data', category: 'VTU network', icon: Signal, iconBg: 'bg-[#FFCC00] text-[#111111]' },
  { label: 'Airtel Airtime & Data', category: 'VTU network', icon: Wifi, iconBg: 'bg-[#E40000] text-white' },
  { label: 'Glo & 9mobile VTU', category: 'VTU network', icon: Smartphone, iconBg: 'bg-[#00A859] text-white' },
  { label: 'SME & Gifting Data', category: 'VTU network', icon: Radio, iconBg: 'bg-[#0EA5E9] text-white' },
  { label: 'WAEC Result Pin', category: 'Exam pin', icon: GraduationCap, iconBg: 'bg-[#1D4ED8] text-white' },
  { label: 'NECO Token Pin', category: 'Exam pin', icon: FileCheck2, iconBg: 'bg-[#059669] text-white' },
  { label: 'JAMB / NABTEB Pin', category: 'Exam pin', icon: Award, iconBg: 'bg-[#7C3AED] text-white' },
  { label: 'Electricity Bills', category: 'Power & utility', icon: Zap, iconBg: 'bg-[#F59E0B] text-[#111111]' },
  { label: 'Prepaid & Postpaid', category: 'Power & utility', icon: Lightbulb, iconBg: 'bg-[#1D4ED8] text-white' },
];

/** One ribbon. `blue` = brand-blue tape with white text; otherwise a white / navy tape. */
const Ribbon: React.FC<{ items: Item[]; blue?: boolean; reverse?: boolean; tilt: string; label: string }> = ({
  items,
  blue = false,
  reverse = false,
  tilt,
  label,
}) => {
  // repeat so one copy is always wider than the screen, then double it for the seamless -50% loop
  const loop = [...items, ...items, ...items];
  return (
    <div
      className={`ribbon absolute inset-x-[-5%] ${tilt} py-3 shadow-xl ${
        blue
          ? 'z-20 bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#3B82F6] shadow-[#2563EB]/30'
          : 'z-10 border-y border-[#2563EB]/15 bg-[#EFF6FF] shadow-[#2563EB]/10 dark:border-white/10 dark:bg-[#0B1226] dark:shadow-black/40'
      }`}
      aria-label={label}
    >
      <div className={`ribbon-track flex w-max items-center ${reverse ? 'ribbon-reverse' : ''}`}>
        {[...loop, ...loop].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={`${item.label}-${idx}`} className="flex shrink-0 items-center" aria-hidden={idx >= items.length}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${item.iconBg} ${blue ? 'ring-2 ring-white/40' : ''}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="ml-2.5 leading-tight">
                <span className={`block whitespace-nowrap text-sm font-extrabold ${blue ? 'text-white' : 'text-[#0F172A] dark:text-white'}`}>
                  {item.label}
                </span>
                <span
                  className={`block whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider ${
                    blue ? 'text-white/70' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {item.category}
                </span>
              </span>
              {/* separator star */}
              <span className={`mx-7 text-lg ${blue ? 'text-white/50' : 'text-[#2563EB]/50 dark:text-[#60A5FA]/60'}`}>✦</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ServicesMarquee: React.FC = () => (
  <section
    id="features"
    aria-label="Supported social platforms, networks, exam pins and bills"
    className="ribbon-stage relative left-1/2 mt-2 h-56 w-screen -translate-x-1/2 overflow-hidden sm:h-64"
  >
    <Ribbon items={BILLS} reverse tilt="top-[64%] sm:top-1/2 -translate-y-1/2 rotate-[3deg] sm:rotate-[4deg]" label="Airtime, data, exam pins and bills" />
    <Ribbon items={SOCIAL} blue tilt="top-[34%] sm:top-1/2 -translate-y-1/2 -rotate-[3deg] sm:-rotate-[4deg]" label="Social media platforms" />
  </section>
);

export default ServicesMarquee;
