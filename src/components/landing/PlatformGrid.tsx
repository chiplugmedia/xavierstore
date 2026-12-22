import React from 'react';
import { Link } from 'react-router-dom';
import { SiTiktok } from 'react-icons/si';
import {
  FaFacebook,
  FaInstagram,
  FaTelegram,
  FaWhatsapp,
  FaYoutube,
} from 'react-icons/fa';
import { PLATFORMS, PlatformItem } from '../../data/platforms';

function renderPlatformIcon(id: PlatformItem['id']) {
  const iconClass = 'h-6 w-6 text-white';
  switch (id) {
    case 'tiktok':
      return <SiTiktok className={iconClass} />;
    case 'facebook':
      return <FaFacebook className={iconClass} />;
    case 'instagram':
      return <FaInstagram className={iconClass} />;
    case 'whatsapp':
      return <FaWhatsapp className={iconClass} />;
    case 'telegram':
      return <FaTelegram className={iconClass} />;
    case 'youtube':
      return <FaYoutube className={iconClass} />;
  }
}

export const PlatformGrid: React.FC = () => {
  return (
    <section id="features" className="mt-20 scroll-mt-24">
      <h2 className="text-2xl font-bold text-[#09090B] dark:text-white">
        What do you want to grow?
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
        {PLATFORMS.map((platform) => (
          <Link
            key={platform.id}
            to="/register"
            className="h-[90px] px-5 rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] shadow-sm dark:shadow-none flex items-center gap-4 transition-all duration-300"
          >
            <div
              className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${platform.tileClass}`}
            >
              {renderPlatformIcon(platform.id)}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-base text-[#09090B] dark:text-white">
                {platform.name}
              </div>
              <div className="text-sm text-[#52525B] dark:text-[#A1A1AA] truncate">
                {platform.subtitle}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default PlatformGrid;
