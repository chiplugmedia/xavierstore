import React from 'react';
import {
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Music2,
  Send,
  Linkedin,
  Twitch,
  Ghost,
  Disc3,
  Mail,
  MessageCircle,
  Globe,
} from 'lucide-react';

export type BrandId =
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'telegram'
  | 'spotify'
  | 'linkedin'
  | 'twitch'
  | 'snapchat'
  | 'gmail'
  | 'whatsapp';

export interface SocialBrand {
  id: BrandId;
  name: string;
  icon: React.ElementType;
  /** CSS background of the icon tile (solid colour or the brand gradient) */
  bg: string;
  /** icon colour on top of `bg` */
  fg: string;
  /** main brand colour, used for glows, bars and active states */
  color: string;
  /** dark brand tiles need an outline to stay visible in dark mode */
  outline?: boolean;
  /** extra icon effect (e.g. TikTok's cyan/pink offset) */
  iconFilter?: string;
}

export const SOCIAL_BRANDS: Record<BrandId, SocialBrand> = {
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    icon: Instagram,
    bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)',
    fg: '#ffffff',
    color: '#d6249f',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    icon: Music2,
    bg: '#000000',
    fg: '#ffffff',
    color: '#fe2c55',
    outline: true,
    iconFilter: 'drop-shadow(1.5px 1.5px 0 #fe2c55) drop-shadow(-1.5px -1.5px 0 #25f4ee)',
  },
  facebook: { id: 'facebook', name: 'Facebook', icon: Facebook, bg: '#1877f2', fg: '#ffffff', color: '#1877f2' },
  youtube: { id: 'youtube', name: 'YouTube', icon: Youtube, bg: '#ff0000', fg: '#ffffff', color: '#ff0000' },
  x: { id: 'x', name: 'X / Twitter', icon: Twitter, bg: '#000000', fg: '#ffffff', color: '#71717a', outline: true },
  telegram: { id: 'telegram', name: 'Telegram', icon: Send, bg: '#26a5e4', fg: '#ffffff', color: '#26a5e4' },
  spotify: { id: 'spotify', name: 'Spotify', icon: Disc3, bg: '#1db954', fg: '#000000', color: '#1db954' },
  linkedin: { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, bg: '#0a66c2', fg: '#ffffff', color: '#0a66c2' },
  twitch: { id: 'twitch', name: 'Twitch', icon: Twitch, bg: '#9146ff', fg: '#ffffff', color: '#9146ff' },
  snapchat: { id: 'snapchat', name: 'Snapchat', icon: Ghost, bg: '#fffc00', fg: '#000000', color: '#e6d800' },
  gmail: { id: 'gmail', name: 'Gmail', icon: Mail, bg: '#ffffff', fg: '#ea4335', color: '#ea4335', outline: true },
  whatsapp: { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle, bg: '#25d366', fg: '#ffffff', color: '#25d366' },
};

const SIZES = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
};

/** Platform ids from the backend: a brand, or 'other' for anything else */
export type PlatformId = BrandId | 'other';

export const isBrand = (id: string | null | undefined): id is BrandId => !!id && id in SOCIAL_BRANDS;

/** BrandIcon that also accepts 'other' (neutral silver tile with a fallback icon) */
export const PlatformIcon: React.FC<{
  id: PlatformId | string;
  size?: keyof typeof SIZES;
  className?: string;
  fallback?: React.ElementType;
}> = ({ id, size = 'md', className = '', fallback: Fallback }) => {
  if (isBrand(id)) return <BrandIcon id={id} size={size} className={className} />;
  const s = SIZES[size];
  const Icon = Fallback || Globe;
  return (
    <span className={`dx-accent flex shrink-0 items-center justify-center ${s.box} shadow-sm ${className}`}>
      <Icon className={`dx-icon ${s.icon}`} />
    </span>
  );
};

/** Brand-coloured icon tile, e.g. <BrandIcon id="instagram" size="lg" /> */
export const BrandIcon: React.FC<{ id: BrandId; size?: keyof typeof SIZES; className?: string }> = ({
  id,
  size = 'md',
  className = '',
}) => {
  const b = SOCIAL_BRANDS[id];
  const Icon = b.icon;
  const s = SIZES[size];
  return (
    <span
      className={`flex shrink-0 items-center justify-center ${s.box} ${
        b.outline ? 'ring-1 ring-zinc-200 dark:ring-white/15' : ''
      } shadow-sm ${className}`}
      style={{ background: b.bg, color: b.fg }}
    >
      <Icon className={`dx-icon ${s.icon}`} style={b.iconFilter ? { filter: b.iconFilter } : undefined} />
    </span>
  );
};
