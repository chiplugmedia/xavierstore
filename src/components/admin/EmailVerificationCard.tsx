import React, { useEffect, useState } from 'react';
import { MailCheck, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminAuthSettingsService } from '../../services/api';

/* Admin → Settings → Sign-up: switch the email verification code on/off */

export const EmailVerificationCard: React.FC = () => {
  const [on, setOn] = useState<boolean | null>(null);
  const [unverified, setUnverified] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    adminAuthSettingsService
      .get()
      .then((res) => {
        setOn(!!res.data?.emailVerification);
        setUnverified(Number(res.data?.unverified || 0));
      })
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load settings.' }));
  }, []);

  const toggle = async () => {
    if (on === null) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await adminAuthSettingsService.setEmailVerification(!on);
      setOn(!!res.data?.emailVerification);
      setUnverified(Number(res.data?.unverified || 0));
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <MailCheck className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Email Verification</h5>
        <button
          type="button"
          role="switch"
          aria-checked={!!on}
          aria-label="Email verification on or off"
          disabled={busy || on === null}
          onClick={toggle}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${on ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
        >
          {busy ? (
            <Loader2 className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" />
          ) : (
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
          )}
        </button>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {on === null ? (
          'Loading…'
        ) : on ? (
          <>
            <b className="text-emerald-600 dark:text-emerald-400">ON</b> — when someone registers, we email them a 6-digit code and they must enter it before they
            can log in.
          </>
        ) : (
          <>
            <b>OFF</b> — new accounts are active straight away, no code is sent. Users who never verified can log in too.
          </>
        )}
      </p>
      {on !== null && unverified > 0 && (
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          {unverified.toLocaleString()} user{unverified === 1 ? ' has' : 's have'} not verified their email yet.
        </p>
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
    </div>
  );
};

export default EmailVerificationCard;
