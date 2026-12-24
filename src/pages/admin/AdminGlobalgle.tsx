import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AudioLines, BadgeCheck, CheckCircle2, Copy, KeyRound, Loader2, PlugZap, Save, Webhook } from 'lucide-react';
import { adminGlobalgleService } from '../../services/api';

/**
 * Admin → Service Provider → Globalgle API.
 * The shared connection used by Account Verification and Voice Notes: API key, webhook secret, ₦ per $1.
 * Each service keeps its own markup and on/off on its own page.
 */

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;

export const AdminGlobalgle: React.FC = () => {
  const [s, setS] = useState<any>(null);
  const [apiKey, setApiKey] = useState('');
  const [hook, setHook] = useState('');
  const [rate, setRate] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const apply = (v: any) => {
    setS(v);
    setApiKey('');
    setHook('');
    setRate(v?.usdRate ? String(v.usdRate) : '');
  };

  useEffect(() => {
    adminGlobalgleService
      .get()
      .then((r) => apply(r.data?.settings))
      .catch((e) => setMsg({ tone: 'err', text: errText(e, 'Could not load the Globalgle settings.') }));
  }, []);

  const act = async (key: string, fn: () => Promise<any>, after?: (r: any) => void) => {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setMsg({ tone: 'ok', text: r.data?.message || 'Done.' });
      after?.(r);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Something went wrong.') });
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    act(
      'save',
      () =>
        adminGlobalgleService.save({
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(hook.trim() ? { webhookSecret: hook.trim() } : {}),
          usdRate: rate,
        }),
      (r) => apply(r.data?.settings)
    );

  const services = [
    { to: '/admin/verification', name: 'Account Verification', icon: BadgeCheck, on: !!s?.enabled?.verification, markup: s?.markups?.verification },
    { to: '/admin/voice-notes', name: 'Voice Notes', icon: AudioLines, on: !!s?.enabled?.voice, markup: s?.markups?.voice },
  ];

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <ol className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <li>
            <Link to="/admin">Dashboard</Link>
          </li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li>Service Provider</li>
          <li className="text-zinc-400 dark:text-zinc-600">/</li>
          <li className="font-medium text-zinc-900 dark:text-white">Globalgle API</li>
        </ol>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <PlugZap className="h-6 w-6 text-brand" /> Globalgle API
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          The connection to tudowebs.com (Globalgle Developers) used by Account Verification and Voice Notes.
        </p>
      </div>

      {msg && (
        <p
          className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </p>
      )}

      <div className={card}>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Connection</h2>
        {!s && !msg ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={label}>
                  <KeyRound className="mr-1 inline h-3.5 w-3.5" /> API key
                </span>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={s?.hasApiKey ? `Saved: ${s.apiKeyHint}, type to replace` : 'gg_live_… (Globalgle → API Keys)'}
                  className={`${input} font-mono`}
                  autoComplete="new-password"
                  spellCheck={false}
                />
              </label>
              <label className="block">
                <span className={label}>₦ per $1</span>
                <input type="number" min={0} step="any" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 1600" className={input} />
              </label>
              <label className="block">
                <span className={label}>
                  <Webhook className="mr-1 inline h-3.5 w-3.5" /> Webhook signing secret
                </span>
                <input
                  type="password"
                  value={hook}
                  onChange={(e) => setHook(e.target.value)}
                  placeholder={s?.hasWebhookSecret ? `Saved: ${s.webhookSecretHint}, type to replace` : 'whsec_…'}
                  className={`${input} font-mono`}
                  autoComplete="new-password"
                  spellCheck={false}
                />
              </label>
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Sell price = Globalgle net price (USD) × your ₦ rate + each service’s markup. Update the rate when the dollar moves.</p>

            {s?.webhookUrl && (
              <div className="mt-4 rounded-2xl border border-dashed border-zinc-300 p-3 text-xs text-zinc-600 dark:border-white/15 dark:text-zinc-300">
                <p className="mb-1.5 font-bold uppercase tracking-wider text-zinc-500">Webhook URL</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-100 px-2.5 py-1.5 font-mono text-[11px] dark:bg-white/[0.05]">{s.webhookUrl}</code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(s.webhookUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-bold dark:border-white/10"
                  >
                    <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5">Add it in the Globalgle dashboard → Webhooks (the verification events), then paste its whsec_ secret above.</p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={!!busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40">
                {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
              </button>
              <button type="button" onClick={() => act('test', () => adminGlobalgleService.test())} disabled={!!busy || !s?.hasApiKey} className={btnGhost}>
                {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />} Test connection
              </button>
            </div>
          </>
        )}
      </div>

      <div className={card}>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Services using this connection</h2>
        <div className="divide-y divide-zinc-100 dark:divide-white/5">
          {services.map((x) => (
            <Link key={x.to} to={x.to} className="flex items-center gap-3 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <x.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-zinc-900 dark:text-white">{x.name}</span>
                <span className="block text-xs text-zinc-500">Markup {x.markup ?? '—'}% · set the markup and turn it on or off on its page</span>
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${x.on ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}>{x.on ? 'ON' : 'OFF'}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminGlobalgle;
