import React from 'react';
import { SiTiktok } from 'react-icons/si';

export const OrderCard: React.FC = () => {
  return (
    <div className="relative w-full max-w-[540px]">
      <div className="relative -rotate-1 lg:-rotate-2 rounded-3xl border border-black/10 dark:border-white/15 bg-[#F4F4F5] dark:bg-[#141417] p-7 sm:p-8 shadow-2xl dark:shadow-[0_24px_60px_-15px_rgba(212,212,216,0.12)] transition-colors duration-300">
        {/* EXAMPLE badge */}
        <span className="absolute -top-3.5 left-6 uppercase tracking-widest text-xs font-semibold border border-black/10 dark:border-white/15 bg-white dark:bg-[#09090B] text-[#52525B] dark:text-[#D4D4D8] px-3 py-1 rounded-lg transition-colors duration-300">
          EXAMPLE
        </span>

        {/* Row 1: Platform & Status */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-black border border-white/10 flex items-center justify-center shrink-0">
              <SiTiktok className="h-5 w-5 text-white" />
            </div>
            <div className="text-sm sm:text-base">
              <span className="font-bold text-[#09090B] dark:text-white">TikTok</span>
              <span className="text-[#52525B] dark:text-[#A1A1AA]"> &middot; Likes</span>
            </div>
          </div>

          <span className="rounded-full px-3 py-1 text-xs font-semibold bg-black/5 dark:bg-white/10 text-[#09090B] dark:text-[#E4E4E7] border border-black/10 dark:border-white/10">
            Delivering...
          </span>
        </div>

        {/* Row 2: Account */}
        <div className="mt-4 flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-[#27272A] via-[#A1A1AA] to-white shrink-0 border border-black/10 dark:border-white/20" />
          <span className="font-semibold text-sm sm:text-base text-[#09090B] dark:text-white">
            @your_account
          </span>
        </div>

        {/* Row 3: Count */}
        <div className="mt-4 flex items-baseline gap-2.5">
          <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-[#09090B] dark:text-white">
            2,334
          </span>
          <span className="text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]">
            likes
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div className="h-full w-3/4 rounded-full bg-[#09090B] dark:bg-gradient-to-r dark:from-[#A1A1AA] dark:to-white shadow-[0_0_12px_rgba(255,255,255,0.35)]" />
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
