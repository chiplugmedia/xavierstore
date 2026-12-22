import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BadgeCheck, CheckCircle2, Clock, Loader2, Search, X } from 'lucide-react';
import { verificationService } from '../../services/api';

/**
 * Dashboard → Account Verification (blue ticks etc.): pick a package and duration,
 * fill in the account details it asks for, pay from the wallet, then follow the
 * application under "My applications". Rejected applications are refunded.
 */

type Field = { key: string; label: string; required: boolean };
type Duration = { id: string; label: string; days: number; price: number };
type Pkg = { id: string; name: string; fields: Field[]; durations: Duration[] };

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';

const STATUS: Record<string, { label: string; cls: string }> = {
  processing: { label: 'Sending', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  pending: { label: 'In review', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  review: { label: 'Checking', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  active: { label: 'Verified', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  expired: { label: 'Expired', cls: 'bg-zinc-500/10 text-zinc-500' },
  rejected: { label: 'Rejected · refunded', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  refunded: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
};

export const Verification: React.FC = () => {
  const [data, setData] = useState<{ enabled: boolean; packages: Pkg[] } | null>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const [q, setQ] = useState('');

  const [pkg, setPkg] = useState<Pkg | null>(null);
  const [durationId, setDurationId] = useState('');
  const [info, setInfo] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [open, setOpen] = useState<any | null>(null);

  const loadApps = useCallback(() => verificationService.applications().then((r) => setApps(r.data?.applications || [])).catch(() => {}), []);

  useEffect(() => {
    verificationService
      .packages()
      .then((r) => setData({ enabled: !!r.data?.enabled, packages: r.data?.packages || [] }))
      .catch((e) => setLoadErr(errText(e, 'Could not load verification packages.')));
    loadApps();
  }, [loadApps]);

  // keep "Sending" fresh for a moment; "In review" is followed by the server
  useEffect(() => {
    if (!apps.some((a) => a.status === 'processing' || a.status === 'pending')) return;
    const t = setTimeout(loadApps, 60000);
    return () => clearTimeout(t);
  }, [apps, loadApps]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.packages || []).filter((p) => !t || p.name.toLowerCase().includes(t));
  }, [data, q]);

  const openPkg = (p: Pkg) => {
    setPkg(p);
    setDurationId(p.durations[0]?.id || '');
    setInfo({});
    setMsg(null);
  };
  const close = () => {
    if (!busy) setPkg(null);
  };

  const dur = pkg?.durations.find((d) => d.id === durationId) || null;
  const filled = !!pkg && pkg.fields.every((f) => !f.required || (info[f.key] || '').trim());

  const pay = async () => {
    if (!pkg || !dur) return;
    setBusy(true);
    setMsg(null);
    try {
      const clean: Record<string, string> = {};
      for (const f of pkg.fields) if ((info[f.key] || '').trim()) clean[f.key] = info[f.key].trim();
      const r = await verificationService.apply({ packageId: pkg.id, durationId: dur.id, info: clean });
      setMsg({ tone: 'ok', text: r.data?.message || 'Application sent.' });
      await loadApps();
      setTimeout(() => {
        setPkg(null);
        if (r.data?.application) setOpen(r.data.application);
      }, 900);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not send the application.') });
    } finally {
      setBusy(false);
    }
  };

  const from = (p: Pkg) => Math.min(...p.durations.map((d) => d.price));

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <BadgeCheck className="h-6 w-6 text-brand" /> Account Verification
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Get a verified badge on your social accounts. Paid from your wallet; refunded if your application is rejected.</p>
      </div>

      {apps.length > 0 && (
        <div className={card}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">My applications</h2>
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {apps.map((a) => {
              const s = STATUS[a.status] || STATUS.pending;
              const handle = Object.values(a.info || {})[0] as string | undefined;
              return (
                <button key={a.id} type="button" onClick={() => setOpen(a)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">{a.packageName}</span>
                    <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {a.ref}
                      {handle ? ` · ${handle}` : ''}
                      {a.duration ? ` · ${a.duration}` : ''}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${s.cls}`}>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Packages</h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Instagram, Facebook…" className={`${input} pl-9`} />
          </div>
        </div>
        {loadErr ? (
          <p className="text-sm text-rose-500">{loadErr}</p>
        ) : !data ? (
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading packages…
          </p>
        ) : !data.enabled ? (
          <p className="rounded-2xl bg-zinc-50 p-6 text-center text-sm text-zinc-500 dark:bg-white/[0.03]">Account verification is coming soon.</p>
        ) : shown.length === 0 ? (
          <p className="text-sm text-zinc-500">No packages match your search.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => (
              <div key={p.id} className="flex flex-col rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{p.durations.map((d) => d.label).join(' · ')}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-end justify-between">
                  <span className="text-xs text-zinc-500">
                    {p.durations.length > 1 ? 'From ' : ''}
                    <b className="text-lg font-black text-zinc-900 dark:text-white">{naira(from(p))}</b>
                  </span>
                  <button type="button" onClick={() => openPkg(p)} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white active:scale-95">
                    Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Apply sheet */}
      {pkg && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 dark:bg-[#111113] sm:rounded-3xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <p className="text-lg font-black text-zinc-900 dark:text-white">{pkg.name}</p>
              <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>

            {pkg.durations.length > 1 && (
              <div className="mb-4">
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">Duration</p>
                <div className="grid grid-cols-2 gap-2">
                  {pkg.durations.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDurationId(d.id)}
                      className={`rounded-xl border p-3 text-left text-sm ${
                        d.id === durationId ? 'border-brand bg-brand/5 font-bold text-zinc-900 dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
                      }`}
                    >
                      {d.label}
                      <span className="block text-xs font-black text-brand">{naira(d.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pkg.fields.length > 0 && (
              <div className="mb-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Account details</p>
                {pkg.fields.map((f) => (
                  <label key={f.key} className="block">
                    <span className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                      {f.label}
                      {f.required ? ' *' : ' (optional)'}
                    </span>
                    <input value={info[f.key] || ''} onChange={(e) => setInfo({ ...info, [f.key]: e.target.value })} maxLength={200} className={input} disabled={busy} />
                  </label>
                ))}
                <p className="text-[11px] text-zinc-500">Double-check these: they are sent exactly as typed and cannot be changed later.</p>
              </div>
            )}

            <div className="flex items-center justify-between rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03]">
              <span className="text-sm text-zinc-600 dark:text-zinc-300">{dur?.label}</span>
              <span className="text-xl font-black text-zinc-900 dark:text-white">{dur ? naira(dur.price) : '—'}</span>
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">If the application is rejected, the full amount goes back to your wallet.</p>

            {msg && (
              <p
                className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
                  msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
                {/insufficient/i.test(msg.text) && (
                  <Link to="/dashboard/deposit" className="ml-auto underline">
                    Fund wallet
                  </Link>
                )}
              </p>
            )}

            <button
              type="button"
              onClick={pay}
              disabled={!dur || !filled || busy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-black text-white active:scale-[0.98] disabled:opacity-40"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} {filled ? `Pay ${dur ? naira(dur.price) : ''}` : 'Fill in the account details'}
            </button>
          </div>
        </div>
      )}

      {/* Application details */}
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-white p-6 dark:bg-[#111113] sm:rounded-3xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-black text-zinc-900 dark:text-white">{open.packageName}</p>
                <p className="text-xs text-zinc-500">
                  {open.ref} · {naira(open.amount)}
                  {open.duration ? ` · ${open.duration}` : ''}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            {Object.keys(open.info || {}).length > 0 && (
              <div className="mb-3 rounded-2xl bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">
                {Object.entries(open.info).map(([k, v]) => (
                  <p key={k}>
                    <span className="font-semibold">{k}:</span> {String(v)}
                  </p>
                ))}
              </div>
            )}
            {open.status === 'active' ? (
              <p className="flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="h-5 w-5 shrink-0" />
                <span>
                  Verified
                  {open.startsAt ? ` since ${new Date(open.startsAt).toLocaleDateString()}` : ''}
                  {open.expiresAt ? `, until ${new Date(open.expiresAt).toLocaleDateString()}` : ''}.
                </span>
              </p>
            ) : open.refunded ? (
              <p className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">
                {open.status === 'rejected' ? `Rejected${open.rejectionReason ? `: ${open.rejectionReason}` : ''}. ` : 'This application could not be completed. '}
                {naira(open.refundAmount || open.amount)} was refunded to your wallet.
              </p>
            ) : open.status === 'expired' ? (
              <p className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300">
                This verification ended{open.expiresAt ? ` on ${new Date(open.expiresAt).toLocaleDateString()}` : ''}.
              </p>
            ) : (
              <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
                <Clock className="h-5 w-5 shrink-0" />
                Your application is being reviewed. This can take a few days; the status updates here automatically.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Verification;
