import React, { useEffect, useState } from 'react';
import { Wallet, Save, Loader2, CheckCircle2, AlertCircle, KeyRound, Webhook, Copy, Check, Trash2, Clock, Link2, Landmark, Coins } from 'lucide-react';
import { adminPaymentGatewayService, type DsocioMethod, type DsocioPaySettings } from '../../services/api';

/* Admin → Settings → Payment: DsocioPay, a second online gateway next to Bachs.
   Secrets are write-only: the page only ever sees a hint like "…a1b2". */

const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const OPTIONS: { id: DsocioMethod; icon: React.ElementType; title: string; desc: string }[] = [
  { id: 'link', icon: Link2, title: 'Payment page', desc: 'User enters an amount and pays on DsocioPay’s page (card, transfer, USSD).' },
  { id: 'account', icon: Landmark, title: 'Account number', desc: 'Each user gets their own bank account number to transfer to any time.' },
  { id: 'wallet', icon: Coins, title: 'USDT (TRC20)', desc: 'Each user gets their own USDT address. Credited in naira at your rate.' },
];
const WHY: Record<string, string> = {
  unmatched: 'No matching deposit',
  ambiguous: 'More than one possible deposit',
  mismatch: 'Paid less than the deposit',
};

export const DsocioPayCard: React.FC = () => {
  const [s, setS] = useState<DsocioPaySettings | null>(null);
  const [methods, setMethods] = useState<DsocioMethod[]>(['link']);
  const [usdtRate, setUsdtRate] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [busy, setBusy] = useState<'save' | 'toggle' | null>(null);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const apply = (d: DsocioPaySettings) => {
    setS(d);
    setMethods(d.methods || []);
    setUsdtRate(d.usdtRate ? String(d.usdtRate) : '');
    setPrivateKey('');
    setWebhookSecret('');
  };

  useEffect(() => {
    adminPaymentGatewayService
      .get()
      .then((res) => res.data?.dsociopay && apply(res.data.dsociopay))
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load DsocioPay settings.' }));
  }, []);

  const run = async (kind: 'save' | 'toggle', data: Parameters<typeof adminPaymentGatewayService.saveDsocioPay>[0]) => {
    setBusy(kind);
    setMsg(null);
    try {
      const res = await adminPaymentGatewayService.saveDsocioPay(data);
      apply(res.data?.dsociopay);
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setBusy(null);
    }
  };

  const rateNum = Number(usdtRate || 0);
  const methodsChanged = !!s && methods.slice().sort().join() !== (s.methods || []).slice().sort().join();
  const rateChanged = !!s && rateNum !== (s.usdtRate || 0);
  const dirty = !!privateKey.trim() || !!webhookSecret.trim() || methodsChanged || rateChanged;
  const needRate = methods.includes('wallet') && !(rateNum > 0);
  const toggle = (m: DsocioMethod) => setMethods((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run('save', {
          methods,
          ...(usdtRate.trim() !== '' ? { usdtRate: rateNum } : {}),
          ...(privateKey.trim() ? { privateKey: privateKey.trim() } : {}),
          ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}),
        });
      }}
      className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]"
      autoComplete="off"
    >
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
          <Wallet className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Payment Gateway · DsocioPay</h5>
        <button
          type="button"
          role="switch"
          aria-checked={!!s?.enabled}
          aria-label="DsocioPay on or off"
          disabled={!s || !!busy || (!s.enabled && !s.hasPrivateKey)}
          onClick={() => s && run('toggle', { enabled: !s.enabled })}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${s?.enabled ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
        >
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${s?.enabled ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>
      <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">
        {!s ? (
          'Loading…'
        ) : s.enabled ? (
          <>
            <b className="text-emerald-600 dark:text-emerald-400">ON</b>: users see a “DsocioPay” tab on Add Funds with the options switched on below. Deposits are credited when DsocioPay sends its signed webhook.
          </>
        ) : (
          <>
            <b>OFF</b>: hidden from users. {s.hasPrivateKey ? 'Flip the switch to turn it on.' : 'Add the private key, save, then turn it on.'}
          </>
        )}
      </p>

      <span className={label}>Options for users</span>
      <div className="mb-5 grid gap-2 sm:grid-cols-3">
        {OPTIONS.map(({ id, icon: Icon, title, desc }) => {
          const on = methods.includes(id);
          return (
            <button
              key={id}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => toggle(id)}
              className={`rounded-2xl border p-3 text-left transition-colors ${on ? 'border-brand bg-brand/5 dark:bg-brand/10' : 'border-zinc-200 dark:border-white/10'}`}
            >
              <span className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${on ? 'text-brand' : 'text-zinc-400'}`} />
                <span className="flex-1 text-sm font-bold text-zinc-900 dark:text-white">{title}</span>
                <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
                </span>
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">{desc}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {methods.includes('wallet') && (
          <label className="block sm:col-span-2">
            <span className={label}>
              <Coins className="mr-1 inline h-3.5 w-3.5" /> USDT rate: naira credited per 1 USDT
            </span>
            <input
              type="number"
              min={1}
              step="0.01"
              value={usdtRate}
              onChange={(e) => setUsdtRate(e.target.value)}
              placeholder="e.g. 1500"
              className={input}
            />
            {needRate && <span className="mt-1 block text-[11px] font-semibold text-rose-500">Set a rate to offer USDT deposits.</span>}
          </label>
        )}
        <label className="block">
          <span className={label}>
            <KeyRound className="mr-1 inline h-3.5 w-3.5" /> Private key
          </span>
          <input
            type="password"
            value={privateKey}
            onChange={(e) => setPrivateKey(e.target.value)}
            placeholder={s?.hasPrivateKey ? `Saved: ${s.privateKeyHint}. Type to replace` : 'From your DsocioPay dashboard'}
            className={`${input} font-mono`}
            autoComplete="new-password"
            spellCheck={false}
          />
        </label>

        <label className="block">
          <span className={label}>
            <Webhook className="mr-1 inline h-3.5 w-3.5" /> Webhook security key (optional)
          </span>
          <input
            type="password"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            placeholder={s?.hasWebhookSecret ? `Saved: ${s.webhookSecretHint}. Type to replace` : 'Leave blank if it is the same as the private key'}
            className={`${input} font-mono`}
            autoComplete="new-password"
            spellCheck={false}
          />
        </label>

        <div className="sm:col-span-2">
          <span className={label}>Webhook URL: add this in your DsocioPay dashboard</span>
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3.5 py-2.5 dark:border-white/15">
            <code className="min-w-0 flex-1 truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">{s?.webhookUrl || '…'}</code>
            <button
              type="button"
              disabled={!s}
              onClick={() => {
                if (!s) return;
                navigator.clipboard?.writeText(s.webhookUrl).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              aria-label="Copy webhook URL"
              className="shrink-0 rounded-lg p-1.5 active:scale-90"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <Clock className="h-3.5 w-3.5" />
            {s?.lastWebhookAt ? `Last webhook received ${when(s.lastWebhookAt)}` : 'No webhook received yet. Make one small test payment to check the setup.'}
          </p>
        </div>
      </div>

      {!!s?.unmatched.length && (
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Payments to check by hand</p>
          <ul className="divide-y divide-zinc-100 rounded-2xl border border-amber-300/60 dark:divide-white/[0.06] dark:border-amber-400/20">
            {s.unmatched.map((u) => (
              <li key={u.transactionId} className="flex items-center gap-3 p-3 text-xs">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold tabular-nums text-zinc-900 dark:text-white">
                    {u.currency === 'NGN' ? naira(u.amount) : `${u.amount} ${u.currency}`} · {u.email || 'no email'}
                  </span>
                  <span className="block truncate text-zinc-500 dark:text-zinc-400">
                    {u.transactionId} · {when(u.at)}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 font-bold text-amber-700 dark:text-amber-300">{WHY[u.result] || u.result}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">These were paid but not credited automatically. Find the user and credit them from Users if the payment is theirs.</p>
        </div>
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
          type="submit"
          disabled={!!busy || !dirty || needRate || (!!s?.enabled && !methods.length)}
          title={s?.enabled && !methods.length ? 'Keep at least one option on, or turn DsocioPay off' : undefined}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40"
        >
          {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
        {s?.hasPrivateKey && !s.enabled && (
          <button
            type="button"
            onClick={() => run('save', { clearPrivateKey: true, clearWebhookSecret: true })}
            disabled={!!busy}
            aria-label="Remove saved keys"
            className="flex items-center justify-center rounded-xl border border-zinc-200 px-3 text-zinc-600 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
};

export default DsocioPayCard;
