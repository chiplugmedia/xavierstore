import React, { useEffect, useState } from 'react';
import { Mail, Server, Loader2, CheckCircle2, AlertCircle, Save, Send, Eye, EyeOff, KeyRound } from 'lucide-react';
import { adminEmailSettingsService } from '../../services/api';

/* Admin → Settings → Email: the mail server every email is sent through
   (verification codes, receipts, password resets, support alerts…). */

type Form = { host: string; port: string; user: string; password: string; fromName: string; fromEmail: string };

const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';

export const SmtpSettingsCard: React.FC = () => {
  const [form, setForm] = useState<Form>({ host: '', port: '587', user: '', password: '', fromName: '', fromEmail: '' });
  const [meta, setMeta] = useState<{ passwordSet: boolean; passwordInDashboard: boolean; fromEnv: boolean; ready: boolean } | null>(null);
  const [testTo, setTestTo] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const apply = (s: any) => {
    setForm({
      host: s.host || '',
      port: String(s.port || 587),
      user: s.user || '',
      password: '',
      fromName: s.fromName || '',
      fromEmail: s.fromEmail || '',
    });
    setMeta({ passwordSet: !!s.passwordSet, passwordInDashboard: !!s.passwordInDashboard, fromEnv: !!s.fromEnv, ready: !!s.ready });
  };

  useEffect(() => {
    adminEmailSettingsService
      .get()
      .then((res) => {
        apply(res.data?.smtp || {});
        setTestTo(res.data?.adminEmail || '');
      })
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load email settings.' }));
  }, []);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await adminEmailSettingsService.save({ ...form, password: form.password || undefined });
      apply(res.data?.smtp || {});
      setShowPass(false);
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setSaving(false);
    }
  };

  const clearPassword = async () => {
    if (!window.confirm('Remove the saved email password? Emails will stop sending until a new one is entered.')) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await adminEmailSettingsService.save({ ...form, password: undefined, clearPassword: true });
      apply(res.data?.smtp || {});
      setMsg({ tone: 'ok', text: 'Password removed.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not remove the password.' });
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setMsg(null);
    try {
      const res = await adminEmailSettingsService.test(testTo);
      setMsg({ tone: 'ok', text: res.data?.message || 'Test email sent.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not send the test email.' });
    } finally {
      setTesting(false);
    }
  };

  const dirty = !!form.password;

  return (
    <form onSubmit={save} className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
          <Server className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Mail Server (SMTP)</h5>
        {meta && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              meta.ready ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${meta.ready ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {meta.ready ? 'Configured' : 'Incomplete'}
          </span>
        )}
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Every email the site sends (verification codes, receipts, password resets, support alerts) goes through this server.
      </p>
      {meta?.fromEnv && (
        <p className="mt-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          These values currently come from the server’s <code>.env</code> file. Click <b>Save</b> to manage them here instead.
        </p>
      )}

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className={label}>SMTP server</label>
          <input className={input} value={form.host} onChange={set('host')} placeholder="smtp.hostinger.com" autoComplete="off" spellCheck={false} required />
        </div>
        <div>
          <label className={label}>Port</label>
          <input className={input} type="number" min={1} max={65535} value={form.port} onChange={set('port')} placeholder="587" required />
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">587 (TLS) or 465 (SSL)</p>
        </div>

        <div>
          <label className={label}>Username</label>
          <input className={input} value={form.user} onChange={set('user')} placeholder="support@xavierstoree.com" autoComplete="off" spellCheck={false} required />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>
            Password {meta?.passwordSet && <span className="normal-case tracking-normal text-emerald-600">(saved)</span>}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                className={`${input} pl-9 pr-11`}
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                placeholder={meta?.passwordSet ? 'Leave blank to keep the current password' : 'Mailbox password'}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {meta?.passwordInDashboard && (
              <button type="button" onClick={clearPassword} disabled={saving} className="rounded-xl border border-zinc-200 px-3 text-xs font-semibold text-rose-500 dark:border-white/10">
                Remove
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">Stored encrypted on the server and never shown again.</p>
        </div>

        <div>
          <label className={label}>From name</label>
          <input className={input} value={form.fromName} onChange={set('fromName')} placeholder="Xavierstore" maxLength={80} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>From email</label>
          <input className={input} type="email" value={form.fromEmail} onChange={set('fromEmail')} placeholder="support@xavierstoree.com" />
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">Usually the same as the username. Support alerts are sent to this address too.</p>
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition-transform hover:bg-brand-600 active:scale-[0.97] disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {saving ? 'Saving…' : 'Save email settings'}
        </button>
      </div>

      {/* Test */}
      <div className="mt-6 rounded-2xl border border-zinc-200 p-4 dark:border-white/5">
        <p className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
          <Mail className="h-4 w-4 text-brand" /> Send a test email
        </p>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Uses the saved settings. Save first if you changed anything.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input className={input} type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" />
          <button
            type="button"
            onClick={test}
            disabled={testing || saving || dirty || !testTo}
            title={dirty ? 'Save the new password first' : undefined}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-brand px-4 py-2.5 text-sm font-bold text-brand transition-transform hover:bg-brand/10 active:scale-[0.97] disabled:opacity-50"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {testing ? 'Sending…' : 'Send test'}
          </button>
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
    </form>
  );
};

export default SmtpSettingsCard;
