import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Loader2, CheckCircle2, AlertCircle, ArrowRight, ArrowDownToLine } from 'lucide-react';
import { adminPaymentGatewayService, type AdminVirtualAccount } from '../../services/api';

/* Admin → Settings → Payment Gateway: personal Bachs account numbers for users.
   Each user becomes a Bachs connected account (verified with their BVN) and gets their own number. */

const naira = (n: number) => `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const VirtualAccountCard: React.FC = () => {
  const [va, setVa] = useState<AdminVirtualAccount | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<'toggle' | 'sweep' | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const load = () =>
    adminPaymentGatewayService
      .get()
      .then((res) => {
        setVa(res.data?.virtualAccount || null);
        setReady(!!res.data?.gateway?.hasSecretKey && !!res.data?.gateway?.hasWebhookSecret);
      })
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load personal accounts.' }));
  useEffect(() => {
    load();
  }, []);

  const act = async (kind: 'toggle' | 'sweep', fn: () => Promise<any>) => {
    setBusy(kind);
    setMsg(null);
    try {
      const res = await fn();
      if (res.data?.virtualAccount) setVa(res.data.virtualAccount);
      setMsg({ tone: 'ok', text: res.data?.message || 'Done.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Something went wrong.' });
    } finally {
      setBusy(null);
    }
  };

  const c = va?.counts || {};
  const stats: { label: string; value: number }[] = [
    { label: 'Active', value: c.active || 0 },
    { label: 'Verifying', value: c.pending || 0 },
    { label: 'Needs fixing', value: (c.action_required || 0) + (c.restricted || 0) },
  ];

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <Landmark className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Personal Accounts · Bachs</h5>
        <button
          type="button"
          role="switch"
          aria-checked={!!va?.enabled}
          aria-label="Offer personal account numbers to users"
          disabled={!va || !!busy || (!ready && !va?.enabled)}
          onClick={() => va && act('toggle', () => adminPaymentGatewayService.vaEnable(!va.enabled))}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${va?.enabled ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
        >
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${va?.enabled ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>
      <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">
        {!va ? (
          'Loading…'
        ) : va.live ? (
          <>
            <b className="text-emerald-600 dark:text-emerald-400">ON</b> — users can get their own account number on the Deposit page.
          </>
        ) : va.enabled ? (
          'Switched on, but hidden until Bachs is fully set up (secret key + webhook secret).'
        ) : !ready ? (
          'Save the Bachs secret key and webhook secret above first.'
        ) : (
          <>
            <b>OFF</b> — flip the switch to let users get their own account number.
          </>
        )}
      </p>

      {va && (
        <div className="grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 text-center dark:border-white/10 dark:bg-white/[0.03]">
              <p className="text-lg font-extrabold text-zinc-900 dark:text-white">{s.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {va && (
        <div className="mt-3 rounded-2xl border border-zinc-200 p-4 text-xs dark:border-white/10">
          <div className="flex items-center justify-between gap-3">
            <span className="text-zinc-500 dark:text-zinc-400">Moved to your Bachs balance</span>
            <span className="font-bold text-zinc-900 dark:text-white">{naira(va.sweptTotal)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-zinc-500 dark:text-zinc-400">Accounts still holding money</span>
            <span className={`font-bold ${va.unswept ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-900 dark:text-white'}`}>{va.unswept}</span>
          </div>
          {va.sweepError && va.unswept > 0 && <p className="mt-2 text-[11px] font-semibold text-rose-500">Last error: {va.sweepError}</p>}
        </div>
      )}

      {va?.sandbox && (
        <p className="mt-3 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          Sandbox mode — sandbox numbers can never receive real money. Switch to Live before real users sign up.
        </p>
      )}

      {msg && (
        <p
          className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!!busy || !ready}
          onClick={() => act('sweep', () => adminPaymentGatewayService.vaSweep())}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
        >
          {busy === 'sweep' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDownToLine className="h-4 w-4" />} Move money now
        </button>
        <Link
          to="/admin/bank-transfers"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-800 active:scale-[0.98] dark:border-white/10 dark:text-zinc-200"
        >
          Transfers
          {!!va?.toReview && <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{va.toReview}</span>}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        Each user gets their own number in their own name after Bachs checks their BVN. Money sent to it lands in that user's Bachs balance; the wallet is
        credited at once and the money is moved to your Bachs balance automatically. Needs Bachs <b>Connect</b> turned on, a webhook with event source{' '}
        <b>all</b> (or connect), and an API key with the <b>connected_accounts</b>, <b>virtual_accounts</b>, <b>transfers:write</b> and <b>balance:read</b>{' '}
        scopes. Bachs charges 1% (max ₦300) per deposit; users are credited the full amount sent.
      </p>
    </div>
  );
};

export default VirtualAccountCard;
