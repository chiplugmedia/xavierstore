import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminManualDepositService } from '../../services/api';
import { Search, RefreshCw, X, Loader2, AlertCircle, CheckCircle2, XCircle, Clock, FileText, Inbox, Settings as SettingsIcon, ExternalLink } from 'lucide-react';

/* Admin → Manual Deposits: review bank slips users uploaded, approve (credit wallet) or reject */

type Status = '' | 'pending' | 'approved' | 'rejected';

interface Slip {
  id: number;
  ref: string;
  username: string;
  email?: string;
  amount: number;
  creditedAmount: number | null;
  senderName: string;
  receiptMime: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

const FILTERS: { id: Status; label: string }[] = [
  { id: 'pending', label: 'Waiting' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: '', label: 'All' },
];

const STATUS_STYLE: Record<Slip['status'], string> = {
  pending: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  approved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  rejected: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
};
const STATUS_LABEL: Record<Slip['status'], string> = { pending: 'Waiting', approved: 'Approved', rejected: 'Rejected' };

const naira = (v: number) => `₦${Number(v || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const errText = (e: any, f: string) => e?.response?.data?.error || e?.message || f;
const card = 'rounded-2xl border border-zinc-200 bg-white dark:border-white/[0.07] dark:bg-[#111113]';

export const ManualDeposits: React.FC = () => {
  const [status, setStatus] = useState<Status>('pending');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ deposits: Slip[]; total: number; stats: any }>({ deposits: [], total: 0, stats: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<Slip | null>(null);
  const [receipt, setReceipt] = useState<{ url: string; mime: string } | null>(null);
  const [receiptErr, setReceiptErr] = useState('');
  const [mode, setMode] = useState<'approve' | 'reject' | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [status, debounced]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminManualDepositService.list({ status: status || undefined, search: debounced || undefined, page });
      setData({ deposits: res.data?.deposits || [], total: res.data?.total || 0, stats: res.data?.stats || {} });
    } catch (e: any) {
      setError(errText(e, 'Could not load manual deposits.'));
    } finally {
      setLoading(false);
    }
  }, [status, debounced, page]);

  useEffect(() => {
    load();
  }, [load]);

  // load the slip file (needs the admin's auth, so fetch it as a blob)
  useEffect(() => {
    if (!open) return;
    let url = '';
    setReceipt(null);
    setReceiptErr('');
    setMode(null);
    setAmount(String(open.amount));
    setNote('');
    adminManualDepositService
      .receipt(open.id)
      .then((res) => {
        const blob: Blob = res.data;
        url = URL.createObjectURL(blob);
        setReceipt({ url, mime: blob.type || open.receiptMime });
      })
      .catch(() => setReceiptErr('Could not load the slip.'));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const submit = async () => {
    if (!open || !mode) return;
    setBusy(true);
    try {
      const res = await adminManualDepositService.review(
        open.id,
        mode,
        mode === 'approve' ? { amount: Number(amount), note: note || undefined } : { note }
      );
      setToast({ tone: 'ok', text: res.data?.message || 'Done.' });
      setOpen(null);
      load();
    } catch (e: any) {
      setToast({ tone: 'err', text: errText(e, 'Action failed.') });
    } finally {
      setBusy(false);
    }
  };

  const pages = Math.max(1, Math.ceil(data.total / 25));
  const s = data.stats || {};
  const amt = Number(amount);
  const approveOk = Number.isFinite(amt) && amt > 0;
  const rejectOk = note.trim().length >= 3;

  return (
    <div className="space-y-5 px-4 pb-8 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Manual Deposits</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Bank slips users uploaded. Approving credits their wallet.</p>
        </div>
        <Link to="/admin/settings/payment" className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-white/10">
          <SettingsIcon className="h-3.5 w-3.5" /> Bank details & on/off
        </Link>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { k: 'pending', label: 'Waiting', value: (s.pending ?? 0).toLocaleString(), sub: naira(s.pendingAmount || 0), icon: Clock },
          { k: 'approved', label: 'Approved', value: (s.approved ?? 0).toLocaleString(), sub: naira(s.approvedAmount || 0), icon: CheckCircle2 },
          { k: 'rejected', label: 'Rejected', value: (s.rejected ?? 0).toLocaleString(), sub: '', icon: XCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.k} type="button" onClick={() => setStatus(t.k as Status)} className={`${card} p-4 text-left`}>
              <Icon className="h-4 w-4 text-zinc-400" />
              <p className="mt-2 text-2xl font-extrabold tabular-nums">{t.value}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t.label}
                {t.sub ? ` · ${t.sub}` : ''}
              </p>
            </button>
          );
        })}
      </div>

      {/* filters */}
      <div className={`${card} flex flex-col gap-3 p-3 sm:flex-row sm:items-center`}>
        <div className="flex gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id || 'all'}
              type="button"
              onClick={() => setStatus(f.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${status === f.id ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, username, sender name, email…"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:focus:border-brand"
          />
        </label>
        <button type="button" onClick={load} aria-label="Refresh" className="rounded-xl border border-zinc-200 p-2.5 dark:border-white/10">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* list */}
      <div className={`${card} overflow-hidden`}>
        {error ? (
          <p className="flex items-center gap-2 p-5 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        ) : loading && data.deposits.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="block h-14 animate-pulse rounded-xl bg-zinc-100 dark:bg-white/[0.04]" />
            ))}
          </div>
        ) : data.deposits.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center text-sm text-zinc-500">
            <Inbox className="mb-2 h-6 w-6" /> No slips here.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {data.deposits.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => setOpen(d)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left">
                  <span className="min-w-0">
                    <span className="block text-base font-extrabold tabular-nums">{naira(d.creditedAmount ?? d.amount)}</span>
                    <span className="block truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      @{d.username} · from {d.senderName} · {d.ref} · {when(d.createdAt)}
                    </span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[d.status]}`}>{STATUS_LABEL[d.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-zinc-200 px-3 py-2 disabled:opacity-40 dark:border-white/10">
            Previous
          </button>
          <span className="text-zinc-500">
            Page {page} of {pages}
          </span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-zinc-200 px-3 py-2 disabled:opacity-40 dark:border-white/10">
            Next
          </button>
        </div>
      )}

      {/* detail */}
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => !busy && setOpen(null)} />
          <div className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#111113] sm:rounded-3xl">
            <div className="flex items-start gap-3 border-b border-zinc-100 p-5 dark:border-white/[0.06]">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{open.ref}</p>
                <h3 className="text-xl font-extrabold tabular-nums">{naira(open.amount)}</h3>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  @{open.username}
                  {open.email ? ` · ${open.email}` : ''} · sender: {open.senderName} · {when(open.createdAt)}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[open.status]}`}>{STATUS_LABEL[open.status]}</span>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="rounded-full p-1.5 text-zinc-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[minmax(0,1fr)_280px]">
              {/* slip */}
              <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-black/30">
                {receiptErr ? (
                  <p className="text-sm text-rose-600">{receiptErr}</p>
                ) : !receipt ? (
                  <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
                ) : receipt.mime === 'application/pdf' ? (
                  <div className="flex flex-col items-center gap-3 p-6 text-center">
                    <FileText className="h-10 w-10 text-zinc-400" />
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">PDF slip</p>
                    <a href={receipt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white dark:bg-brand dark:text-white">
                      Open PDF <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <a href={receipt.url} target="_blank" rel="noreferrer" className="block max-h-[60vh] w-full">
                    <img src={receipt.url} alt="Payment slip" className="mx-auto max-h-[60vh] w-auto object-contain" />
                  </a>
                )}
              </div>

              {/* decision */}
              <div className="space-y-3">
                {open.status !== 'pending' ? (
                  <div className="space-y-2 rounded-2xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.03]">
                    <p className="font-bold">{open.status === 'approved' ? `Credited ${naira(open.creditedAmount ?? open.amount)}` : 'Rejected'}</p>
                    {open.adminNote && <p className="text-zinc-600 dark:text-zinc-300">“{open.adminNote}”</p>}
                    <p className="text-xs text-zinc-500">
                      by @{open.reviewedBy} · {open.reviewedAt ? when(open.reviewedAt) : ''}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('approve')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                          mode === 'approve' ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-zinc-200 dark:border-white/10'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('reject')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                          mode === 'reject' ? 'border-rose-600 bg-rose-600 text-white' : 'border-zinc-200 dark:border-white/10'
                        }`}
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>

                    {mode === 'approve' && (
                      <label className="block">
                        <span className="mb-1 block text-xs font-bold text-zinc-500">Amount to credit (₦)</span>
                        <input
                          type="number"
                          min={1}
                          step="0.01"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-lg font-extrabold tabular-nums outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03]"
                        />
                        <span className="mt-1 block text-[11px] text-zinc-500">Change it if the bank received a different amount.</span>
                      </label>
                    )}
                    {mode && (
                      <label className="block">
                        <span className="mb-1 block text-xs font-bold text-zinc-500">{mode === 'reject' ? 'Reason (shown to the user)' : 'Note (optional)'}</span>
                        <textarea
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          rows={3}
                          maxLength={255}
                          placeholder={mode === 'reject' ? 'e.g. Payment not found in our account' : ''}
                          className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03]"
                        />
                      </label>
                    )}
                    {mode && (
                      <button
                        type="button"
                        onClick={submit}
                        disabled={busy || (mode === 'approve' ? !approveOk : !rejectOk)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white disabled:opacity-40 dark:bg-brand dark:text-white"
                      >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        {mode === 'approve' ? `Confirm — credit ${approveOk ? naira(amt) : ''}` : 'Confirm rejection'}
                      </button>
                    )}
                    {!mode && <p className="text-xs text-zinc-500">Check the slip against your bank account before approving.</p>}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${
            toast.tone === 'ok' ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default ManualDeposits;
