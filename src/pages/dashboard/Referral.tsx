import React, { useCallback, useEffect, useState } from 'react';
import { useSiteName } from '../../components/brand/BrandLogo';
import { Users, Copy, Check, Share2, Link2, UserPlus, BadgeCheck, ShoppingCart, AlertCircle, Gift, Wallet } from 'lucide-react';
import { userReferralService } from '../../services/api';
import { PageHeader, cardCls, formatNaira } from '../../components/dashboard/ServiceKit';

/* Referral: share your invite link and see who joined with it */

interface Person {
  name: string;
  username: string;
  joinedAt: string;
  verified: boolean;
  active: boolean;
  earned: number;
}
interface Data {
  code: string | null;
  total: number;
  verified: number;
  active: number;
  rate: number;
  earned: number;
  paidOrders: number;
  people: Person[];
}

const when = (iso: string) => new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

export const Referral: React.FC = () => {
  const site = useSiteName();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const res = await userReferralService.get();
      setData(res.data?.referrals);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not load your referrals.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const link = data?.code ? `${window.location.origin}/register?ref=${data.code}` : '';

  const copy = (what: 'link' | 'code', text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied((c) => (c === what ? null : c)), 1500);
  };

  const share = async () => {
    if (!link) return;
    const text = `Join me on ${site} — boost your socials, buy accounts and get verification numbers.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: site, text, url: link });
        return;
      } catch {
        /* cancelled → fall back to copy */
      }
    }
    copy('link', link);
  };

  const stats = [
    { label: 'Total earned', value: data ? formatNaira(data.earned) : undefined, icon: Wallet },
    { label: 'Invited', value: data?.total.toLocaleString(), icon: UserPlus },
    { label: 'Verified', value: data?.verified.toLocaleString(), icon: BadgeCheck },
    { label: 'Ordered', value: data?.active.toLocaleString(), icon: ShoppingCart },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Users} title="Referral" subtitle="Invite friends with your personal link." onRefresh={load} />

      {err && (
        <p className="flex items-center gap-2 rounded-2xl border border-rose-200 p-4 text-sm text-rose-600 dark:border-rose-500/30 dark:text-rose-400">
          <AlertCircle className="h-4 w-4" /> {err}
        </p>
      )}

      {/* invite card */}
      <section className="dx-silver dx-glow-border dx-reveal relative overflow-hidden rounded-3xl p-5 sm:p-8" style={{ ['--d' as any]: '60ms' }}>
        <div className="dx-dots absolute inset-0 text-zinc-900/10 dark:text-white/10" />
        <div className="relative">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] dark:bg-black/30">
            <Gift className="h-3.5 w-3.5" /> Invite friends
          </p>
          <h2 className="mt-3 text-[clamp(1.3rem,4vw,2rem)] font-extrabold leading-tight tracking-tight">
            Earn {data ? `${data.rate}%` : '…'} on every order your friends place.
          </h2>
          <p className="mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-300">
            When someone signs up using your link{data?.code ? ' or code' : ''} and places orders, you earn {data ? `${data.rate}%` : 'a %'} of their order value as
            commission — paid straight to your wallet when each order completes.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-white/80 px-4 py-3 dark:bg-black/30">
              <Link2 className="h-4 w-4 shrink-0 text-zinc-500" />
              {data ? (
                <span className="min-w-0 flex-1 truncate font-mono text-sm font-semibold">{link || 'No invite code yet'}</span>
              ) : (
                <span className="h-4 flex-1 animate-pulse rounded bg-zinc-200 dark:bg-white/10" />
              )}
              <button type="button" onClick={() => link && copy('link', link)} disabled={!link} aria-label="Copy link" className="shrink-0 rounded-lg p-1.5 active:scale-90 disabled:opacity-40">
                {copied === 'link' ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={share}
              disabled={!link}
              className="dx-btn-glow inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold active:scale-95 disabled:opacity-40 disabled:[animation:none]"
            >
              <Share2 className="h-4 w-4" /> Share link
            </button>
          </div>

          {data?.code && (
            <p className="mt-3 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
              Your code:
              <button type="button" onClick={() => copy('code', data.code!)} className="inline-flex items-center gap-1 rounded-lg bg-white/70 px-2 py-1 font-mono font-bold tracking-widest active:scale-95 dark:bg-black/30">
                {data.code} {copied === 'code' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              </button>
            </p>
          )}
        </div>
      </section>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`${cardCls} dx-reveal p-4 sm:p-5`} style={{ ['--d' as any]: `${120 + i * 50}ms` }}>
              <span className="dx-accent flex h-9 w-9 items-center justify-center rounded-xl">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">{s.label}</p>
              {s.value === undefined ? (
                <span className="mt-1 block h-7 w-12 animate-pulse rounded-lg bg-zinc-100 dark:bg-white/[0.05]" />
              ) : (
                <p className="truncate text-2xl font-extrabold tabular-nums text-zinc-900 dark:text-white">{s.value}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* people */}
      <section className={`${cardCls} dx-reveal overflow-hidden`} style={{ ['--d' as any]: '280ms' }}>
        <div className="flex items-center justify-between border-b border-zinc-100 p-4 dark:border-white/[0.06] sm:px-5">
          <h2 className="font-bold text-zinc-900 dark:text-white">People you invited</h2>
          {data && <span className="text-xs text-zinc-500">{data.total.toLocaleString()}</span>}
        </div>
        {!data ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <span key={i} className="block h-14 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
            ))}
          </div>
        ) : data.people.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-white/[0.06]">
              <Users className="h-5 w-5 text-zinc-500" />
            </span>
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">No one has joined with your link yet. Share it to get started.</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {data.people.map((p, i) => (
              <li key={i} className="flex items-center gap-3 p-4 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold uppercase text-white dark:bg-brand dark:text-white">
                  {p.name.charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold capitalize text-zinc-900 dark:text-white">{p.name}</span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    @{p.username} · joined {when(p.joinedAt)}
                  </span>
                </span>
                {p.earned > 0 && <span className="shrink-0 text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">+{formatNaira(p.earned)}</span>}
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    p.active
                      ? 'bg-brand text-white dark:bg-brand dark:text-white'
                      : p.verified
                      ? 'bg-zinc-100 text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200'
                      : 'border border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400'
                  }`}
                >
                  {p.active ? 'Ordered' : p.verified ? 'Verified' : 'Pending'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Referral;
