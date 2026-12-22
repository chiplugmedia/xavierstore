export interface PlatformItem {
  id: 'tiktok' | 'facebook' | 'instagram' | 'whatsapp' | 'telegram' | 'youtube';
  name: string;
  subtitle: string;
  tileClass: string;
}

export const PLATFORMS: PlatformItem[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    subtitle: 'Likes, views, followers',
    tileClass: 'bg-black',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    subtitle: 'Post likes, page followers',
    tileClass: 'bg-[#1877F2]',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    subtitle: 'Followers, likes, views',
    tileClass: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    subtitle: 'Channel reactions',
    tileClass: 'bg-[#25D366]',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    subtitle: 'Members, views, reactions',
    tileClass: 'bg-[#229ED9]',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'Views and more',
    tileClass: 'bg-[#FF0000]',
  },
];
