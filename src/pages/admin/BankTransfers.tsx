import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Loader2, Search, CheckCircle2, AlertCircle, X, UserCheck, Ban, RefreshCw } from 'lucide-react';
import { adminBankTransferService, type BankTransfer } from '../../services/api';

/* Admin → Deposits → Bank Transfers: money paid into the Bachs virtual account.
   Matched transfers are credited automatically; the rest wait here for an admin. */

type Status = 'review' | 'credited' | 'ignored' | 'all';
const TABS: { key: Status; label: string }[] = [
  { key: 'review', label: 'To review' },
  { key: 'credited', label: 'Credited' },
  { key: 'ignored', label: 'Ignored' },
  { key: 'all', label: 'All' },
];

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
const when = (d: string) => new Date(String(d).replace(' ', 'T') + (String(d).includes('Z') ? '' : 'Z')).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const BankTransfers: React.FC = () => {
  const [status, setStatus] = useState<Status>('review');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<BankTransfer[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // assign / ignore sheet
  const [open, setOpen] = useState<{ row: BankTransfer; mode: 'assign' | 'ignore' } | null>(null);
  const [username, setUsername] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheetErr, setSheetErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminBankTransferService.list({ status, search: query || undefined, page });
      setRows(res.data?.deposits || []);
      setCounts(res.data?.counts || {});
      setTotalPages(res.data?.pagination?.totalPages || 1);
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load bank transfers.' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [status, query, page]);

  const openSheet = (row: BankTransfer, mode: 'assign' | 'ignore') => {
    setOpen({ row, mode });
    setUsername(row.username || ''); // the personal account's owner, when known
    setNote('');
    setSheetErr('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open) return;
    setBusy(true);
    setSheetErr('');
    try {
      const res =
        open.mode === 'assign'
          ? await adminBankTransferService.assign(open.row.id, username.trim().replace(/^@/, ''))
          : await adminBankTransferService.ignore(open.row.id, note.trim());
      setMsg({ tone: 'ok', text: res.data?.message || 'Done.' });
      setOpen(null);
      load();
    } catch (err: any) {
      setSheetErr(err?.response?.data?.error || err?.message || 'Could not update this transfer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
            <Landmark className="h-6 w-6" /> Bank Transfers
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Transfers into users' personal Bachs account numbers. They're credited automatically; only unusual ones (very large, or into an unknown account) wait here.{' '}
            <Link to="/admin/settings/payment" className="font-semibold text-zinc-900 underline dark:text-white">
              Account settings
            </Link>
          </p>
        </div>
        <button type="button" onClick={load} className="flex items-center gap-2 self-start rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-white/10 dark:text-white">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 rounded-xl p-3 text-sm font-semibold ${msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span className="flex-1">{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-1 dark:border-white/10 dark:bg-[#111113]">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setStatus(t.key);
                setPage(1);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${status === t.key ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'}`}
            >
              {t.label}
              {t.key !== 'all' && !!counts[t.key] && (
                <span className={`rounded-full px-1.5 text-[10px] ${t.key === 'review' ? 'bg-rose-500 text-white' : 'bg-zinc-200 text-zinc-700 dark:bg-white/15 dark:text-zinc-200'}`}>{counts[t.key]}</span>
              )}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
          className="relative flex-1"
        >
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, narration, account, username…"
            className="w-full rounded-2xl border border-zinc-200 bg-white py-2.5 pl-10 pr-3 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-[#111113] dark:text-white"
          />
        </form>
      </div>

      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-[#111113]">
        {loading && !rows.length ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : !rows.length ? (
          <div className="py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">{status === 'review' ? 'Nothing to review.' : 'No transfers here yet.'}</div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold tabular-nums text-zinc-900 dark:text-white">{naira(r.amount)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        r.status === 'credited' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : r.status === 'ignored' ? 'bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {r.status === 'review' ? 'To review' : r.status}
                    </span>
                    {r.mode === 'sandbox' && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500 dark:bg-white/10">SANDBOX</span>}
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{when(r.created_at)}</span>
                  </div>
                  <p className="mt-1 truncate text-sm text-zinc-700 dark:text-zinc-200">
                    <b>{r.sender_name || 'Unknown sender'}</b>
                    {r.sender_bank ? ` · ${r.sender_bank}` : ''}
                    {r.sender_account ? ` · ${r.sender_account}` : ''}
                  </p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    Narration: <span className="font-mono">{r.narration || '—'}</span>
                  </p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {r.status === 'credited' ? (
                      <>
                        Credited to{' '}
                        <Link to={`/admin/users?search=${encodeURIComponent(r.username || '')}`} className="font-semibold text-zinc-900 dark:text-white">
                          @{r.username}
                        </Link>{' '}
                        · {r.reason}
                      </>
                    ) : (
                      <>
                        {r.username ? `Account of @${r.username} · ` : ''}
                        {r.reason}
                      </>
                    )}
                  </p>
                </div>
                {r.status === 'review' && (
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => openSheet(r, 'assign')} className="flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white active:scale-95 dark:bg-brand dark:text-white">
                      <UserCheck className="h-4 w-4" /> Credit user
                    </button>
                    <button type="button" onClick={() => openSheet(r, 'ignore')} className="flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 active:scale-95 dark:border-white/10 dark:text-zinc-200">
                      <Ban className="h-4 w-4" /> Ignore
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl border border-zinc-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10 dark:text-white">
            Prev
          </button>
          <span className="text-zinc-500">
            {page} / {totalPages}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-xl border border-zinc-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-white/10 dark:text-white">
            Next
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="dx-backdrop fixed inset-0 bg-black/60" onClick={() => !busy && setOpen(null)} />
          <form onSubmit={submit} className="dx-sheet relative z-50 w-full rounded-t-3xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-[#141417] sm:max-w-md sm:rounded-3xl">
            <button type="button" onClick={() => setOpen(null)} className="absolute right-5 top-5 text-zinc-400" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{open.mode === 'assign' ? 'Credit a user' : 'Ignore this transfer'}</h3>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {naira(open.row.amount)} from {open.row.sender_name || 'an unknown sender'}
              {open.row.narration ? ` — "${open.row.narration}"` : ''}
            </p>

            {open.mode === 'assign' ? (
              <>
                <label className="mt-5 block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Username</span>
                  <input
                    autoFocus
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. janedoe"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                  />
                </label>
                <p className="mt-3 text-[11px] text-zinc-500 dark:text-zinc-400">The user's wallet is credited {naira(open.row.amount)} straight away. This can't be undone here.</p>
              </>
            ) : (
              <label className="mt-5 block">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Note (optional)</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. refunded by Bachs support"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
                />
              </label>
            )}

            {sheetErr && <p className="mt-3 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">{sheetErr}</p>}

            <button type="submit" disabled={busy} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-50 dark:bg-brand dark:text-white">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {open.mode === 'assign' ? `Credit ${naira(open.row.amount)}` : 'Mark as ignored'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default BankTransfers;
