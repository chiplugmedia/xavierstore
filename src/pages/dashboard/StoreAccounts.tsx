import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  KeyRound,
  Layers,
  Loader2,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { dashboardService, storeAccountsService } from '../../services/api';
import { PlatformIcon, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';
import { InsufficientFundsModal, isInsufficientError } from '../../components/dashboard/ServiceKit';

/**
 * Dashboard → Store Accounts: social media accounts the admin stocks himself.
 * (Buy Account is the third-party supplier's catalogue.) Pay from the wallet; the login details are shown at once.
 */

type Product = { id: number; platform: string; name: string; category: string; description: string; price: number; stock: number };
type Order = {
  id: number;
  ref: string;
  productName: string;
  platform: string;
  quantity: number;
  charge: number;
  status: 'completed' | 'refunded';
  refundAmount: number;
  note: string;
  createdAt: string;
  credentials: string[];
};

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const platformName = (id: string) => (isBrand(id) ? SOCIAL_BRANDS[id].name : 'Other');
const niceDate = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};
const card = 'rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-white/5 dark:bg-[#111113]';

/** One account's login details, with a copy button */
const Credential: React.FC<{ text: string; index: number }> = ({ text, index }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
      <span className="mt-0.5 shrink-0 rounded-md bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold text-brand">#{index + 1}</span>
      <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs text-zinc-900 dark:text-zinc-100">{text || 'Details unavailable: contact support.'}</pre>
      <button type="button" onClick={copy} aria-label="Copy" className="shrink-0 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-white/10">
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
};

/** Buy sheet: quantity + pay from the wallet */
const BuySheet: React.FC<{ p: Product; balance: number | null; onClose: () => void; onBought: (o: Order) => void }> = ({ p, balance, onClose, onBought }) => {
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [nsf, setNsf] = useState(false);
  const max = Math.min(20, p.stock);
  const total = p.price * qty;
  const short = balance !== null && balance + 1e-9 < total;

  const buy = async () => {
    setErr('');
    if (short) return setNsf(true);
    setBusy(true);
    try {
      const r = await storeAccountsService.buy(p.id, qty);
      const o = r.data?.order;
      if (!o) throw new Error('The purchase could not be confirmed. Check your orders.');
      onBought(o);
    } catch (e) {
      const m = errText(e, 'Could not complete the purchase.');
      if (isInsufficientError(m)) setNsf(true);
      else setErr(m);
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#111113] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3">
          <PlatformIcon id={p.platform} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-500">{platformName(p.platform)}{p.category ? ` · ${p.category}` : ''}</p>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">{p.name}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </div>
        {p.description && (
          <div className="mt-4 rounded-2xl bg-brand-50 p-3.5 dark:bg-brand/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand dark:text-brand-300">What you get</p>
            <p className="mt-1 whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-200">{p.description}</p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm text-zinc-600 dark:text-zinc-300">Quantity <span className="text-xs text-zinc-400">({p.stock} in stock)</span></span>
          <span className="flex items-center gap-1 rounded-xl border border-zinc-200 p-1 dark:border-white/10">
            <button type="button" aria-label="Less" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-bold">{qty}</span>
            <button type="button" aria-label="More" disabled={qty >= max} onClick={() => setQty((q) => q + 1)} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between border-t border-zinc-100 pt-4 dark:border-white/10">
          <span className="text-sm text-zinc-500">Total</span>
          <span className="text-2xl font-black text-zinc-900 dark:text-white">{naira(total)}</span>
        </div>
        {balance !== null && (
          <p className={`mt-1 flex items-center gap-1.5 text-xs ${short ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'}`}>
            <Wallet className="h-3.5 w-3.5" /> Wallet balance: {naira(balance)}
          </p>
        )}
        {err && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          </p>
        )}
        <button
          type="button"
          onClick={buy}
          disabled={busy}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Pay {naira(total)}
        </button>
        <p className="mt-2 text-center text-[11px] text-zinc-500">Delivered instantly: the login details appear right after payment.</p>
      </div>
      <InsufficientFundsModal open={nsf} onClose={() => setNsf(false)} balance={balance} total={total} />
    </div>
  );
};

export const StoreAccounts: React.FC = () => {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [platform, setPlatform] = useState('all');
  const [query, setQuery] = useState('');
  const [buying, setBuying] = useState<Product | null>(null);
  const [justBought, setJustBought] = useState<Order | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(async () => {
    setErr('');
    try {
      const [r, st] = await Promise.all([storeAccountsService.get(), dashboardService.getStats().catch(() => null)]);
      const d = r.data?.products ? r.data : r.data?.data || {};
      setProducts(d.products || []);
      setOrders(d.orders || []);
      const s = st?.data?.data || st?.data;
      if (s?.availableBalance !== undefined) setBalance(Number(s.availableBalance || 0));
    } catch (e) {
      setProducts([]);
      setErr(errText(e, 'Could not load the accounts.'));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const platforms = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products || []) m.set(p.platform, (m.get(p.platform) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (products || [])
      .filter((p) => platform === 'all' || p.platform === platform)
      .filter((p) => words.every((w) => `${p.name} ${p.category} ${platformName(p.platform)}`.toLowerCase().includes(w)))
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  }, [products, platform, query]);

  const onBought = (o: Order) => {
    setBuying(null);
    setJustBought(o);
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand to-brand-400 p-6 text-white shadow-lg shadow-brand/20 sm:p-8">
        <span className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <Store className="pointer-events-none absolute -bottom-6 right-4 h-36 w-36 text-white/10" />
        <h1 className="relative flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Store className="h-5 w-5" />
          </span>
          Store Accounts
        </h1>
        <p className="relative mt-2 max-w-xl text-sm text-white/85">
          Social media accounts from our own stock, checked by our team. Pay from your wallet and get the login details instantly.
        </p>
        <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/25"><ShieldCheck className="h-3.5 w-3.5" /> Checked by our team</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/25"><Zap className="h-3.5 w-3.5" /> Instant delivery</span>
          {balance !== null && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/25"><Wallet className="h-3.5 w-3.5" /> {naira(balance)}</span>}
        </div>
      </div>

      {/* just bought */}
      {justBought && (
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-zinc-900 dark:text-white">Purchase complete · {justBought.ref}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-300">
                {justBought.productName}
                {justBought.quantity > 1 ? ` × ${justBought.quantity}` : ''} · {naira(justBought.charge)}
              </p>
            </div>
            <button type="button" onClick={() => setJustBought(null)} aria-label="Dismiss" className="rounded-lg p-1 text-zinc-500 hover:bg-black/5 dark:hover:bg-white/5">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {justBought.credentials.map((c, i) => (
              <Credential key={i} text={c} index={i} />
            ))}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
            <KeyRound className="h-3.5 w-3.5" /> Change the password and recovery email right after you log in. These details stay in “My purchases” below.
          </p>
        </div>
      )}

      {err && (
        <p className="flex items-center gap-2 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          <button type="button" onClick={load} className="ml-auto inline-flex items-center gap-1 font-semibold underline">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </p>
      )}

      {/* filters */}
      {products !== null && products.length > 0 && (
        <div className="space-y-3">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {[['all', products.length] as [string, number], ...platforms].map(([id, n]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPlatform(id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition-colors ${
                  platform === id ? 'border-brand bg-brand text-white' : 'border-zinc-200 bg-white text-zinc-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200'
                }`}
              >
                {id === 'all' ? (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
                    <Layers className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <PlatformIcon id={id} size="sm" className="!h-7 !w-7 !rounded-full" />
                )}
                {id === 'all' ? 'All' : platformName(id)}
                <span className={`rounded-full px-1.5 text-[10px] ${platform === id ? 'bg-white/20' : 'bg-black/5 dark:bg-white/10'}`}>{n}</span>
              </button>
            ))}
          </div>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accounts…"
              className="h-12 w-full rounded-2xl border border-zinc-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
            />
          </label>
        </div>
      )}

      {/* products */}
      {products === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="h-48 animate-pulse rounded-3xl bg-zinc-100 dark:bg-white/5" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <Store className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-zinc-900 dark:text-white">No accounts in the store yet</h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">New accounts are added regularly. Please check back soon.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className={`${card} px-5 py-12 text-center text-sm text-zinc-500`}>Nothing matches your search.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => {
            const out = p.stock < 1;
            return (
              <article key={p.id} className={`${card} flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg ${out ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-3">
                  <PlatformIcon id={p.platform} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      {platformName(p.platform)}
                      {p.category ? ` · ${p.category}` : ''}
                    </p>
                    <h3 className="text-sm font-extrabold leading-snug text-zinc-900 dark:text-white">{p.name}</h3>
                  </div>
                </div>
                {p.description && <p className="mt-3 line-clamp-3 whitespace-pre-line text-xs text-zinc-600 dark:text-zinc-400">{p.description}</p>}
                <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                  <div>
                    <p className="text-xl font-black text-zinc-900 dark:text-white">{naira(p.price)}</p>
                    <p className={`text-xs font-semibold ${out ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {out ? 'Out of stock' : `${p.stock.toLocaleString()} in stock`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={out}
                    onClick={() => setBuying(p)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand/25 transition active:scale-95 disabled:bg-zinc-300 disabled:shadow-none dark:disabled:bg-white/10"
                  >
                    <PackageCheck className="h-4 w-4" /> Buy
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* my purchases */}
      {orders.length > 0 && (
        <div className={`${card} p-5`}>
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">My purchases</h2>
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {orders.map((o) => {
              const isOpen = open === o.id;
              return (
                <div key={o.id} className="py-3">
                  <button type="button" onClick={() => setOpen(isOpen ? null : o.id)} className="flex w-full items-center gap-3 text-left">
                    <PlatformIcon id={o.platform} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                        {o.productName}
                        {o.quantity > 1 ? ` × ${o.quantity}` : ''}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {o.ref} · {naira(o.charge)} · {niceDate(o.createdAt)}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        o.status === 'refunded' ? 'bg-zinc-500/10 text-zinc-500' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {o.status === 'refunded' ? 'Refunded' : 'Delivered'}
                    </span>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-zinc-400" /> : <ChevronDown className="h-4 w-4 text-zinc-400" />}
                  </button>
                  {isOpen && (
                    <div className="mt-3 space-y-2">
                      {o.credentials.map((c, i) => (
                        <Credential key={i} text={c} index={i} />
                      ))}
                      {o.status === 'refunded' && <p className="text-xs text-zinc-500">{naira(o.refundAmount)} was returned to your wallet.{o.note ? ` ${o.note}` : ''}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {buying && <BuySheet p={buying} balance={balance} onClose={() => setBuying(null)} onBought={onBought} />}
    </div>
  );
};

export default StoreAccounts;
