import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Gift, Loader2, Minus, PlaneTakeoff, Plus, Search, Wallet, X } from 'lucide-react';
import { catalogService, dashboardService, photoUrl, type CatalogKind } from '../../services/api';

/**
 * Dashboard → Sending of Gifts / Flight Tickets
 * Pick an item from the admin's catalogue, fill in the recipient or trip, pay from the wallet.
 * Admins fulfil the order and update its status (with a note such as a ticket number).
 */

type Item = {
  id: number;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  from: string;
  to: string;
  trip: 'one_way' | 'return';
  price: number;
};
type Order = {
  id: number;
  ref: string;
  itemName: string;
  quantity: number;
  charge: number;
  details: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  note: string;
  refunded: boolean;
  createdAt: string;
};
type Msg = { tone: 'ok' | 'err'; text: string } | null;

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const niceDate = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const sub = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-500';
const payBtn = 'mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-black text-white active:scale-[0.98] disabled:opacity-40';

const STATUS: Record<Order['status'], { label: string; cls: string }> = {
  pending: { label: 'Received', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  processing: { label: 'In progress', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  completed: { label: 'Completed', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cancelled: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
};

const CONFIG = {
  gifts: {
    title: 'Sending of Gifts',
    icon: Gift,
    intro: 'Surprise someone you love. Choose a gift, tell us who it’s for and add a message. Pay from your wallet and we deliver it to their door.',
    listTitle: 'Choose a gift for your loved one',
    ordersTitle: 'My gifts',
    empty: 'No gifts are available right now. Please check back soon.',
    search: 'Search gifts',
    buy: 'Send this gift',
  },
  flights: {
    title: 'Flight Tickets',
    icon: PlaneTakeoff,
    intro: 'Book local and international flights. Pick a route, choose your dates, add the passengers and pay from your wallet.',
    listTitle: 'Available flights',
    ordersTitle: 'My bookings',
    empty: 'No flights are available right now. Please check back soon.',
    search: 'Search city or airline',
    buy: 'Book this flight',
  },
} as const;

const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({ label, children, hint }) => (
  <label className="block">
    <span className={sub}>{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] text-zinc-500">{hint}</span>}
  </label>
);

const Note: React.FC<{ msg: Msg }> = ({ msg }) =>
  msg ? (
    <div
      className={`flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm ${
        msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
      }`}
    >
      {msg.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{msg.text}</span>
    </div>
  ) : null;

/* ------------------------------ order form ------------------------------ */

const emptyGift = { recipientName: '', recipientPhone: '', address: '', city: '', deliveryDate: '', message: '', senderName: '' };
const emptyFlight = { departDate: '', returnDate: '', contactPhone: '', contactEmail: '', note: '' };

const OrderSheet: React.FC<{
  kind: CatalogKind;
  item: Item;
  balance: number | null;
  onClose: () => void;
  onDone: (msg: string) => void;
}> = ({ kind, item, balance, onClose, onDone }) => {
  const isGift = kind === 'gifts';
  const [qty, setQty] = useState(1);
  const [gift, setGift] = useState(emptyGift);
  const [flight, setFlight] = useState(emptyFlight);
  const [passengers, setPassengers] = useState<string[]>(['']);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const max = isGift ? 20 : 9;
  const total = item.price * qty;
  const short = balance !== null && balance + 1e-9 < total;

  const setCount = (n: number) => {
    const q = Math.min(Math.max(n, 1), max);
    setQty(q);
    if (!isGift) setPassengers((p) => Array.from({ length: q }, (_, i) => p[i] || ''));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const details = isGift ? gift : { ...flight, passengers };
      const r = await catalogService.order(kind, { itemId: item.id, quantity: qty, details });
      onDone(r.data?.message || 'Order placed.');
    } catch (err) {
      setMsg({ tone: 'err', text: errText(err, 'Could not place the order.') });
    } finally {
      setBusy(false);
    }
  };

  const g = (k: keyof typeof emptyGift) => ({
    value: gift[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setGift((s) => ({ ...s, [k]: e.target.value })),
  });
  const f = (k: keyof typeof emptyFlight) => ({
    value: flight[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFlight((s) => ({ ...s, [k]: e.target.value })),
  });

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#111113] sm:rounded-3xl"
      >
        {isGift && item.imageUrl && (
          <div className="-mx-5 -mt-5 mb-4 aspect-[16/10] overflow-hidden rounded-t-3xl bg-brand/5">
            <img src={photoUrl(item.imageUrl)} alt={item.name} className="h-full w-full object-cover" />
          </div>
        )}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-brand">{isGift ? 'Send to a loved one' : 'Book a flight'}</p>
            <h3 className="mt-0.5 text-lg font-black text-zinc-900 dark:text-white">
              {isGift ? item.name : `${item.from} → ${item.to}`}
            </h3>
            <p className="text-xs text-zinc-500">
              {isGift
                ? item.category || 'Gift'
                : `${item.name}${item.category ? ` · ${item.category}` : ''} · ${item.trip === 'return' ? 'Return' : 'One way'}`}
              {' · '}
              {naira(item.price)}
              {isGift ? '' : ' per passenger'}
            </p>
            {isGift && item.description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{item.description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-white/[0.03]">
            <span className="text-sm font-bold text-zinc-700 dark:text-zinc-300">{isGift ? 'Quantity' : 'Passengers'}</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setCount(qty - 1)} disabled={qty <= 1} aria-label="Fewer" className="rounded-lg border border-zinc-200 p-1.5 disabled:opacity-30 dark:border-white/10">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-base font-black text-zinc-900 dark:text-white">{qty}</span>
              <button type="button" onClick={() => setCount(qty + 1)} disabled={qty >= max} aria-label="More" className="rounded-lg border border-zinc-200 p-1.5 disabled:opacity-30 dark:border-white/10">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {isGift ? (
            <>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Who is it for?</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Their name">
                  <input className={input} required maxLength={100} {...g('recipientName')} />
                </Field>
                <Field label="Their phone">
                  <input className={input} required type="tel" inputMode="tel" maxLength={20} placeholder="080…" {...g('recipientPhone')} />
                </Field>
              </div>
              <Field label="Delivery address">
                <input className={input} required maxLength={300} placeholder="House number, street, area" {...g('address')} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="City">
                  <input className={input} required maxLength={80} {...g('city')} />
                </Field>
                <Field label="Delivery date (optional)">
                  <input className={input} type="date" min={todayStr()} {...g('deliveryDate')} />
                </Field>
              </div>
              <Field label="Message on the card (optional)">
                <textarea className={`${input} min-h-[80px] resize-y`} maxLength={300} placeholder="Happy birthday, my love ❤️" {...g('message')} />
              </Field>
              <Field label="From (optional)" hint="Leave empty to send it anonymously.">
                <input className={input} maxLength={100} placeholder="Your name, as it should appear on the card" {...g('senderName')} />
              </Field>
            </>
          ) : (
            <>
              <div className={`grid gap-4 ${item.trip === 'return' ? 'sm:grid-cols-2' : ''}`}>
                <Field label="Departure date">
                  <input className={input} required type="date" min={todayStr()} {...f('departDate')} />
                </Field>
                {item.trip === 'return' && (
                  <Field label="Return date">
                    <input className={input} required type="date" min={flight.departDate || todayStr()} {...f('returnDate')} />
                  </Field>
                )}
              </div>
              <div className="space-y-2">
                <span className={sub}>Passenger names (as on their ID)</span>
                {passengers.map((p, i) => (
                  <input
                    key={i}
                    className={input}
                    required
                    maxLength={100}
                    placeholder={`Passenger ${i + 1} full name`}
                    value={p}
                    onChange={(e) => setPassengers((s) => s.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact phone">
                  <input className={input} required type="tel" inputMode="tel" maxLength={20} {...f('contactPhone')} />
                </Field>
                <Field label="Email for the ticket">
                  <input className={input} required type="email" maxLength={120} {...f('contactEmail')} />
                </Field>
              </div>
              <Field label="Anything we should know? (optional)">
                <textarea className={`${input} min-h-[70px] resize-y`} maxLength={300} placeholder="Preferred time, seat or meal" {...f('note')} />
              </Field>
            </>
          )}

          <div className="rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">
                {naira(item.price)} × {qty}
              </span>
              <span className="text-lg font-black text-zinc-900 dark:text-white">{naira(total)}</span>
            </div>
            {balance !== null && (
              <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5" /> Wallet balance
                </span>
                <span className={short ? 'font-bold text-rose-600' : ''}>{naira(balance)}</span>
              </div>
            )}
          </div>

          {short && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-3.5 py-3 text-sm text-amber-700 dark:text-amber-400">
              <span>Your wallet is short of {naira(total - (balance || 0))}.</span>
              <Link to="/dashboard/deposit" className="shrink-0 font-bold underline">
                Add funds
              </Link>
            </div>
          )}
          <Note msg={msg} />
        </div>

        <button type="submit" disabled={busy || short} className={payBtn}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Pay {naira(total)} from wallet
        </button>
        <p className="mt-2 text-center text-[11px] text-zinc-500">If we can’t complete your order, the full amount goes back to your wallet.</p>
      </form>
    </div>
  );
};

/* ------------------------------ order details ------------------------------ */

const OrderLine: React.FC<{ kind: CatalogKind; o: Order }> = ({ kind, o }) => {
  const [open, setOpen] = useState(false);
  const s = STATUS[o.status] || STATUS.pending;
  const d = o.details || {};
  const Icon = kind === 'gifts' ? Gift : PlaneTakeoff;
  const rows: [string, string][] =
    kind === 'gifts'
      ? [
          ['Recipient', `${d.recipientName || ''} · ${d.recipientPhone || ''}`],
          ['Address', `${d.address || ''}${d.city ? `, ${d.city}` : ''}`],
          ...(d.deliveryDate ? [['Delivery date', niceDate(d.deliveryDate)] as [string, string]] : []),
          ...(d.message ? [['Message', d.message] as [string, string]] : []),
          ['From', d.senderName || 'Anonymous'],
        ]
      : [
          ['Departure', d.departDate ? niceDate(d.departDate) : ''],
          ...(d.returnDate ? [['Return', niceDate(d.returnDate)] as [string, string]] : []),
          ['Passengers', (d.passengers || []).join(', ')],
          ['Contact', `${d.contactPhone || ''} · ${d.contactEmail || ''}`],
        ];
  return (
    <div className="py-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 text-left">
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
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <span className="w-24 shrink-0 text-zinc-500">{k}</span>
              <span className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">{v}</span>
            </div>
          ))}
          {o.note && (
            <div className="mt-2 rounded-xl bg-brand/10 px-3 py-2 text-brand">
              <span className="font-bold">Update: </span>
              {o.note}
            </div>
          )}
          {o.refunded && <p className="text-xs text-zinc-500">{naira(o.charge)} was returned to your wallet.</p>}
        </div>
      )}
    </div>
  );
};

/* ------------------------------ page ------------------------------ */

const CatalogPage: React.FC<{ kind: CatalogKind }> = ({ kind }) => {
  const cfg = CONFIG[kind];
  const Icon = cfg.icon;
  const [items, setItems] = useState<Item[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<Msg>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [picked, setPicked] = useState<Item | null>(null);

  const load = useCallback(async () => {
    try {
      const [r, st] = await Promise.all([catalogService.get(kind), dashboardService.getStats().catch(() => null)]);
      // the API puts its fields at the top level: { success, items, orders }
      const d = r.data?.items ? r.data : r.data?.data || {};
      setItems(d.items || []);
      setOrders(d.orders || []);
      const data = st?.data?.data || st?.data;
      if (data?.availableBalance !== undefined) setBalance(Number(data.availableBalance || 0));
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not load this page.') });
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    setLoading(true);
    setMsg(null);
    setQ('');
    setCat('');
    load();
  }, [load]);

  const cats = useMemo(() => Array.from(new Set(items.map((i) => i.category).filter(Boolean))), [items]);
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((i) => {
      if (cat && i.category !== cat) return false;
      const hay = `${i.name} ${i.description} ${i.category} ${i.from} ${i.to}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [items, q, cat]);

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <Icon className="h-6 w-6 text-brand" /> {cfg.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{cfg.intro}</p>
      </div>

      <Note msg={msg} />

      {orders.length > 0 && (
        <div className={card}>
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">{cfg.ordersTitle}</h2>
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {orders.map((o) => (
              <OrderLine key={o.id} kind={kind} o={o} />
            ))}
          </div>
        </div>
      )}

      <div className={card}>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">{cfg.listTitle}</h2>
          {items.length > 0 && (
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input className={`${input} pl-9`} placeholder={cfg.search} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
        </div>

        {cats.length > 1 && (
          <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
            {['', ...cats].map((c) => (
              <button
                key={c || 'all'}
                type="button"
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  cat === c ? 'bg-brand text-white' : 'bg-zinc-100 text-zinc-700 dark:bg-white/5 dark:text-zinc-300'
                }`}
              >
                {c || 'All'}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Icon className="h-7 w-7" />
            </span>
            <p className="mt-3 max-w-xs text-sm text-zinc-500">{cfg.empty}</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">Nothing matches your search.</p>
        ) : kind === 'gifts' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {shown.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => setPicked(i)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 text-left transition hover:border-brand dark:border-white/10"
              >
                <span className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-brand/5">
                  {i.imageUrl ? (
                    <img src={photoUrl(i.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                  ) : (
                    <Gift className="h-10 w-10 text-brand/60" />
                  )}
                </span>
                <span className="flex flex-1 flex-col p-3">
                  {i.category && <span className="text-[10px] font-bold uppercase tracking-wider text-brand">{i.category}</span>}
                  <span className="mt-0.5 line-clamp-2 text-sm font-bold text-zinc-900 dark:text-white">{i.name}</span>
                  {i.description && <span className="mt-1 line-clamp-2 text-xs text-zinc-500">{i.description}</span>}
                  <span className="mt-auto pt-2 text-base font-black text-zinc-900 dark:text-white">{naira(i.price)}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {shown.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => setPicked(i)}
                className="flex items-center gap-4 rounded-2xl border border-zinc-200 p-4 text-left transition hover:border-brand dark:border-white/10"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <PlaneTakeoff className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-base font-black text-zinc-900 dark:text-white">
                    <span className="truncate">{i.from}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="truncate">{i.to}</span>
                  </span>
                  <span className="block truncate text-xs text-zinc-500">
                    {i.name}
                    {i.category ? ` · ${i.category}` : ''} · {i.trip === 'return' ? 'Return' : 'One way'}
                  </span>
                  {i.description && <span className="mt-0.5 block truncate text-xs text-zinc-500">{i.description}</span>}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-base font-black text-zinc-900 dark:text-white">{naira(i.price)}</span>
                  <span className="block text-[10px] text-zinc-500">per passenger</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {picked && (
        <OrderSheet
          kind={kind}
          item={picked}
          balance={balance}
          onClose={() => setPicked(null)}
          onDone={(text) => {
            setPicked(null);
            setMsg({ tone: 'ok', text });
            window.scrollTo({ top: 0, behavior: 'smooth' });
            load();
          }}
        />
      )}
    </div>
  );
};

export const Gifts: React.FC = () => <CatalogPage kind="gifts" />;
export const Flights: React.FC = () => <CatalogPage kind="flights" />;
