import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { brandingService } from '../../services/api';

/**
 * Floating Telegram support button, shown only in the user dashboard (mounted in DashboardLayout).
 * The link is "Customer Support 1" in Admin → Settings → Site Settings (served as site.telegram
 * by GET /api/public/branding). No link set → no button.
 */

/** "@name", "t.me/name", "https://telegram.me/name" → "https://t.me/name"; anything else → '' (same rules as the backend) */
const telegramLink = (raw: string) => {
  let v = raw.trim();
  if (!v) return '';
  if (/^@?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v)) return `https://t.me/${v.replace(/^@/, '')}`;
  v = v.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  const m = v.match(/^(?:t\.me|telegram\.me|telegram\.dog)\/([A-Za-z0-9_+\-/]{2,100})$/i);
  return m ? `https://t.me/${m[1].replace(/\/+$/, '')}` : '';
};

let pending: Promise<string> | null = null;
const loadLink = () =>
  (pending ??= brandingService
    .get()
    .then((res) => {
      const site = res.data?.site || {};
      // site.telegram comes from the new backend; read Customer Support 1 (tagline) directly as a fallback
      const url = String(site.telegram || '') || telegramLink(String(site.tagline || ''));
      return /^https:\/\/t\.me\/[A-Za-z0-9_+\-/]+$/.test(url) ? url : '';
    })
    .catch(() => ''));

const TelegramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M21.94 4.3a1.2 1.2 0 0 0-1.62-1.3L2.9 9.74c-1.17.46-1.15 2.13.03 2.55l4.3 1.53 1.66 5.32c.23.73 1.15.95 1.68.4l2.4-2.46 4.43 3.27c.7.52 1.7.13 1.88-.72L21.94 4.3ZM9.7 13.95l7.9-6.97-6.42 8.16-.25 2.68-1.23-3.87Z" />
  </svg>
);

export const TelegramSupport: React.FC = () => {
  const [link, setLink] = useState('');
  const { pathname } = useLocation();

  useEffect(() => {
    let alive = true;
    loadLink().then((l) => alive && setLink(l));
    return () => {
      alive = false;
    };
  }, []);

  // user dashboard only
  if (!link || !pathname.startsWith('/dashboard')) return null;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with support on Telegram"
      title="Chat with support on Telegram"
      className="group fixed right-4 sm:right-5 bottom-[calc(env(safe-area-inset-bottom)+10rem)] md:bottom-[5.5rem] z-[59] flex h-14 w-14 items-center justify-center rounded-full bg-[#229ED9] text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,0.5)] transition-transform hover:scale-105 active:scale-95"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#229ED9] opacity-20" aria-hidden="true" />
      <TelegramIcon className="relative h-7 w-7 -translate-x-[1px]" />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lg group-hover:block">
        Support on Telegram
      </span>
    </a>
  );
};

export default TelegramSupport;
