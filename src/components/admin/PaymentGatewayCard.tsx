import React, { useEffect, useState } from 'react';
import { CreditCard, Save, Loader2, CheckCircle2, AlertCircle, KeyRound, Webhook, Copy, Check, PlugZap, Trash2 } from 'lucide-react';
import { adminPaymentGatewayService, type PaymentGatewaySettings } from '../../services/api';

/* Admin → Settings → Payment Gateway (Bachs): keys, mode, methods, on/off.
   Secrets are write-only: the page only ever sees a hint like "sk_live_…a1b2". */

const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';

export const PaymentGatewayCard: React.FC = () => {
  const [s, setS] = useState<PaymentGatewaySettings | null>(null);
  const [mode, setMode] = useState<'sandbox' | 'live'>('sandbox');
  const [methods, setMethods] = useState<('card' | 'bank_transfer')[]>(['card', 'bank_transfer']);
  const [secretKey, setSecretKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | 'toggle' | null>(null);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const apply = (g: PaymentGatewaySettings) => {
    setS(g);
    setMode(g.mode);
    setMethods(g.methods);
    setSecretKey('');
    setWebhookSecret('');
  };

  useEffect(() => {
    adminPaymentGatewayService
      .get()
      .then((res) => apply(res.data?.gateway))
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load payment settings.' }));
  }, []);

  const run = async (kind: 'save' | 'toggle', data: Parameters<typeof adminPaymentGatewayService.save>[0]) => {
    setBusy(kind);
    setMsg(null);
    try {
      const res = await adminPaymentGatewayService.save(data);
      apply(res.data?.gateway);
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    setBusy('test');
    setMsg(null);
    try {
      const res = await adminPaymentGatewayService.test();
      setMsg({ tone: 'ok', text: res.data?.message || 'Connected.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Connection failed.' });
    } finally {
      setBusy(null);
    }
  };

  const toggleMethod = (m: 'card' | 'bank_transfer') => setMethods((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  const dirty = !!s && (mode !== s.mode || methods.slice().sort().join() !== s.methods.slice().sort().join() || !!secretKey.trim() || !!webhookSecret.trim());
  const keyLooksWrongMode = secretKey.trim() && !secretKey.trim().startsWith(mode === 'live' ? 'sk_live_' : 'sk_sandbox_');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run('save', { mode, methods, ...(secretKey.trim() ? { secretKey: secretKey.trim() } : {}), ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}) });
      }}
      className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113] xl:col-span-2"
      autoComplete="off"
    >
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <CreditCard className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Payment Gateway · Bachs</h5>
        <button
          type="button"
          role="switch"
          aria-checked={!!s?.enabled}
          aria-label="Online payments on or off"
          disabled={!s || !!busy || (!s.enabled && !(s.hasSecretKey && s.hasWebhookSecret))}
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
            <b className="text-emerald-600 dark:text-emerald-400">ON</b> — users can top up their wallet by {s.methods.map((m) => (m === 'card' ? 'card' : 'bank transfer')).join(' and ')} ({s.mode === 'live' ? 'LIVE — real money' : 'SANDBOX — test money only'}).
          </>
        ) : (
          <>
            <b>OFF</b> — online deposits are hidden. {s.hasSecretKey && s.hasWebhookSecret ? 'Flip the switch to turn them on.' : 'Add the secret key and webhook signing secret, save, then turn it on.'}
          </>
        )}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* mode */}
        <div>
          <span className={label}>Mode</span>
          <div className="grid grid-cols-2 gap-2">
            {(['sandbox', 'live'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={`rounded-xl border py-2.5 text-sm font-bold capitalize ${
                  mode === m ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                }`}
              >
                {m === 'sandbox' ? 'Sandbox (test)' : 'Live'}
              </button>
            ))}
          </div>
        </div>

        {/* methods */}
        <div>
          <span className={label}>Payment methods</span>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['card', 'Card'],
              ['bank_transfer', 'Bank transfer'],
            ] as const).map(([m, t]) => (
              <button
                key={m}
                type="button"
                onClick={() => toggleMethod(m)}
                aria-pressed={methods.includes(m)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold ${
                  methods.includes(m) ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                }`}
              >
                {methods.includes(m) && <Check className="h-3.5 w-3.5" />} {t}
              </button>
            ))}
          </div>
        </div>

        {/* secret key */}
        <label className="block">
          <span className={label}>
            <KeyRound className="mr-1 inline h-3.5 w-3.5" /> Secret API key
          </span>
          <input
            type="password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder={s?.hasSecretKey ? `Saved: ${s.secretKeyHint} — type to replace` : mode === 'live' ? 'sk_live_…' : 'sk_sandbox_…'}
            className={`${input} font-mono`}
            autoComplete="new-password"
            spellCheck={false}
          />
          {keyLooksWrongMode && <span className="mt-1 block text-[11px] font-semibold text-rose-500">This key does not match {mode} mode.</span>}
        </label>

        {/* webhook secret */}
        <label className="block">
          <span className={label}>
            <Webhook className="mr-1 inline h-3.5 w-3.5" /> Webhook signing secret
          </span>
          <input
            type="password"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            placeholder={s?.hasWebhookSecret ? `Saved: ${s.webhookSecretHint} — type to replace` : 'From Bachs → Developer Portal → Webhooks'}
            className={`${input} font-mono`}
            autoComplete="new-password"
            spellCheck={false}
          />
        </label>

        {/* webhook URL */}
        <div className="sm:col-span-2">
          <span className={label}>Webhook URL — add this in Bachs (events: collection.succeeded, checkout.completed)</span>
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
        </div>
      </div>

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
          disabled={!!busy || !dirty || !methods.length}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40 dark:bg-brand dark:text-white"
        >
          {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
        <button
          type="button"
          onClick={test}
          disabled={!!busy || !s?.hasSecretKey || dirty}
          title={dirty ? 'Save first' : undefined}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
        >
          {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />} Test connection
        </button>
        {s?.hasSecretKey && !s.enabled && (
          <button
            type="button"
            onClick={() => run('save', { clearSecretKey: true, clearWebhookSecret: true })}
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

export default PaymentGatewayCard;
