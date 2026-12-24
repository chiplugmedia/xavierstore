import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Cpu, Loader2, Mail, Minus, Plus, PlaneTakeoff, Share2, ShieldCheck, Smartphone, Wallet, Zap } from 'lucide-react';
import { catalogService, dashboardService, guestService, photoUrl } from '../../services/api';
import { useSiteName } from '../../components/brand/BrandLogo';

/**
 * Dashboard → eSIM and Flight Tickets: products listed by the admin (Admin → Gifts, Flights & eSIM).
 *  /dashboard/<esim|flights>      products + the user's orders
 *  /dashboard/<esim|flights>/:id  product page: image, details, the admin's order form, total, Buy now (wallet)
 * A paid order shows Pending until an admin approves it; approving emails the user the eSIM / ticket
 * (flights come with a PDF), and the order then shows Delivered with the address it went to.
 */

type StoreKind = 'esim' | 'flights';
const STORES: Record<
  StoreKind,
  { title: string; icon: React.ElementType; base: string; plural: string; crumb: string; intro: string; ordersTitle: string; listTitle: string; badge: string; check: string; empty: string; gone: string }
> = {
  esim: {
    title: 'eSIM',
    icon: Cpu,
    base: '/dashboard/esim',
    plural: 'eSIMs',
    crumb: 'eSIMs',
    intro: 'Pick an eSIM, fill in your details and pay from your wallet. Once our team approves it, your eSIM is sent to your email.',
    ordersTitle: 'My eSIM orders',
    listTitle: 'Choose an eSIM',
    badge: 'Delivered to your email',
    check: 'Make sure your phone supports eSIM before you buy',
    empty: 'No eSIMs are available right now. Please check back later.',
    gone: 'This eSIM is no longer available.',
  },
  flights: {
    title: 'Flight Tickets',
    icon: PlaneTakeoff,
    base: '/dashboard/flights',
    plural: 'flights',
    crumb: 'Flights',
    intro: 'Choose a flight, fill in the passenger details and pay from your wallet. Once our team approves it, your ticket (PDF) is sent to your email.',
    ordersTitle: 'My flight bookings',
    listTitle: 'Choose a flight',
    badge: 'Ticket sent by email',
    check: 'Enter names exactly as they appear on the passenger’s ID',
    empty: 'No flights are available right now. Please check back later.',
    gone: 'This flight is no longer available.',
  },
};

type Field = { label: string; type: 'text' | 'email' | 'number' | 'tel'; required: boolean };
type Product = {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  category: string;
  delivery: string;
  imageUrl: string;
  price: number;
  fields: Field[];
};
type Order = {
  id: number;
  ref: string;
  itemName: string;
  quantity: number;
  charge: number;
  details: { fields?: { label: string; value: string }[] };
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  note: string;
  refunded: boolean;
  createdAt: string;
  deliveredTo?: string;
  deliveredAt?: string | null;
  deliveryFile?: string;
};
type Msg = { tone: 'ok' | 'err'; text: string } | null;

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const niceDate = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const fieldCls =
  'w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3.5 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-white/10 dark:bg-white/[0.03] dark:text-white';

const STATUS: Record<Order['status'], { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  processing: { label: 'In progress', cls: 'bg-brand/10 text-brand dark:text-brand-300' },
  completed: { label: 'Delivered', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cancelled: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
};

const Note: React.FC<{ msg: Msg }> = ({ msg }) =>
  msg ? (
    <div
      className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${
        msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
      }`}
    >
      {msg.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{msg.text}</span>
    </div>
  ) : null;

const inputType = (t: Field['type']) => (t === 'email' ? 'email' : t === 'tel' ? 'tel' : 'text');
const inputMode = (t: Field['type']) => (t === 'number' ? 'numeric' : t === 'tel' ? 'tel' : t === 'email' ? 'email' : undefined);

/* ------------------------------ product page ------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ProductView: React.FC<{ kind: StoreKind; p: Product; balance: number | null; onBought: (text: string) => void; guest?: boolean }> = ({
  kind,
  p,
  balance,
  onBought,
  guest = false,
}) => {
  const site = useSiteName();
  const C = STORES[kind];
  const Icon = C.icon;
  const [values, setValues] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [shared, setShared] = useState(false);
  const [email, setEmail] = useState('');

  const total = p.price * qty;
  const short = !guest && balance !== null && balance + 1e-9 < total;
  const missing = p.fields.some((f) => f.required && !(values[f.label] || '').trim()) || (guest && !EMAIL_RE.test(email.trim()));
  // guests: the email they give is also used for the product's own Email field when that is still empty
  const emailField = p.fields.find((f) => f.type === 'email');
  const setGuestEmail = (v: string) => {
    if (emailField && (values[emailField.label] || '') === email) setValues((cur) => ({ ...cur, [emailField.label]: v }));
    setEmail(v);
  };

  const buy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (guest) {
        // no account: pay by card on the secure payment page, then come back to the order page
        const r = await guestService.checkout({ service: kind === 'esim' ? 'esim' : 'flight', email: email.trim(), itemId: p.id, quantity: qty, details: { values } });
        const url = r.data?.checkoutUrl;
        if (!url) throw new Error('The payment page could not be opened. Please try again.');
        window.location.href = url;
        return;
      }
      const r = await catalogService.order(kind, { itemId: p.id, quantity: qty, details: { values } });
      onBought(r.data?.message || 'Order placed.');
    } catch (err) {
      setMsg({ tone: 'err', text: errText(err, 'Could not place the order.') });
    }
    setBusy(false);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 1800);
      }
    } catch {
      /* closed the share sheet */
    }
  };

  const facts: [string, string][] = [
    ['Category', p.category || C.title],
    ['Delivery', p.delivery || 'Within 24 hours'],
    ['Sold By', site],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      {/* image + facts */}
      <div className="space-y-3">
        <div className="relative flex aspect-[10/9] items-center justify-center overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-700 via-brand to-brand-400">
          <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-brand-300/30 blur-3xl" />
          <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-brand shadow-sm">{C.badge}</span>
          <div className="relative flex h-[58%] w-[58%] items-center justify-center overflow-hidden rounded-2xl bg-white shadow-2xl shadow-brand-800/40">
            {p.imageUrl ? <img src={photoUrl(p.imageUrl)} alt={p.name} className="h-full w-full object-contain p-3" /> : <Icon className="h-16 w-16 text-brand" />}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-brand-50 px-3.5 py-3 dark:bg-brand/10">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{k}</p>
              <p className="mt-1 truncate text-sm font-medium text-zinc-900 dark:text-white">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* details + order form */}
      <form onSubmit={buy} className="min-w-0">
        <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-brand">
          <ChevronRight className="h-3 w-3" /> {C.crumb} · {p.category || C.title}
        </p>
        <h1 className="mt-2 text-3xl font-black uppercase leading-tight tracking-tight text-zinc-900 dark:text-white sm:text-4xl">{p.name}</h1>
        {p.subtitle && <p className="mt-2 text-sm uppercase text-zinc-500 dark:text-zinc-400">{p.subtitle}</p>}
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Sold by <span className="font-semibold text-brand underline underline-offset-2">{site}</span>
        </p>
        {p.description && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{p.description}</p>}

        {guest && (
          <label className="mt-5 block">
            <span className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Your email <span className="text-rose-500">*</span>
            </span>
            <input
              className={fieldCls}
              type="email"
              inputMode="email"
              required
              maxLength={160}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setGuestEmail(e.target.value)}
            />
            <span className="mt-1 block text-[11px] text-zinc-500">No account needed. Your order link and your eSIM are sent to this email.</span>
          </label>
        )}

        {p.fields.length > 0 && (
          <div className="mt-5 space-y-4">
            {p.fields.map((f) => (
              <label key={f.label} className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  {f.label} {f.required && <span className="text-rose-500">*</span>}
                </span>
                <input
                  className={fieldCls}
                  type={inputType(f.type)}
                  inputMode={inputMode(f.type)}
                  required={f.required}
                  maxLength={200}
                  placeholder={`Enter ${f.label}`}
                  value={values[f.label] || ''}
                  onChange={(e) => setValues((v) => ({ ...v, [f.label]: e.target.value }))}
                />
              </label>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-4 border-y border-zinc-200 py-4 dark:border-white/10">
          <div>
            <p className="text-[11px] text-zinc-500">Total</p>
            <p className="text-2xl font-medium tabular-nums text-zinc-900 dark:text-white sm:text-3xl">{naira(total)}</p>
          </div>
          <div className="flex items-center gap-1 rounded-2xl border border-zinc-200 p-1 dark:border-white/10">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Fewer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-50 text-zinc-700 disabled:opacity-40 dark:bg-white/5 dark:text-zinc-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-9 text-center text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} disabled={qty >= 20} aria-label="More" className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 disabled:opacity-40 dark:bg-white/10 dark:text-white">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {balance !== null && (
          <p className={`mt-3 flex items-center gap-1.5 text-xs ${short ? 'text-rose-600' : 'text-zinc-500'}`}>
            <Wallet className="h-3.5 w-3.5" /> Wallet balance: {naira(balance)}
            {short && (
              <Link to="/dashboard/deposit" className="ml-1 font-bold underline">
                Add funds
              </Link>
            )}
          </p>
        )}

        <div className="mt-4">
          <Note msg={msg} />
        </div>

        <div className="mt-4 grid grid-cols-[1.35fr_1fr] gap-3">
          <button
            type="submit"
            disabled={busy || short || missing}
            className="flex items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] disabled:bg-zinc-400 disabled:shadow-none dark:disabled:bg-zinc-700"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {guest ? `Pay ${naira(total)}` : 'Buy now'} <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={share} className="flex items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-white py-4 text-sm font-semibold text-brand active:scale-[0.98] dark:border-brand/40 dark:bg-transparent dark:text-brand-300">
            <Share2 className="h-4 w-4" /> {shared ? 'Link copied' : 'Share'}
          </button>
        </div>

        {guest && (
          <p className="mt-3 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Have an account?{' '}
            <Link to="/login" className="font-semibold text-brand underline">
              Log in
            </Link>{' '}
            to pay from your wallet and see all your orders.
          </p>
        )}

        <ul className="mt-5 space-y-2.5 rounded-2xl bg-brand-50 px-5 py-4 text-[13px] text-brand-800 dark:bg-brand/10 dark:text-brand-100 [&_svg]:text-brand dark:[&_svg]:text-brand-300">
          <li className="flex items-center gap-3">
            <Zap className="h-4 w-4 shrink-0" /> Shows as Pending until our team approves it, usually within a few hours
          </li>
          <li className="flex items-center gap-3">
            <Mail className="h-4 w-4 shrink-0" /> Delivered to your email once approved, refunded if we can’t deliver
          </li>
          <li className="flex items-center gap-3">
            {kind === 'esim' ? <Smartphone className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />} {C.check}
          </li>
        </ul>
      </form>
    </div>
  );
};

/* ------------------------------ page ------------------------------ */

const ProductStore: React.FC<{ kind: StoreKind; guest?: boolean }> = ({ kind, guest = false }) => {
  const C = STORES[kind];
  // guests shop on the public website (/shop/…), signed-in users in the dashboard
  const base = guest ? `/services/${kind}` : C.base;
  const Icon = C.icon;
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState<Product[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  // "eSIM ordered" comes back from the product page with the navigation
  const [msg, setMsg] = useState<Msg>(((location.state as any)?.msg as Msg) || null);
  const [openOrder, setOpenOrder] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      if (guest) {
        const r = await guestService.catalog(kind === 'esim' ? 'esim' : 'flight');
        setItems(r.data?.items || []);
        return;
      }
      const [r, st] = await Promise.all([catalogService.get(kind), dashboardService.getStats().catch(() => null)]);
      // the API puts its fields at the top level: { success, items, orders }
      const d = r.data?.items ? r.data : r.data?.data || {};
      setItems(d.items || []);
      setOrders(d.orders || []);
      const s = st?.data?.data || st?.data;
      if (s?.availableBalance !== undefined) setBalance(Number(s.availableBalance || 0));
    } catch (e) {
      setItems([]);
      setMsg({ tone: 'err', text: errText(e, `Could not load ${C.plural}.`) });
    }
  }, [kind, C.plural, guest]);

  useEffect(() => {
    load();
  }, [load]);

  const product = useMemo(() => (id && items ? items.find((x) => String(x.id) === id) || null : null), [id, items]);

  if (id) {
    return (
      <div className="px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        <Link to={base} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
          <ChevronLeft className="h-4 w-4" /> All {C.plural}
        </Link>
        {items === null ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : !product ? (
          <div className={`${card} py-12 text-center text-sm text-zinc-500`}>{C.gone}</div>
        ) : (
          <ProductView
            guest={guest}
            kind={kind}
            key={product.id}
            p={product}
            balance={balance}
            onBought={(text) => {
              setMsg({ tone: 'ok', text });
              navigate(base, { state: { msg: { tone: 'ok', text } } });
              window.scrollTo({ top: 0, behavior: 'smooth' });
              load();
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand to-brand-400 p-6 text-white shadow-lg shadow-brand/20 sm:p-8">
        <span className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <span className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-brand-300/30 blur-3xl" />
        <h1 className="relative flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Icon className="h-5 w-5" />
          </span>
          {C.title}
        </h1>
        <p className="relative mt-2 max-w-xl text-sm text-white/85">
          {guest ? 'Pick an eSIM, enter your email and pay by card. No account needed: once our team approves it, your eSIM is sent to your email.' : C.intro}
        </p>
      </div>

      <Note msg={msg} />

      {orders.length > 0 && (
        <div className={card}>
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">{C.ordersTitle}</h2>
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {orders.map((o) => {
              const s = STATUS[o.status] || STATUS.pending;
              const open = openOrder === o.id;
              return (
                <div key={o.id} className="py-3">
                  <button type="button" onClick={() => setOpenOrder(open ? null : o.id)} className="flex w-full items-center gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                        {o.itemName}
                        {o.quantity > 1 ? ` × ${o.quantity}` : ''}
                      </span>
                      <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {o.ref} · {naira(o.charge)} · {niceDate(o.createdAt)}
                      </span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${s.cls}`}>{s.label}</span>
                  </button>
                  {open && (
                    <div className="mt-3 space-y-1.5 rounded-2xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.03]">
                      {(o.details?.fields || []).map((f) => (
                        <div key={f.label} className="flex gap-3">
                          <span className="w-24 shrink-0 text-zinc-500">{f.label}</span>
                          <span className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">{f.value}</span>
                        </div>
                      ))}
                      {o.note && (
                        <div className="mt-2 rounded-xl bg-brand/10 px-3 py-2 text-brand">
                          <span className="font-bold">Update: </span>
                          {o.note}
                        </div>
                      )}
                      {o.status === 'pending' && <p className="text-xs text-amber-600 dark:text-amber-400">Pending: waiting for our team to approve it. You’ll get an email once it’s delivered.</p>}
                      {o.deliveredTo && (
                        <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                          <Mail className="h-3.5 w-3.5" /> Sent to {o.deliveredTo}
                          {o.deliveredAt ? ` on ${niceDate(o.deliveredAt)}` : ''}
                          {o.deliveryFile ? ` with ${o.deliveryFile}` : ''}
                        </p>
                      )}
                      {o.refunded && <p className="text-xs text-zinc-500">{naira(o.charge)} was returned to your wallet.</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={card}>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">{C.listTitle}</h2>
        {items === null ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Icon className="h-7 w-7" />
            </span>
            <p className="mt-3 max-w-xs text-sm text-zinc-500">{C.empty}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((p) => (
              <Link key={p.id} to={`${base}/${p.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-lg hover:shadow-brand/10 dark:border-white/10">
                <span className="flex aspect-square items-center justify-center bg-gradient-to-br from-brand-600 via-brand to-brand-300 p-5">
                  <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-white shadow-lg">
                    {p.imageUrl ? (
                      <img src={photoUrl(p.imageUrl)} alt="" loading="lazy" className="h-full w-full object-contain p-2 transition group-hover:scale-105" />
                    ) : (
                      <Icon className="h-10 w-10 text-brand/60" />
                    )}
                  </span>
                </span>
                <span className="flex flex-1 flex-col p-3">
                  <span className="line-clamp-2 text-sm font-bold uppercase text-zinc-900 dark:text-white">{p.name}</span>
                  {p.subtitle && <span className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{p.subtitle}</span>}
                  <span className="mt-auto pt-2 text-base font-black text-brand dark:text-brand-300">{naira(p.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const EsimStore: React.FC = () => <ProductStore kind="esim" />;
/** Public website: buy an eSIM without an account (email + card) */
export const GuestEsimStore: React.FC = () => (
  <div className="mx-auto max-w-7xl pt-20 sm:pt-24">
    <ProductStore kind="esim" guest />
  </div>
);
/** Public Services page (/services/esim): the same shop, no account needed */
export const GuestEsimShop: React.FC = () => <ProductStore kind="esim" guest />;
export const FlightStore: React.FC = () => <ProductStore kind="flights" />;
export default EsimStore;
