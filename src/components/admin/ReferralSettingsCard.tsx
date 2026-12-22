import React, { useEffect, useState } from 'react';
import { Users, Save, Loader2, CheckCircle2, AlertCircle, Percent } from 'lucide-react';
import { adminReferralService } from '../../services/api';

/* Admin → Settings → Referral commission (% of each completed order a friend places) */

const naira = (v: number) => `₦${v.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ReferralSettingsCard: React.FC = () => {
  const [rate, setRate] = useState('');
  const [saved, setSaved] = useState<number | null>(null);
  const [max, setMax] = useState(50);
  const [stats, setStats] = useState<{ paid: number; earners: number; referred: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    adminReferralService
      .get()
      .then((res) => {
        setRate(String(res.data?.rate ?? 1));
        setSaved(Number(res.data?.rate ?? 1));
        setMax(Number(res.data?.max ?? 50));
        setStats(res.data?.stats || null);
      })
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load referral settings.' }));
  }, []);

  const n = Number(rate);
  const valid = rate.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= max;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await adminReferralService.save(n);
      setSaved(Number(res.data?.rate));
      setRate(String(res.data?.rate));
      setStats(res.data?.stats || stats);
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <Users className="h-4 w-4" />
        </div>
        <h5 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Referral Commission</h5>
      </div>
      <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">
        When someone signs up with a user’s link or code and places orders, that user earns this % of the order value. It’s paid to their wallet when the order
        completes, based on what was actually paid (refunds excluded). Set 0 to turn commissions off.
      </p>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-end">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Commission</span>
          <span className="relative block">
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={max}
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-3 pl-4 pr-10 text-lg font-extrabold tabular-nums text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand"
            />
            <Percent className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          </span>
        </label>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {valid ? (
            <>
              Example: a friend’s {naira(10000)} order earns <b className="text-zinc-900 dark:text-white">{naira((10000 * n) / 100)}</b>.
            </>
          ) : (
            `Enter a number from 0 to ${max}.`
          )}
          {saved !== null && <span className="block">Current: {saved}%</span>}
        </p>
      </div>

      {stats && (
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            ['Referred users', stats.referred.toLocaleString()],
            ['Users earning', stats.earners.toLocaleString()],
            ['Paid out', naira(stats.paid)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-zinc-50 p-3 dark:bg-white/[0.03]">
              <p className="truncate text-base font-extrabold tabular-nums text-zinc-900 dark:text-white">{v}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{k}</p>
            </div>
          ))}
        </div>
      )}

      {msg && (
        <p
          className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={!valid || busy || n === saved}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40 dark:bg-brand dark:text-white"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Commission
      </button>
    </form>
  );
};

export default ReferralSettingsCard;
