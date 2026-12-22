import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, Check, Code2, Copy, KeyRound, Loader2, Mail, RefreshCw, ShieldCheck, Trash2, Terminal, X } from 'lucide-react';
import { apiKeyService } from '../../services/api';
import { PageHeader, cardCls } from '../../components/dashboard/ServiceKit';

/* ------------------------------------------------------------------ */
/* Developer API: create, view and delete the reseller API key.         */
/* ------------------------------------------------------------------ */

interface KeyInfo {
  hasKey: boolean;
  hint?: string;
  requests?: number;
  lastUsedAt?: string | null;
  createdAt?: string | null;
}

const BASE = `${window.location.origin}/api/v1`;
const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never';
const errText = (e: any, f: string) => e?.response?.data?.error || e?.message || f;

const CopyField: React.FC<{ value: string; strong?: boolean }> = ({ value, strong }) => {
  const [done, setDone] = useState(false);
  return (
    <div className={`flex items-center gap-2 rounded-2xl border px-3.5 py-3 ${strong ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.03]'}`}>
      <code className="min-w-0 flex-1 break-all font-mono text-[13px]">{value}</code>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(value).then(() => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1500);
          })
        }
        className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold active:scale-95"
      >
        {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
};

/* ---------- email code popup ---------- */
const CodePopup: React.FC<{
  open: boolean;
  sentTo: string;
  code: string;
  setCode: (c: string) => void;
  wait: number;
  busy: 'gen' | 'del' | 'code' | null;
  err: string | null;
  onResend: () => void;
  onSubmit: () => void;
  onClose: () => void;
}> = ({ open, sentTo, code, setCode, wait, busy, err, onResend, onSubmit, onClose }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, busy, onClose]);

  // send automatically once all 6 digits are in
  const last = useRef('');
  useEffect(() => {
    if (open && code.length === 6 && last.current !== code && !busy) {
      last.current = code;
      onSubmit();
    }
    if (code.length < 6) last.current = '';
  }, [code, open, busy, onSubmit]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="code-popup"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="code-popup-title"
        >
          <motion.form
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === 6) onSubmit();
            }}
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="relative w-full max-w-md rounded-t-[2rem] border border-zinc-200 bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] dark:border-white/10 dark:bg-[#111113] sm:rounded-[2rem] sm:pb-6"
          >
            <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-zinc-200 dark:bg-white/15 sm:hidden" />
            <button
              type="button"
              onClick={onClose}
              disabled={!!busy}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 active:scale-95 dark:bg-white/[0.06] dark:text-zinc-400"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <motion.span
                className="absolute inset-0 rounded-full border-2 border-zinc-300 dark:border-white/20"
                animate={{ scale: [1, 1.3], opacity: [0.8, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
              />
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white dark:bg-brand dark:text-white">
                <Mail className="h-7 w-7" />
              </span>
            </div>

            <h2 id="code-popup-title" className="mt-4 text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Check your email
            </h2>
            <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Enter the 6-digit code we sent to <b className="text-zinc-800 dark:text-zinc-200">{sentTo}</b>. It expires in 10 minutes.
            </p>

            {/* 6 boxes over one real input */}
            <div className="relative mx-auto mt-6 grid max-w-xs grid-cols-6 gap-2" onClick={() => inputRef.current?.focus()}>
              {Array.from({ length: 6 }).map((_, i) => {
                const ch = code[i];
                const active = focused && (i === code.length || (i === 5 && code.length === 6));
                return (
                  <motion.span
                    key={i}
                    animate={ch ? { scale: [0.85, 1] } : { scale: 1 }}
                    transition={{ duration: 0.18 }}
                    className={`flex h-14 items-center justify-center rounded-2xl border-2 font-mono text-2xl font-extrabold tabular-nums transition-colors ${
                      err
                        ? 'border-rose-300 text-rose-600 dark:border-rose-500/40 dark:text-rose-400'
                        : active
                        ? 'border-brand text-zinc-900 dark:border-brand dark:text-white'
                        : ch
                        ? 'border-zinc-300 bg-zinc-50 text-zinc-900 dark:border-white/20 dark:bg-white/[0.04] dark:text-white'
                        : 'border-zinc-200 text-zinc-300 dark:border-white/10 dark:text-zinc-600'
                    }`}
                  >
                    {ch || (active ? <span className="h-6 w-0.5 animate-pulse rounded bg-current" /> : '')}
                  </motion.span>
                );
              })}
              <input
                ref={inputRef}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="6-digit code"
                maxLength={6}
                className="absolute inset-0 h-full w-full cursor-text opacity-0"
              />
            </div>

            {err && <p className="mt-4 rounded-2xl bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400">{err}</p>}

            <button
              type="submit"
              disabled={code.length !== 6 || !!busy}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40 dark:bg-brand dark:text-white"
            >
              {busy === 'gen' ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Confirm & create key
            </button>

            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              Didn’t get it? Check spam, or{' '}
              <button
                type="button"
                onClick={onResend}
                disabled={wait > 0 || !!busy}
                className="font-bold text-zinc-900 underline underline-offset-2 active:scale-95 disabled:no-underline disabled:opacity-50 dark:text-white"
              >
                {busy === 'code' ? 'sending…' : wait > 0 ? `resend in ${wait}s` : 'resend code'}
              </button>
            </p>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ApiAccess: React.FC = () => {
  const [info, setInfo] = useState<KeyInfo | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<'gen' | 'del' | 'code' | null>(null);
  // email code step
  const [codeStep, setCodeStep] = useState<{ sentTo: string } | null>(null);
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);
  const [confirm, setConfirm] = useState<'gen' | 'del' | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await apiKeyService.get();
      setInfo(r.data?.apiKey || { hasKey: false });
    } catch (e) {
      setErr(errText(e, 'Could not load your API key.'));
      setInfo((i) => i ?? { hasKey: false });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Step 1: email a code */
  const sendCode = async () => {
    setBusy('code');
    setErr(null);
    try {
      const r = await apiKeyService.sendCode();
      setCodeStep({ sentTo: r.data?.sentTo || 'your email' });
      setCode('');
      setWait(Number(r.data?.resendInSeconds) || 60);
      setConfirm(null);
    } catch (e: any) {
      setErr(errText(e, 'Could not send the code.'));
    } finally {
      setBusy(null);
    }
  };

  /** Step 2: create the key with the code */
  const generate = useCallback(async () => {
    if (code.length !== 6) return;
    setBusy('gen');
    setErr(null);
    try {
      const r = await apiKeyService.generate(code);
      setNewKey(r.data?.key || null);
      setInfo(r.data?.apiKey || null);
      setCodeStep(null);
      setCode('');
    } catch (e2: any) {
      const c = e2?.response?.data?.details?.code;
      setErr(errText(e2, 'Could not create a key.'));
      setCode('');
      if (c === 'CODE_EXPIRED' || c === 'CODE_LOCKED') setWait(0);
    } finally {
      setBusy(null);
    }
  }, [code]);
  const closeCode = useCallback(() => {
    setCodeStep(null);
    setCode('');
    setErr(null);
  }, []);

  const revoke = async () => {
    setBusy('del');
    setErr(null);
    try {
      await apiKeyService.revoke();
      setNewKey(null);
      setInfo({ hasKey: false });
      setConfirm(null);
    } catch (e) {
      setErr(errText(e, 'Could not delete the key.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Code2} title="Developer API" subtitle="Sell our services from your own website, bot or panel." onRefresh={load} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className={`${cardCls} dx-reveal p-5 sm:p-6`} style={{ ['--d' as any]: '60ms' }}>
          <div className="flex items-center gap-3">
            <span className="dx-accent flex h-11 w-11 items-center justify-center rounded-2xl">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-bold text-zinc-900 dark:text-white">Your API key</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Orders made with it are paid from your wallet.</p>
            </div>
          </div>

          {info === null ? (
            <span className="mt-5 block h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-white/[0.04]" />
          ) : newKey ? (
            <div className="mt-5 space-y-3">
              <div className="flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Copy this key now and keep it somewhere safe. For your security we won't show it again.
              </div>
              <CopyField value={newKey} strong />
              <button type="button" onClick={() => setNewKey(null)} className="text-xs font-bold text-zinc-600 underline underline-offset-2 active:scale-95 dark:text-zinc-300">
                I've saved it
              </button>
            </div>
          ) : info.hasKey ? (
            <div className="mt-5 space-y-4">
              <CopyField value={`${info.hint}  (hidden)`} />
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['Created', when(info.createdAt)],
                  ['Last used', when(info.lastUsedAt)],
                  ['Requests', (info.requests || 0).toLocaleString()],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-zinc-50 p-3 dark:bg-white/[0.03]">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">{k}</p>
                    <p className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-white">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border-2 border-dashed border-zinc-200 p-6 text-center dark:border-white/10">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">You don't have an API key yet</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Create one to start placing orders through the API.</p>
            </div>
          )}

          {err && !codeStep && <p className="mt-4 rounded-2xl border border-rose-200 p-3 text-xs text-rose-600 dark:border-rose-500/30 dark:text-rose-400">{err}</p>}

          {info !== null && !codeStep && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {confirm ? (
                <>
                  <span className="text-xs text-zinc-600 dark:text-zinc-300">
                    {confirm === 'del' ? 'Delete this key? Apps using it stop working right away.' : 'Make a new key? The old key stops working right away.'}
                  </span>
                  <button
                    type="button"
                    onClick={confirm === 'del' ? revoke : sendCode}
                    disabled={!!busy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white active:scale-95 dark:bg-brand dark:text-white"
                  >
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {confirm === 'del' ? 'Yes, delete' : 'Yes, email me a code'}
                  </button>
                  <button type="button" onClick={() => setConfirm(null)} className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-bold active:scale-95 dark:border-white/10">
                    Cancel
                  </button>
                </>
              ) : info.hasKey ? (
                <>
                  <button type="button" onClick={() => setConfirm('gen')} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-bold active:scale-95 dark:border-white/10">
                    <RefreshCw className="h-3.5 w-3.5" /> Make a new key
                  </button>
                  <button type="button" onClick={() => setConfirm('del')} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-600 active:scale-95 dark:border-rose-500/30 dark:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" /> Delete key
                  </button>
                </>
              ) : (
                <button type="button" onClick={sendCode} disabled={!!busy} className="dx-btn-glow inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold active:scale-95 disabled:opacity-50">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Create API key
                </button>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-white/[0.06]">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">Base URL</p>
            <CopyField value={BASE} />
            <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">Try it</p>
            <CopyField value={`curl ${BASE}/balance -H "Authorization: Bearer YOUR_API_KEY"`} />
          </div>
        </section>

        <aside className="space-y-4">
          <Link to="/api-docs" className={`${cardCls} dx-reveal block p-5 active:scale-[0.99]`} style={{ ['--d' as any]: '120ms' }}>
            <BookOpen className="h-5 w-5 text-zinc-900 dark:text-white" />
            <p className="mt-2 font-bold text-zinc-900 dark:text-white">Read the docs</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">Every endpoint with examples in cURL, Node.js, Python and PHP.</p>
          </Link>
          <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: '180ms' }}>
            <Terminal className="h-5 w-5 text-zinc-900 dark:text-white" />
            <p className="mt-2 font-bold text-zinc-900 dark:text-white">Run an SMM panel?</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Add us as a provider with <code className="font-bold">{window.location.origin}/api/v2</code> and the same key.
            </p>
          </section>
          <section className="dx-reveal rounded-3xl border-2 border-dashed border-zinc-900/20 p-5 dark:border-white/20" style={{ ['--d' as any]: '240ms' }}>
            <p className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
              <ShieldCheck className="h-4 w-4" /> Keep it secret
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              Anyone with your key can spend your wallet. Use it only on your server, never in a website or app. If it leaks, make a new key.
            </p>
          </section>
        </aside>
      </div>
      <CodePopup
        open={!!codeStep && !newKey}
        sentTo={codeStep?.sentTo || 'your email'}
        code={code}
        setCode={(c) => {
          setCode(c);
          if (err) setErr(null);
        }}
        wait={wait}
        busy={busy}
        err={codeStep ? err : null}
        onResend={sendCode}
        onSubmit={generate}
        onClose={closeCode}
      />
    </div>
  );
};

export default ApiAccess;
