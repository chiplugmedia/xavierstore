import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import { Receipt, ArrowRight } from 'lucide-react';
import {
  Package,
  Smartphone,
  ShoppingBag,
  Rocket,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Undo2,
  TrendingUp,
  Wallet,
  X,
  Copy,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

type ProductFilter = '' | 'number' | 'log' | 'smm';

const PRODUCTS: { id: ProductFilter; label: string; icon: React.ElementType }[] = [
  { id: '', label: 'All orders', icon: Package },
  { id: 'number', label: 'Numbers', icon: Smartphone },
  { id: 'log', label: 'Accounts', icon: ShoppingBag },
  { id: 'smm', label: 'Boost', icon: Rocket },
];

const STATUS_OPTIONS = [
  ['all', 'All statuses'],
  ['review', 'Needs review'],
  ['open', 'In progress'],
  ['completed', 'Completed'],
  ['partial', 'Partial'],
  ['refunded', 'Refunded'],
  ['failed', 'Failed'],
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  processing: { label: 'Processing', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20' },
  waiting: { label: 'Waiting SMS', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20' },
  pending: { label: 'Pending', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20' },
  in_progress: { label: 'In progress', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20' },
  partial: { label: 'Partial', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/20' },
  refunded: { label: 'Refunded', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10' },
  failed: { label: 'Failed', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20' },
  review: { label: 'Needs review', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20' },
};

const OPEN = ['processing', 'waiting', 'pending', 'in_progress'];

const naira = (n: any) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const when = (d: any) => (d ? new Date(d).toLocaleString() : '—');
const refOf = (o: any) => `${o.product === 'smm' ? 'BST' : o.product === 'log' ? 'ACC' : 'NUM'}-${String(o.id).padStart(6, '0')}`;
const productIcon = (p: string) => (p === 'smm' ? Rocket : p === 'log' ? ShoppingBag : Smartphone);
const productName = (p: string) => (p === 'smm' ? 'Boost' : p === 'log' ? 'Account' : 'Number');
const parseCreds = (raw: any): string[] => {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [String(v)];
  } catch {
    return [String(raw)];
  }
};

const card = 'bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl shadow-sm';
const input =
  'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-brand';

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const b = STATUS_BADGE[status] || { label: status, cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10' };
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${b.cls}`}>{b.label}</span>;
};

const CopyBtn: React.FC<{ text: string }> = ({ text }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className="shrink-0 rounded-lg p-1 text-slate-400"
      aria-label="Copy"
    >
      {done ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
};

export const UsersOrders: React.FC = () => {
  const [product, setProduct] = useState<ProductFilter>('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>({ items: [], total: 0, pages: 1, stats: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [selected, setSelected] = useState<any | null>(null);
  const [confirm, setConfirm] = useState<null | 'refund' | 'complete'>(null);
  const [busy, setBusy] = useState(false);
  const [showCreds, setShowCreds] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getCodedfoneCatalog({ type: 'orders', product: product || undefined, status, search: debounced || undefined, page, limit: 25 });
      const d = res.data?.data || res.data;
      setData({ items: d.items || [], total: d.total || 0, pages: d.pages || 1, stats: d.stats || null });
      // keep the open detail panel in sync
      setSelected((cur: any) => (cur ? (d.items || []).find((o: any) => o.id === cur.id) || cur : cur));
    } catch (e: any) {
      setError(e.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [product, status, debounced, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [product, status, debounced]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const act = async (id: number, action: 'refreshOrder' | 'resolveOrder', resolution?: 'refund' | 'complete') => {
    setBusy(true);
    try {
      const res = await adminService.codedfoneAction({ action, id, resolution });
      setToast({ tone: 'ok', text: res.data?.message || 'Done.' });
      setConfirm(null);
      await load();
    } catch (e: any) {
      setToast({ tone: 'err', text: e.message || 'Action failed.' });
    } finally {
      setBusy(false);
    }
  };

  const openOrder = (o: any) => {
    setSelected(o);
    setConfirm(null);
    setShowCreds(false);
  };

  const st = data.stats;
  const statTiles = [
    { label: 'Total orders', value: st ? st.total.toLocaleString() : '—', icon: Package, onClick: () => setStatus('all') },
    { label: 'Needs review', value: st ? st.review.toLocaleString() : '—', icon: AlertTriangle, onClick: () => setStatus('review'), warn: !!st?.review },
    { label: 'In progress', value: st ? st.open.toLocaleString() : '—', icon: Clock, onClick: () => setStatus('open') },
    { label: 'Completed', value: st ? st.completed.toLocaleString() : '—', icon: CheckCircle2, onClick: () => setStatus('completed') },
    { label: 'Revenue', value: st ? naira(st.revenue) : '—', icon: Wallet },
    { label: 'Profit', value: st ? naira(st.profit) : '—', icon: TrendingUp },
  ];

  return (
    <div className="space-y-6 py-6">
      {/* Header */}
      <div className="flex flex-col gap-3 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">Users Orders</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every number, account and boost order placed by users, paid from their wallets.</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-transform active:scale-[0.97] disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 sm:px-6 lg:grid-cols-6 lg:px-8">
        {statTiles.map((t) => {
          const Icon = t.icon;
          const inner = (
            <>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                <Icon className={`h-3.5 w-3.5 ${t.warn ? 'text-amber-500' : ''}`} /> {t.label}
              </p>
              <p className={`mt-2 truncate text-lg font-extrabold tabular-nums sm:text-xl ${t.warn ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>{t.value}</p>
            </>
          );
          return t.onClick ? (
            <button key={t.label} type="button" onClick={t.onClick} className={`${card} p-4 text-left transition-transform active:scale-[0.98]`}>
              {inner}
            </button>
          ) : (
            <div key={t.label} className={`${card} p-4`}>
              {inner}
            </div>
          );
        })}
      </div>

      {/* Filters + table */}
      <div className="px-4 sm:px-6 lg:px-8">
        <div className={`${card} p-4 sm:p-6`}>
          <div className="mb-4 flex flex-wrap gap-2">
            {PRODUCTS.map((p) => {
              const Icon = p.icon;
              const on = product === p.id;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setProduct(p.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                    on ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {p.label}
                </button>
              );
            })}
            {/* bill payments have their own list (refund / complete actions live there) */}
            <Link
              to="/admin/bills"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 dark:bg-white/5 dark:text-slate-300"
            >
              <Receipt className="h-4 w-4" /> Bills <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className={`${input} pl-9`}
                placeholder="Search order ID, username, email, phone, link…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className={`${input} sm:w-48`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> <span className="flex-1">{error}</span>
              <button type="button" onClick={load} className="text-xs font-semibold underline">Retry</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-widest text-slate-500 dark:border-white/5 dark:text-slate-400">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Charged</th>
                  <th className="py-2 pr-3">Profit</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={loading ? 'opacity-50' : ''}>
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      {loading ? 'Loading orders…' : 'No orders match these filters.'}
                    </td>
                  </tr>
                )}
                {data.items.map((o: any) => {
                  const Icon = productIcon(o.product);
                  const kept = Number(o.charge) - Number(o.refund_amount || 0);
                  const done = o.status === 'completed' || o.status === 'partial';
                  return (
                    <tr key={o.id} className="border-b border-slate-100 dark:border-white/5">
                      <td className="py-3 pr-3">
                        <button type="button" onClick={() => openOrder(o)} className="flex items-center gap-2.5 text-left">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900/5 text-slate-900 dark:bg-white/10 dark:text-white">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span>
                            <span className="block font-mono text-xs font-bold text-slate-900 underline-offset-2 dark:text-white">{refOf(o)}</span>
                            <span className="block text-[10px] text-slate-400">{when(o.created_at)}</span>
                          </span>
                        </button>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{o.username || '—'}</p>
                        <p className="max-w-[160px] truncate text-[10px] text-slate-400">{o.email || ''}</p>
                      </td>
                      <td className="max-w-[280px] py-3 pr-3">
                        <p className="truncate font-semibold text-slate-900 dark:text-white" title={o.item_name}>{o.item_name}</p>
                        <p className="truncate text-[11px] text-slate-400" title={o.link || o.phone || ''}>
                          {o.phone ? `+${o.phone}` : o.link || `${productName(o.product)} · qty ${o.quantity}`}
                          {o.code ? ` · code ${o.code}` : ''}
                        </p>
                        {o.error && <p className="truncate text-[10px] text-rose-500" title={o.error}>{o.error}</p>}
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{naira(o.charge)}</span>
                        {Number(o.refund_amount) > 0 && <p className="text-[10px] text-slate-500">−{naira(o.refund_amount)} refunded</p>}
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        {done ? (
                          <span className={kept - Number(o.cost) >= 0 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'font-semibold text-rose-500'}>
                            {naira(kept - Number(o.cost))}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-3"><StatusBadge status={o.status} /></td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {OPEN.includes(o.status) && o.status !== 'processing' && (
                            <button type="button" disabled={busy} onClick={() => act(o.id, 'refreshOrder')} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200">
                              Check
                            </button>
                          )}
                          <button type="button" onClick={() => openOrder(o)} className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-white dark:bg-brand dark:text-white">
                            {o.status === 'review' || o.status === 'processing' ? 'Resolve' : 'View'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{Number(data.total).toLocaleString()} order(s)</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onClick={() => !busy && setSelected(null)}>
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#141417] sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">{refOf(selected)}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{productName(selected.product)} order · {when(selected.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.status} />
                <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1 text-slate-400" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {selected.status === 'review' && (
              <div className="mb-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  CodedFone did not give a clear answer for this order, so the user's money is on hold. Check the order on your CodedFone dashboard
                  {selected.provider_order_id ? ` (ID ${selected.provider_order_id})` : ''}, then refund it or mark it done.
                </span>
              </div>
            )}

            <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm dark:divide-white/5 dark:border-white/10">
              {[
                ['User', `${selected.username || '—'}${selected.email ? ` · ${selected.email}` : ''}`],
                ['Item', selected.item_name],
                selected.product !== 'number' ? ['Quantity', Number(selected.quantity).toLocaleString()] : null,
                selected.phone ? ['Phone', `+${selected.phone}`, true] : null,
                selected.code ? ['SMS code', selected.code, true] : null,
                selected.link ? ['Link', selected.link, true] : null,
                selected.product === 'smm' && selected.start_count !== null ? ['Start count', Number(selected.start_count).toLocaleString()] : null,
                selected.product === 'smm' && selected.remains !== null ? ['Remaining', Number(selected.remains).toLocaleString()] : null,
                ['Charged', naira(selected.charge)],
                Number(selected.refund_amount) > 0 ? ['Refunded', naira(selected.refund_amount)] : null,
                ['Provider cost', naira(selected.cost)],
                selected.provider_order_id ? ['CodedFone ID', String(selected.provider_order_id), true] : null,
                selected.expires_at && selected.product === 'number' ? ['Expires', when(selected.expires_at)] : null,
                ['Last update', when(selected.updated_at)],
                selected.error ? ['Error', selected.error] : null,
              ]
                .filter(Boolean)
                .map((row: any) => (
                  <div key={row[0]} className="flex items-start justify-between gap-4 px-4 py-2.5">
                    <dt className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">{row[0]}</dt>
                    <dd className={`flex min-w-0 items-center gap-1 text-right text-xs font-semibold ${row[0] === 'Error' ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>
                      {row[0] === 'Link' && /^https?:\/\//i.test(row[1]) ? (
                        <a href={row[1]} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 underline">
                          <span className="truncate">{row[1]}</span> <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="break-all">{row[1]}</span>
                      )}
                      {row[2] && <CopyBtn text={row[1]} />}
                    </dd>
                  </div>
                ))}
            </dl>

            {parseCreds(selected.credentials).length > 0 && (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Delivered credentials</p>
                  <button type="button" onClick={() => setShowCreds(!showCreds)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {showCreds ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {showCreds ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {parseCreds(selected.credentials).map((c, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:bg-white/5 dark:text-slate-200">
                      <span className="min-w-0 flex-1 break-all">{showCreds ? c : '•'.repeat(Math.min(24, c.length))}</span>
                      <CopyBtn text={c} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="mt-5 space-y-2">
              {confirm ? (
                <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {confirm === 'refund'
                      ? `Refund ${naira(Number(selected.charge) - Number(selected.refund_amount || 0))} to ${selected.username}'s wallet?`
                      : 'Mark this order as completed? The user will not be refunded.'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {confirm === 'refund' ? 'Only do this if CodedFone did not deliver the order.' : 'Only do this if CodedFone delivered the order.'}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" disabled={busy} onClick={() => setConfirm(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200">
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(selected.id, 'resolveOrder', confirm)}
                      className={`flex-1 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-50 ${confirm === 'refund' ? 'bg-rose-500' : 'bg-brand dark:bg-brand dark:text-white'}`}
                    >
                      {busy ? 'Working…' : confirm === 'refund' ? 'Yes, refund' : 'Yes, mark done'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {(selected.status === 'review' || selected.status === 'processing') && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setConfirm('refund')} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-500 py-2.5 text-sm font-bold text-white">
                        <Undo2 className="h-4 w-4" /> Refund user
                      </button>
                      <button type="button" onClick={() => setConfirm('complete')} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-bold text-white dark:bg-brand dark:text-white">
                        <CheckCircle2 className="h-4 w-4" /> Mark done
                      </button>
                    </div>
                  )}
                  {OPEN.includes(selected.status) && selected.status !== 'processing' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(selected.id, 'refreshOrder')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
                    >
                      <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} /> Check status with CodedFone
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2">
          <div className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.tone === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {toast.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {toast.text}
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersOrders;
