import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supportService } from '../../services/api';
import { Search, RefreshCw, X, Send, Loader2, AlertCircle, Inbox, MessageSquareText, CheckCircle2, Clock, LifeBuoy, RotateCcw, Lock } from 'lucide-react';

/* Admin → Support Tickets: read and reply to user tickets */

type Status = '' | 'open' | 'answered' | 'closed';

interface Msg {
  id: number;
  sender: 'user' | 'support';
  author: string;
  body: string;
  createdAt: string;
}
interface Ticket {
  id: number;
  ref: string;
  subject: string;
  category: string;
  priority: string;
  orderRef: string | null;
  status: 'open' | 'answered' | 'closed';
  createdAt: string;
  updatedAt: string;
  username: string;
  email?: string;
  messages: number | Msg[];
}

const FILTERS: { id: Status; label: string }[] = [
  { id: '', label: 'All' },
  { id: 'open', label: 'Waiting for us' },
  { id: 'answered', label: 'Replied' },
  { id: 'closed', label: 'Closed' },
];

const STATUS_STYLE: Record<Ticket['status'], string> = {
  open: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  answered: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  closed: 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400',
};
const STATUS_LABEL: Record<Ticket['status'], string> = { open: 'Waiting', answered: 'Replied', closed: 'Closed' };

const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const errText = (e: any, f: string) => e?.response?.data?.error || e?.message || f;
const card = 'rounded-2xl border border-slate-200 bg-white dark:border-white/[0.07] dark:bg-[#111113]';

export const SupportTickets: React.FC = () => {
  const [status, setStatus] = useState<Status>('open');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ tickets: Ticket[]; total: number; stats: Record<string, number> }>({ tickets: [], total: 0, stats: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Ticket | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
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
      const res = await supportService.adminList({ status: status || undefined, search: debounced || undefined, page });
      setData({ tickets: res.data?.tickets || [], total: res.data?.total || 0, stats: res.data?.stats || {} });
    } catch (e: any) {
      setError(errText(e, 'Could not load tickets.'));
    } finally {
      setLoading(false);
    }
  }, [status, debounced, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!openId) return setDetail(null);
    setDetail(null);
    setReply('');
    supportService
      .adminTicket(openId)
      .then((res) => setDetail(res.data?.ticket))
      .catch((e) => setToast({ tone: 'err', text: errText(e, 'Could not open the ticket.') }));
  }, [openId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const act = async (action: 'reply' | 'close' | 'reopen') => {
    if (!detail) return;
    if (action === 'reply' && reply.trim().length < 2) return;
    setBusy(action);
    try {
      const res = await supportService.adminAction(detail.id, action, action === 'reply' ? reply : undefined);
      setDetail(res.data?.ticket);
      if (action === 'reply') setReply('');
      setToast({ tone: 'ok', text: res.data?.message || 'Done.' });
      load();
    } catch (e: any) {
      setToast({ tone: 'err', text: errText(e, 'Action failed.') });
    } finally {
      setBusy(null);
    }
  };

  const pages = Math.max(1, Math.ceil(data.total / 30));
  const msgs = detail && Array.isArray(detail.messages) ? detail.messages : [];

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { k: 'open', label: 'Waiting for us', icon: Clock },
          { k: 'answered', label: 'Replied', icon: MessageSquareText },
          { k: 'closed', label: 'Closed', icon: CheckCircle2 },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.k} type="button" onClick={() => setStatus(s.k as Status)} className={`${card} p-4 text-left`}>
              <Icon className="h-4 w-4 text-slate-400" />
              <p className="mt-2 text-2xl font-extrabold tabular-nums">{data.stats[s.k] ?? 0}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className={`${card} flex flex-col gap-3 p-3 sm:flex-row sm:items-center`}>
        <div className="flex gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatus(f.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${
                status === f.id ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, subject, username, email, order…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-900 dark:border-white/10 dark:bg-white/[0.03] dark:focus:border-brand"
          />
        </label>
        <button type="button" onClick={load} aria-label="Refresh" className="rounded-xl border border-slate-200 p-2.5 dark:border-white/10">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* List */}
      <div className={`${card} overflow-hidden`}>
        {error ? (
          <p className="flex items-center gap-2 p-5 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        ) : loading && data.tickets.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="block h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
            ))}
          </div>
        ) : data.tickets.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center text-sm text-slate-500">
            <Inbox className="mb-2 h-6 w-6" /> No tickets here.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {data.tickets.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setOpenId(t.id)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      {t.priority === 'high' && <span className="rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">URGENT</span>}
                      <span className="truncate text-sm font-semibold">{t.subject}</span>
                    </span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {t.ref} · @{t.username} · {t.category}
                      {t.orderRef ? ` · ${t.orderRef}` : ''} · {when(t.updatedAt)} · {typeof t.messages === 'number' ? t.messages : 0} msgs
                    </span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[t.status]}`}>{STATUS_LABEL[t.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-40 dark:border-white/10">
            Previous
          </button>
          <span className="text-slate-500">
            Page {page} of {pages}
          </span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-40 dark:border-white/10">
            Next
          </button>
        </div>
      )}

      {/* Detail */}
      {openId && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => !busy && setOpenId(null)} />
          <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#111113] sm:rounded-3xl">
            <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-white/[0.06]">
              {detail ? (
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {detail.ref} · {detail.category} · {detail.priority}
                  </p>
                  <h3 className="truncate font-bold">{detail.subject}</h3>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    @{detail.username}
                    {detail.email ? ` · ${detail.email}` : ''}
                    {detail.orderRef ? (
                      <>
                        {' · '}
                        <Link to={`/admin/orders`} className="font-semibold underline">
                          {detail.orderRef}
                        </Link>
                      </>
                    ) : null}
                  </p>
                </div>
              ) : (
                <span className="h-10 flex-1 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
              )}
              {detail && <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[detail.status]}`}>{STATUS_LABEL[detail.status]}</span>}
              <button type="button" onClick={() => setOpenId(null)} aria-label="Close" className="rounded-full p-1.5 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-5 dark:bg-white/[0.015]">
              {!detail && <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-slate-400" />}
              {msgs.map((m) => {
                const staff = m.sender === 'support';
                return (
                  <div key={m.id} className={`flex ${staff ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                        staff ? 'rounded-br-md bg-brand text-white dark:bg-brand dark:text-white' : 'rounded-bl-md border border-slate-200 bg-white dark:border-white/10 dark:bg-[#18181b]'
                      }`}
                    >
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-bold">
                        {staff ? <LifeBuoy className="h-3 w-3" /> : null} {staff ? 'Support' : `@${m.author}`}
                      </p>
                      <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                      <p className={`mt-1.5 text-[10px] ${staff ? 'opacity-60' : 'text-slate-400'}`}>{when(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {detail && (
              <div className="space-y-3 border-t border-slate-100 p-5 dark:border-white/[0.06]">
                {detail.status !== 'closed' && (
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    maxLength={5000}
                    placeholder="Write a reply to the user… (they also get it by email)"
                    className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-slate-900 dark:border-white/10 dark:bg-white/[0.03] dark:focus:border-brand"
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {detail.status === 'closed' ? (
                    <button type="button" onClick={() => act('reopen')} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold dark:border-white/10">
                      {busy === 'reopen' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Reopen
                    </button>
                  ) : (
                    <button type="button" onClick={() => act('close')} disabled={!!busy} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold dark:border-white/10">
                      {busy === 'close' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Close ticket
                    </button>
                  )}
                  {detail.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => act('reply')}
                      disabled={reply.trim().length < 2 || !!busy}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40 dark:bg-brand dark:text-white"
                    >
                      {busy === 'reply' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send reply
                    </button>
                  )}
                </div>
              </div>
            )}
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

export default SupportTickets;
