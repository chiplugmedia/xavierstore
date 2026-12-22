import React, { useEffect, useState } from 'react';
import { Receipt, Save, Loader2, CheckCircle2, AlertCircle, KeyRound, Mail, PlugZap, Trash2, Building2, Hash, PenLine, Webhook, Copy } from 'lucide-react';
import { adminVtuService } from '../../services/api';

/* Admin → Service Provider → Bill Payment (WhogoPay API v2).
   Credentials come from WhogoPay → Developers → API Credentials. Secrets are write-only:
   the page only ever sees a hint like "…a1b2". Prices are set per item in the price list. */

type Settings = {
  provider: string;
  enabled: boolean;
  ready: boolean;
  hasApiKey: boolean;
  apiKeyHint: string | null;
  appId: string;
  businessName: string;
  accountEmail: string;
  hasSigningSecret: boolean;
  signingSecretHint: string | null;
  hasWebhookKey: boolean;
  webhookKeyHint: string | null;
  webhookUrl: string;
};

const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';

export const VtuSettingsCard: React.FC = () => {
  const [s, setS] = useState<Settings | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [appId, setAppId] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [signingSecret, setSigningSecret] = useState('');
  const [webhookKey, setWebhookKey] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | 'toggle' | 'clear' | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const apply = (v: Settings) => {
    setS(v);
    setApiKey('');
    setSigningSecret('');
    setWebhookKey('');
    setAppId(v.appId || '');
    setBusinessName(v.businessName || '');
    setEmail(v.accountEmail || '');
  };

  useEffect(() => {
    adminVtuService
      .get({ page: 1 })
      .then((res) => apply(res.data?.settings))
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load bill settings.' }));
  }, []);

  const run = async (kind: 'save' | 'toggle' | 'clear', data: Parameters<typeof adminVtuService.save>[0]) => {
    setBusy(kind);
    setMsg(null);
    try {
      const res = await adminVtuService.save(data);
      apply(res.data?.settings);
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
      const res = await adminVtuService.test();
      setMsg({ tone: 'ok', text: res.data?.message || 'Connected.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Connection failed.' });
    } finally {
      setBusy(null);
    }
  };

  const copyWebhook = async () => {
    if (!s?.webhookUrl) return;
    try {
      await navigator.clipboard.writeText(s.webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const dirty =
    !!s &&
    (!!apiKey.trim() ||
      !!signingSecret.trim() ||
      !!webhookKey.trim() ||
      appId.trim() !== (s.appId || '') ||
      businessName.trim() !== (s.businessName || '') ||
      email.trim().toLowerCase() !== (s.accountEmail || ''));

  const typedKeyBad = !!apiKey.trim() && !/^fgk_/i.test(apiKey.trim());

  const secretField = (
    id: string,
    text: string,
    value: string,
    set: (v: string) => void,
    saved: boolean,
    savedHint: string | null,
    empty: string,
    Icon: React.ElementType
  ) => (
    <label className="block" htmlFor={id}>
      <span className={label}>
        <Icon className="mr-1 inline h-3.5 w-3.5" /> {text}
      </span>
      <input
        id={id}
        type="password"
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={saved ? `Saved: ${savedHint} — type to replace` : empty}
        className={`${input} font-mono`}
        autoComplete="new-password"
        spellCheck={false}
      />
    </label>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (typedKeyBad) return;
        run('save', {
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(signingSecret.trim() ? { signingSecret: signingSecret.trim() } : {}),
          ...(webhookKey.trim() ? { webhookKey: webhookKey.trim() } : {}),
          appId: appId.trim(),
          businessName: businessName.trim(),
          accountEmail: email.trim(),
        });
      }}
      className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]"
      autoComplete="off"
    >
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <Receipt className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Bills · WhogoPay API v2</h5>
        <button
          type="button"
          role="switch"
          aria-checked={!!s?.enabled}
          aria-label="Bill payments on or off"
          disabled={!s || !!busy || (!s.enabled && !s.ready)}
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
            <b className="text-emerald-600 dark:text-emerald-400">ON</b> — users can buy airtime, data, electricity, cable TV, exam PINs and betting top-ups from their wallet. Keep your WhogoPay NGN wallet funded.
          </>
        ) : (
          <>
            <b>OFF</b> — Pay Bills shows “coming soon”.{' '}
            {s.ready ? 'Flip the switch to turn it on.' : 'Copy your details from WhogoPay → Developers → API Credentials, save, test, then turn it on.'}
          </>
        )}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          {secretField('wgp-key', 'API secret key (fgk_…)', apiKey, setApiKey, !!s?.hasApiKey, s?.apiKeyHint || null, 'fgk_… from API Credentials', KeyRound)}
          {typedKeyBad && <p className="mt-1 text-xs font-semibold text-rose-500">The API secret key starts with “fgk_”.</p>}
        </div>
        <label className="block">
          <span className={label}>
            <Hash className="mr-1 inline h-3.5 w-3.5" /> App ID
          </span>
          <input value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="APP-XXXXXXXXXXXX" className={`${input} font-mono`} spellCheck={false} />
        </label>
        <label className="block">
          <span className={label}>
            <Mail className="mr-1 inline h-3.5 w-3.5" /> Registered email
          </span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Exactly as on WhogoPay" className={input} spellCheck={false} />
        </label>
        <label className="block sm:col-span-2">
          <span className={label}>
            <Building2 className="mr-1 inline h-3.5 w-3.5" /> Business name
          </span>
          <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Exactly as on WhogoPay (use their Copy button)" className={input} spellCheck={false} />
        </label>
        {secretField('wgp-sign', 'POST signing secret', signingSecret, setSigningSecret, !!s?.hasSigningSecret, s?.signingSecretHint || null, 'Signing secret from API Credentials', PenLine)}
        {secretField('wgp-hook', 'Webhook signing key', webhookKey, setWebhookKey, !!s?.hasWebhookKey, s?.webhookKeyHint || null, 'From Webhooks & Callbacks', Webhook)}
      </div>

      {s?.webhookUrl && (
        <div className="mt-4 rounded-2xl border border-dashed border-zinc-300 p-3 text-xs text-zinc-600 dark:border-white/15 dark:text-zinc-300">
          <p className="mb-1.5 font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Webhook URL</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-100 px-2.5 py-1.5 font-mono text-[11px] dark:bg-white/[0.05]">{s.webhookUrl}</code>
            <button type="button" onClick={copyWebhook} className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-bold dark:border-white/10">
              <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-1.5">
            On WhogoPay → Developers → Webhooks & Callbacks, add this URL with the label <b>BILL_PAYMENT_EVENT</b> and status ACTIVE. Payments that are
            still processing then finish (or refund) on their own.
          </p>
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
          disabled={!!busy || !dirty || typedKeyBad}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40 dark:bg-brand dark:text-white"
        >
          {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
        <button
          type="button"
          onClick={test}
          disabled={!!busy || !s?.ready || dirty}
          title={dirty ? 'Save first' : undefined}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200"
        >
          {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />} Test connection
        </button>
        {s?.hasApiKey && !s.enabled && (
          <button
            type="button"
            onClick={() => run('clear', { clearApiKey: true })}
            disabled={!!busy}
            aria-label="Remove saved secrets"
            title="Remove the saved secret key, signing secret and webhook key"
            className="flex items-center justify-center rounded-xl border border-zinc-200 px-3 text-zinc-600 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
};

export default VtuSettingsCard;
