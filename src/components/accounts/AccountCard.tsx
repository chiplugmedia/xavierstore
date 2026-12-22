import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ShieldCheck, CalendarDays, Globe, Users, Tag, Zap, ShoppingBag } from 'lucide-react';
import { PlatformIcon, SOCIAL_BRANDS, isBrand, type BrandId } from '../../data/socialBrands';

/* ------------------------------------------------------------------ */
/* Shared "Buy Account" listing card — used by the user dashboard and  */
/* the public Services → Buy Account page so both look the same.       */
/* ------------------------------------------------------------------ */

type Feature = 'email' | '2fa' | 'aged' | 'country' | 'followers' | 'tag';

export interface Listing {
  id: string; // sku
  platform: BrandId | 'other';
  category: string;
  title: string;
  fullName: string;
  price: number;
  stock: number; // -1 = provider doesn't count (sells up to `max`)
  inStock: boolean;
  min: number;
  max: number;
  features: { kind: Feature; label: string }[];
  description: string;
  /** image URL from the provider's API (product, platform or category icon) */
  icon: string | null;
}

const featureKind = (label: string): Feature => {
  const l = label.toLowerCase();
  if (/2fa|two.?factor|recovery|cloud pass/.test(l)) return '2fa';
  if (/mail|imap|pop3|smtp/.test(l)) return 'email';
  if (/aged|old|\b(19|20)\d\d\b|year|month/.test(l)) return 'aged';
  if (/follower|friend|connection|subs|karma|likes/.test(l)) return 'followers';
  if (/\bip\b|usa|uk|europe|country|countries|region|asia|africa|\bus\b/.test(l)) return 'country';
  return 'tag';
};

/** "Gmail Accounts | 2 Years Old | SMS Verified | 2FA" → title + feature chips */
export const toListing = (p: any): Listing => {
  const parts = String(p.name || '').split('|').map((s: string) => s.trim()).filter(Boolean);
  const title = parts[0] || p.category || 'Account';
  return {
    id: p.sku ?? p.id,
    platform: isBrand(p.platform) ? p.platform : 'other',
    category: p.category || '',
    title,
    fullName: p.name,
    price: Number(p.price) || 0,
    stock: Number(p.stock),
    inStock: !!p.inStock,
    min: Math.max(1, Number(p.min) || 1),
    max: Math.max(1, Number(p.max) || 1),
    features: parts.slice(1, 5).map((label: string) => ({ kind: featureKind(label), label: label.length > 28 ? `${label.slice(0, 26)}…` : label })),
    description: String(p.description || '').replace(/\s+/g, ' ').trim(),
    icon: typeof p.icon === 'string' && /^https:\/\//i.test(p.icon) ? p.icon : null,
  };
};

/**
 * The product's icon from the API; falls back to the platform icon when there is none
 * or the image fails to load. `className` sizes it (same classes as PlatformIcon).
 */
export const ProductIcon: React.FC<{ listing: Listing; size?: 'sm' | 'lg'; className?: string }> = ({ listing, size = 'lg', className = '' }) => {
  const [broken, setBroken] = useState(false);
  if (!listing.icon || broken) {
    return <PlatformIcon id={listing.platform} size={size} fallback={ShoppingBag} className={className} />;
  }
  const box = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-12 w-12 rounded-2xl';
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-white dark:bg-white/[0.06] ring-1 ring-black/5 dark:ring-white/10 ${box} ${className}`}>
      <img
        src={listing.icon}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setBroken(true)}
        className="h-full w-full object-cover"
      />
    </span>
  );
};

/** How many can be bought right now (provider counts when stock ≥ 0, otherwise up to `max`) */
export const stockCount = (l: Listing) => (!l.inStock ? 0 : l.stock >= 0 ? l.stock : l.max);
export const isSoldOut = (l: Listing) => stockCount(l) <= 0;
export const stockLabel = (l: Listing) => {
  const n = stockCount(l);
  if (n <= 0) return 'Sold out';
  return n <= 5 ? `Only ${n} left` : `${n.toLocaleString()} in stock`;
};
export const maxQty = (l: Listing) => Math.max(l.min, Math.min(l.max, stockCount(l)));

const FEATURE_ICON: Record<Feature, React.ElementType> = {
  email: Mail,
  '2fa': ShieldCheck,
  aged: CalendarDays,
  country: Globe,
  followers: Users,
  tag: Tag,
};

export const platformName = (id: BrandId | 'other') => (id === 'other' ? 'More' : SOCIAL_BRANDS[id].name);
export const platformColor = (id: BrandId | 'other') => (id === 'other' ? '#71717a' : SOCIAL_BRANDS[id].color);
export const platformBg = (id: BrandId | 'other') => (id === 'other' ? 'linear-gradient(135deg,#a1a1aa,#3f3f46)' : SOCIAL_BRANDS[id].bg);

export const formatNaira = (v: number) => `₦${v.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const accountCardBase = 'rounded-3xl border border-zinc-200 dark:border-white/[0.07] bg-white dark:bg-[#111113]';

interface Props {
  listing: Listing;
  /** position in the grid (drives the stagger animation) */
  index: number;
  /** largest stock in the list, for the meter */
  maxStock: number;
  /** dashboard: open the purchase sheet */
  onBuy?: (l: Listing) => void;
  /** public site: link the card to this page instead */
  buyTo?: string;
}

export const AccountCard: React.FC<Props> = ({ listing: l, index: i, maxStock, onBuy, buyTo }) => {
  const color = platformColor(l.platform);
  const bg = platformBg(l.platform);
  const count = stockCount(l);
  const soldOut = count <= 0;
  const low = !soldOut && count <= 5;
  const delay = Math.min(i % 24, 8) * 55;

  const button = (
    <span
      className={`dx-btn-glow inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold max-sm:w-full sm:px-4 transition-transform ${
        soldOut ? 'cursor-not-allowed opacity-40 [animation:none]' : 'active:scale-95'
      }`}
    >
      <ShoppingBag className="h-3.5 w-3.5" />
      {soldOut ? 'Sold out' : 'Buy'}
    </span>
  );

  const body = (
    <>
      {/* brand stripe */}
      <span className="dx-fill absolute inset-x-0 top-0 h-1" style={{ background: bg, ['--d' as any]: `${300 + delay}ms` }} />

      <div className="relative flex items-start gap-2 sm:gap-3">
        <ProductIcon listing={l} size="lg" className="transition-transform duration-500 max-sm:!h-9 max-sm:!w-9 max-sm:[&_svg]:!h-4 max-sm:[&_svg]:!w-4" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.1em] sm:text-[11px] sm:tracking-[0.12em]" style={{ color }} title={l.category}>
            {l.category || platformName(l.platform)}
          </p>
          <h3 className="line-clamp-2 text-[13px] font-bold leading-snug sm:text-sm text-zinc-900 dark:text-white" title={l.fullName}>
            {l.title}
          </h3>
        </div>
      </div>

      {l.description && l.description !== l.fullName && (
        <p className="relative mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{l.description}</p>
      )}

      <div className="relative mt-3 flex flex-wrap gap-1.5">
        {l.features.map((f, fi) => {
          const Icon = FEATURE_ICON[f.kind];
          return (
            <span key={`${fi}-${f.label}`} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
              <Icon className="h-3 w-3" /> {f.label}
            </span>
          );
        })}
      </div>

      {/* stock meter */}
      <div className="relative mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 text-[10px] font-semibold sm:text-[11px]">
          <span className={soldOut ? 'text-rose-500' : low ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-500 dark:text-zinc-400'}>{stockLabel(l)}</span>
          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
            <Zap className="h-3 w-3" /> {l.min > 1 ? `Min ${l.min}` : 'Fast'}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
          <div
            className="dx-fill h-full rounded-full"
            style={{ width: `${soldOut ? 0 : Math.max(6, (count / Math.max(1, maxStock)) * 100)}%`, background: bg, ['--d' as any]: `${300 + delay}ms` }}
          />
        </div>
      </div>

      <div className="relative mt-auto flex flex-wrap items-end justify-between gap-2 pt-4 sm:gap-3 sm:pt-5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">Price</p>
          <p className="truncate text-lg font-extrabold tabular-nums sm:text-xl text-zinc-900 dark:text-white">{formatNaira(l.price)}</p>
        </div>
        {onBuy ? (
          <button type="button" disabled={soldOut} onClick={() => onBuy(l)} className="shrink-0 rounded-xl disabled:cursor-not-allowed max-sm:w-full">
            {button}
          </button>
        ) : (
          button
        )}
      </div>
    </>
  );

  const cls = `${accountCardBase} dx-brand-card dx-reveal group relative flex flex-col overflow-hidden p-3 sm:p-5 ${soldOut ? 'pointer-events-none select-none opacity-60' : ''}`;
  const style = { ['--brand' as any]: color, ['--d' as any]: `${delay}ms` };

  // Public page: the whole card is a link — but only while it has stock
  if (buyTo && !soldOut) {
    return (
      <Link to={buyTo} className={`${cls} active:scale-[0.99]`} style={style}>
        {body}
      </Link>
    );
  }
  return (
    <article className={cls} style={style} aria-disabled={soldOut || undefined}>
      {body}
    </article>
  );
};
