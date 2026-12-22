import React, { useEffect, useState } from 'react';
import { Copy, Check, RefreshCw, Landmark, Coins, AlertCircle, ArrowRight } from 'lucide-react';
import { dsociopayService, type DsocioAccount, type DsocioWallet } from '../../services/api';

/* Add Funds → DsocioPay: the user's own bank account number, or their USDT (TRC20) address.
   Made once on request, then shown every time. Deposits are credited by DsocioPay's webhook. */

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;

const CopyRow: React.FC<{ label: string; value: string; mono?: boolean; big?: boolean }> = ({ label, value, mono, big }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className={`min-w-0 break-all text-right font-semibold text-zinc-900 dark:text-white ${mono ? 'font-mono' : ''} ${big ? 'text-lg font-extrabold tracking-wider' : 'text-sm'}`}>{value}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          aria-label={`Copy ${label.toLowerCase()}`}
          className="shrink-0 rounded-lg p-1.5 text-zinc-500 active:scale-90"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
      </span>
    </div>
  );
};

export const DsocioReceivePanel: React.FC<{ kind: 'account' | 'wallet'; usdtRate: number }> = ({ kind, usdtRate }) => {
  const [account, setAccount] = useState<DsocioAccount | null>(null);
  const [wallet, setWallet] = useState<DsocioWallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dsociopayService
      .get()
      .then((res) => {
        setAccount(res.data?.account || null);
        setWallet(res.data?.wallet || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const create = async () => {
    setCreating(true);
    setError('');
    try {
      const res = await dsociopayService.create(kind);
      if (kind === 'account') setAccount(res.data?.account || null);
      else setWallet(res.data?.wallet || null);
    } catch (e: any) {
      setError(e?.message || 'Could not create it right now. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-zinc-500">
        <RefreshCw className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  const has = kind === 'account' ? account : wallet;
  const box = 'rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.03]';

  return (
    <div className="space-y-4">
      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      {!has ? (
        <div className={`${box} text-center`}>
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white">
            {kind === 'account' ? <Landmark className="h-5 w-5" /> : <Coins className="h-5 w-5" />}
          </div>
          <p className="text-sm font-bold text-zinc-900 dark:text-white">{kind === 'account' ? 'Get your own account number' : 'Get your USDT deposit address'}</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
            {kind === 'account'
              ? 'A bank account number just for you. Transfer any amount to it, any time, and your wallet is credited automatically.'
              : `A USDT address on the TRON (TRC20) network, just for you. Every USDT you send is added to your wallet at ${naira(usdtRate)} per USDT.`}
          </p>
          <button
            type="button"
            onClick={create}
            disabled={creating}
            className="mx-auto mt-4 flex items-center justify-center gap-2 rounded-xl dx-accent px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {creating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {creating ? 'Creating…' : kind === 'account' ? 'Get Account Number' : 'Get USDT Address'}
          </button>
        </div>
      ) : kind === 'account' && account ? (
        <div className={box}>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Transfer to this account</p>
          <div className="space-y-2.5 text-sm">
            {account.bankName && <CopyRow label="Bank" value={account.bankName} />}
            {account.accountName && <CopyRow label="Account name" value={account.accountName} />}
            <CopyRow label="Account number" value={account.accountNumber} mono big />
          </div>
          <p className="mt-3 border-t border-zinc-200 pt-3 text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-300">
            Send any amount from any Nigerian bank app. Your wallet is credited automatically once the transfer arrives, usually within a few minutes. This account number is yours to keep.
          </p>
        </div>
      ) : wallet ? (
        <div className={box}>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Send USDT to this address</p>
          <div className="space-y-2.5 text-sm">
            <CopyRow label="Coin" value={wallet.currency || 'USDT'} />
            <CopyRow label="Network" value={wallet.network || 'TRON (TRC20)'} />
            <CopyRow label="Address" value={wallet.address} mono />
          </div>
          <div className="mt-3 space-y-1.5 border-t border-zinc-200 pt-3 text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-300">
            <p>
              Rate: <b>1 USDT = {naira(usdtRate)}</b>. Your wallet is credited in naira once the deposit is confirmed.
            </p>
            <p className="font-semibold text-amber-700 dark:text-amber-300">
              Send only USDT on the TRON (TRC20) network. Other coins or networks will be lost. The first deposit has a one-time network fee of 1 USDT + 2 TRX, taken from that deposit.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default DsocioReceivePanel;
