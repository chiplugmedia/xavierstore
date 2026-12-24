import React, { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Clock3, Gift, ImageOff, RefreshCw, Truck } from 'lucide-react';
import { ServiceLink } from '../../components/common/ServiceLink';
import { guestService, photoUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const naira = (v: number) => `₦${Number(v || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;

/** Sending one needs an account: signed-in users go straight to the dashboard, others are asked to log in first */
const useCtaNote = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? null : 'You’ll be asked to log in or create a free account to order.';
};

const Skeleton: React.FC<{ tall?: boolean }> = ({ tall }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: 6 }).map((_, i) => (
      <span key={i} className={`${tall ? 'h-80' : 'h-56'} animate-pulse rounded-3xl bg-black/5 dark:bg-white/10`} />
    ))}
  </div>
);

const Failed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div className="flex flex-col items-center rounded-3xl border border-dashed border-black/15 px-6 py-14 text-center dark:border-white/15">
    <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">We couldn’t load this right now.</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex items-center gap-2 rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold active:scale-95 dark:border-white/20"
    >
      <RefreshCw className="h-4 w-4" /> Try again
    </button>
  </div>
);

/* ------------------------------ Sending of Gifts ------------------------------ */

interface GiftItem {
  id: number;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  price: number;
  subtitle: string;
  delivery: string;
}

export const GiftsShowcase: React.FC<{ fallback: React.ReactNode }> = ({ fallback }) => {
  const [items, setItems] = useState<GiftItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState('all');
  const note = useCtaNote();

  const load = () => {
    setItems(null);
    setFailed(false);
    guestService
      .catalog('gift')
      .then((r) => setItems(r.data?.items || []))
      .catch(() => {
        setFailed(true);
        setItems([]);
      });
  };
  useEffect(load, []);

  if (failed) return <Failed onRetry={load} />;
  if (items === null) return <Skeleton tall />;
  if (!items.length) return <>{fallback}</>;

  const cats = [...new Set(items.map((i) => i.category).filter(Boolean))];
  const shown = cat === 'all' ? items : items.filter((i) => i.category === cat);

  return (
    <div>
      {cats.length > 1 && (
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {['all', ...cats].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                cat === c
                  ? 'border-brand bg-brand text-white'
                  : 'border-black/10 bg-white/70 text-[#52525B] backdrop-blur dark:border-white/15 dark:bg-white/[0.04] dark:text-[#A1A1AA]'
              }`}
            >
              {c === 'all' ? 'All gifts' : c}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((g) => (
          <article
            key={g.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10 dark:border-white/10 dark:bg-[#111113]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-brand-50 dark:bg-brand/10">
              {g.imageUrl ? (
                <img
                  src={photoUrl(g.imageUrl)}
                  alt={g.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-brand/50">
                  <ImageOff className="h-10 w-10" />
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
              <span className="absolute bottom-3 left-3 rounded-full border border-white/40 bg-white/25 px-3 py-1 text-sm font-extrabold text-white backdrop-blur-md">
                {naira(g.price)}
              </span>
              {g.category && (
                <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700 backdrop-blur">
                  {g.category}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-base font-extrabold leading-snug">{g.name}</h3>
              {(g.subtitle || g.description) && (
                <p className="mt-1 line-clamp-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">{g.subtitle || g.description}</p>
              )}
              {g.delivery && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#71717A]">
                  <Truck className="h-3.5 w-3.5 text-brand" /> {g.delivery}
                </p>
              )}
              <div className="mt-auto pt-4">
                <ServiceLink
                  to="/dashboard/gifts"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
                >
                  <Gift className="h-4 w-4" /> Send this gift
                </ServiceLink>
              </div>
            </div>
          </article>
        ))}
      </div>
      {note && <p className="mt-5 text-center text-xs text-[#71717A]">{note}</p>}
    </div>
  );
};

/* ------------------------------ Account Verification ------------------------------ */

interface Pkg {
  id: string;
  name: string;
  durations: { id: string; label: string; days: number; price: number }[];
}

export const VerificationShowcase: React.FC<{ fallback: React.ReactNode }> = ({ fallback }) => {
  const [pkgs, setPkgs] = useState<Pkg[] | null>(null);
  const [failed, setFailed] = useState(false);
  const note = useCtaNote();

  const load = () => {
    setPkgs(null);
    setFailed(false);
    guestService
      .verificationPackages()
      .then((r) => setPkgs(r.data?.enabled ? r.data?.packages || [] : []))
      .catch(() => {
        setFailed(true);
        setPkgs([]);
      });
  };
  useEffect(load, []);

  if (failed) return <Failed onRetry={load} />;
  if (pkgs === null) return <Skeleton />;
  if (!pkgs.length) return <>{fallback}</>;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pkgs.map((p, i) => {
          const from = Math.min(...p.durations.map((d) => d.price));
          return (
            <article
              key={p.id}
              className="relative flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10 dark:border-white/10 dark:bg-[#111113]"
            >
              <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg shadow-brand/25">
                  <BadgeCheck className="h-6 w-6" />
                </span>
                <span className="font-mono text-[11px] font-bold text-[#A1A1AA]">#{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="relative mt-4 text-base font-extrabold leading-snug">{p.name}</h3>
              <p className="relative mt-0.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                From <span className="font-extrabold text-brand">{naira(from)}</span>
              </p>

              <ul className="relative mt-4 space-y-1.5">
                {p.durations.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-black/[0.03] px-3 py-2 text-sm dark:bg-white/[0.04]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock3 className="h-3.5 w-3.5 text-brand" /> {d.label}
                    </span>
                    <span className="font-extrabold tabular-nums">{naira(d.price)}</span>
                  </li>
                ))}
              </ul>

              <ServiceLink
                to="/dashboard/verification"
                className="relative mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
              >
                Get verified <ArrowRight className="h-4 w-4" />
              </ServiceLink>
            </article>
          );
        })}
      </div>
      {note && <p className="mt-5 text-center text-xs text-[#71717A]">{note}</p>}
    </div>
  );
};
