import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Globe, ShoppingCart, Zap } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { SiRoblox } from 'react-icons/si';

interface AccountListing {
  id: 'facebook' | 'roblox' | 'instagram' | 'twitter';
  badgeBg: string;
  price: string;
  billingLabel: string;
  isOneTimePill: boolean;
  hasAutoLog: boolean;
  hasOneTimeTag: boolean;
  title: string;
  titleVerified?: boolean;
  description: string;
  slotsText: string;
  sellerName: string;
  sellerSub: string;
  sellerAvatarBg: string;
  sellerBadgeText: string;
}

const LISTINGS: AccountListing[] = [
  {
    id: 'facebook',
    badgeBg: 'bg-[#1877F2]',
    price: '₦2,400',
    billingLabel: '/ MO',
    isOneTimePill: false,
    hasAutoLog: false,
    hasOneTimeTag: false,
    title: 'Facebook',
    titleVerified: true,
    description: 'High quality USA Facebook account with page',
    slotsText: '5 of 5 slots open',
    sellerName: 'Trust',
    sellerSub: 'Pro Verified Merchant',
    sellerAvatarBg: 'bg-[#09090B] text-white dark:bg-white/15 dark:text-white',
    sellerBadgeText: 'TR',
  },
  {
    id: 'roblox',
    badgeBg: 'bg-black border border-white/15',
    price: '₦2,400',
    billingLabel: 'ONE-TIME',
    isOneTimePill: true,
    hasAutoLog: true,
    hasOneTimeTag: true,
    title: 'Roblox Accounts | The profiles information is partially filled....',
    description:
      'Instant automated delivery to your Xavierstore dashboard. Verified PVA Account with...',
    slotsText: '159 of 159 slots open',
    sellerName: 'Xavierstore',
    sellerSub: 'Official · Verified listing',
    sellerAvatarBg: 'bg-brand text-white dark:bg-brand dark:text-white',
    sellerBadgeText: 'TV',
  },
  {
    id: 'instagram',
    badgeBg: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]',
    price: '₦2,400',
    billingLabel: 'ONE-TIME',
    isOneTimePill: true,
    hasAutoLog: true,
    hasOneTimeTag: true,
    title: 'Instagram Accounts | Fresh & Clean | Verified by...',
    description:
      'Instant automated delivery to your Xavierstore dashboard. Verified PVA Account with...',
    slotsText: '112 of 112 slots open',
    sellerName: 'Xavierstore',
    sellerSub: 'Official · Verified listing',
    sellerAvatarBg: 'bg-brand text-white dark:bg-brand dark:text-white',
    sellerBadgeText: 'TV',
  },
  {
    id: 'twitter',
    badgeBg: 'bg-black border border-white/15',
    price: '₦2,400',
    billingLabel: 'ONE-TIME',
    isOneTimePill: true,
    hasAutoLog: true,
    hasOneTimeTag: true,
    title: 'x.com(Twitter) accounts | Verified by sms. By email verifi...',
    description:
      'Instant automated delivery to your Xavierstore dashboard. Verified PVA Account with...',
    slotsText: '142 of 142 slots open',
    sellerName: 'Xavierstore',
    sellerSub: 'Official · Verified listing',
    sellerAvatarBg: 'bg-brand text-white dark:bg-brand dark:text-white',
    sellerBadgeText: 'TV',
  },
];

function renderListingIcon(id: AccountListing['id']) {
  const iconClass = 'h-7 w-7 text-white';
  switch (id) {
    case 'facebook':
      return <FaFacebookF className={iconClass} />;
    case 'roblox':
      return <SiRoblox className={iconClass} />;
    case 'instagram':
      return <FaInstagram className={iconClass} />;
    case 'twitter':
      return <FaXTwitter className={iconClass} />;
  }
}

export const AccountListingsSection: React.FC = () => {
  return (
    <section className="mt-20">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {LISTINGS.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] shadow-sm dark:shadow-none overflow-hidden flex flex-col justify-between transition-colors duration-300"
          >
            {/* Top Banner Area */}
            <div className="p-5 bg-black/[0.04] dark:bg-white/[0.03] border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
              {/* Circular Platform Icon Badge */}
              <div
                className={`h-16 w-16 rounded-full ${item.badgeBg} flex items-center justify-center shadow-md shrink-0`}
                aria-label={item.id}
              >
                {renderListingIcon(item.id)}
              </div>

              {/* Price Box */}
              <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#09090B] px-3.5 py-2.5 text-center shadow-xs min-w-[96px]">
                <div className="text-base font-extrabold text-[#09090B] dark:text-white">
                  {item.price}
                </div>
                {item.isOneTimePill ? (
                  <span className="mt-1 inline-block rounded-full bg-black/5 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#09090B] dark:text-[#D4D4D8]">
                    {item.billingLabel}
                  </span>
                ) : (
                  <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#52525B] dark:text-[#A1A1AA]">
                    {item.billingLabel}
                  </div>
                )}
              </div>
            </div>

            {/* Card Body */}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                {/* Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mb-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-white/5 text-[10px] font-bold uppercase tracking-wide text-[#09090B] dark:text-[#E4E4E7]">
                    SOCIAL
                  </span>

                  {item.hasAutoLog && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-white/5 text-[10px] font-bold uppercase tracking-wide text-[#09090B] dark:text-[#D4D4D8]">
                      <Zap className="h-2.5 w-2.5" />
                      AUTO LOG
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-white/5 text-[10px] font-bold uppercase tracking-wide text-[#52525B] dark:text-[#D4D4D8]">
                    <Globe className="h-2.5 w-2.5" />
                    GLOBAL
                  </span>

                  {item.hasOneTimeTag && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-white/5 text-[10px] font-bold uppercase tracking-wide text-[#09090B] dark:text-[#D4D4D8]">
                      ONE-TIME
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-sm font-bold text-[#09090B] dark:text-white leading-snug flex items-center gap-1.5">
                  <span className="line-clamp-2">{item.title}</span>
                  {item.titleVerified && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                </h3>

                {/* Description */}
                <p className="mt-2 text-xs leading-relaxed text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                  {item.description}
                </p>

                {/* Slots & Progress */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[#52525B] dark:text-[#A1A1AA]">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      {item.slotsText}
                    </span>
                    <span className="font-bold text-[#09090B] dark:text-[#D4D4D8]">0%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className="h-full w-0 rounded-full bg-brand dark:bg-brand" />
                  </div>
                </div>

                {/* Merchant Box */}
                <div className="mt-4 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#09090B]/70 px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-lg ${item.sellerAvatarBg} flex items-center justify-center text-[11px] font-extrabold shrink-0`}
                    >
                      {item.sellerBadgeText}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#09090B] dark:text-white truncate">
                        {item.sellerName}
                      </div>
                      <div className="text-[10px] text-[#52525B] dark:text-[#A1A1AA] truncate">
                        {item.sellerSub}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-[#09090B] dark:text-[#D4D4D8] shrink-0" />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex items-center gap-2.5">
                <Link
                  to="/register"
                  className="flex-1 h-11 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center transition-colors"
                >
                  BUY NOW
                </Link>
                <Link
                  to="/register"
                  aria-label={`Add ${item.id} to cart`}
                  className="h-11 w-11 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-transparent text-[#09090B] dark:text-[#E4E4E7] inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <ShoppingCart className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default AccountListingsSection;
