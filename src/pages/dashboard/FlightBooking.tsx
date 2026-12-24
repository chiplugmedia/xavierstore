import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, Loader2, Mail, PlaneTakeoff, Wallet, X } from 'lucide-react';
import { catalogService, dashboardService, guestService, photoUrl } from '../../services/api';

/**
 * Flight Tickets (dashboard, and the public Services page for guests).
 * The form: Name, Date of birth, Type of flight (one way / return), Traveling from, Traveling to (a destination
 * the admin listed), Gender, Date of flight, Amount. Guests also give an email and pay by card.
 * The booking shows Pending until an admin approves it and emails the ticket as a PDF.
 * Amount = the destination's one-way fare (× 2 for a return flight).
 */

type Destination = {
  id: number;
  name: string; // city
  code: string; // airport code
  subtitle: string;
  description: string;
  imageUrl: string;
  price: number;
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
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** the destination's one-way fare */
const fareOf = (d: Destination | null) => (d ? Number(d.price) || 0 : 0);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const box =
  'h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-brand focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const lbl = 'mb-1.5 block text-xs text-zinc-500 dark:text-zinc-400';

// popular destination cards, in turn: four shades of the brand blue
const TILE = [
  { bg: 'bg-gradient-to-br from-brand-400 to-brand-600', code: 'text-white' },
  { bg: 'bg-brand-800', code: 'text-brand-200' },
  { bg: 'bg-gradient-to-br from-brand-100 to-brand-300', code: 'text-brand-800' },
  { bg: 'bg-brand-50 dark:bg-brand/15', code: 'text-brand dark:text-brand-300' },
];

const STATUS: Record<Order['status'], { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  processing: { label: 'In progress', cls: 'bg-brand/10 text-brand dark:text-brand-300' },
  completed: { label: 'Ticket sent', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cancelled: { label: 'Refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
};

const Note: React.FC<{ msg: Msg; onClose?: () => void }> = ({ msg, onClose }) =>
  msg ? (
    <div
      className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${
        msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
      }`}
    >
      {msg.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="flex-1">{msg.text}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  ) : null;

/** Close a popover when clicking outside it */
function useOutside(ref: React.RefObject<HTMLElement | null>, on: boolean, close: () => void) {
  useEffect(() => {
    if (!on) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, on, close]);
}

/** guest: the public website version (no account): the ticket email is the buyer's email and payment is by card */
export const FlightBooking: React.FC<{ guest?: boolean }> = ({ guest = false }) => {
  const [items, setItems] = useState<Destination[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [openOrder, setOpenOrder] = useState<number | null>(null);

  // the form, in order: Name, Date of birth, Type of flight, Traveling from, Traveling to, Gender, Date of flight, Amount
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [trip, setTrip] = useState<'one_way' | 'return'>('one_way');
  const [from, setFrom] = useState('');
  const [toId, setToId] = useState<number | null>(null);
  const [gender, setGender] = useState<'' | 'Male' | 'Female'>('');
  const [depart, setDepart] = useState('');
  const [email, setEmail] = useState(''); // guests only: the order link and ticket go here
  const [toOpen, setToOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payErr, setPayErr] = useState('');

  const toRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  useOutside(toRef, toOpen, useCallback(() => setToOpen(false), []));

  const load = useCallback(async () => {
    try {
      if (guest) {
        const r = await guestService.catalog('flight');
        setItems((r.data?.items || []).filter((x: Destination) => x.code));
        return;
      }
      const [r, st] = await Promise.all([catalogService.get('flights'), dashboardService.getStats().catch(() => null)]);
      // the API puts its fields at the top level: { success, items, orders }
      const d = r.data?.items ? r.data : r.data?.data || {};
      setItems((d.items || []).filter((x: Destination) => x.code));
      setOrders(d.orders || []);
      const s = st?.data?.data || st?.data;
      if (s?.availableBalance !== undefined) setBalance(Number(s.availableBalance || 0));
    } catch (e) {
      setItems([]);
      setMsg({ tone: 'err', text: errText(e, 'Could not load flights.') });
    }
  }, [guest]);
  useEffect(() => {
    load();
  }, [load]);

  const dest = useMemo(() => items?.find((x) => x.id === toId) || null, [items, toId]);
  const amount = fareOf(dest) * (trip === 'return' ? 2 : 1);
  const short = !guest && balance !== null && balance + 1e-9 < amount;
  const min = todayStr();

  const pickDestination = (d: Destination) => {
    setToId(d.id);
    setToOpen(false);
    setPayErr('');
  };

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayErr('');
    if (name.trim().length < 3) return setPayErr('Enter the traveller’s full name, as on their passport or ID.');
    if (!dob || dob >= min) return setPayErr('Enter a valid date of birth.');
    if (from.trim().length < 2) return setPayErr('Enter where you are traveling from.');
    if (!dest) return setPayErr('Choose where you are traveling to.');
    if (!gender) return setPayErr('Choose the traveller’s gender.');
    if (!depart || depart < min) return setPayErr('Pick a flight date from today onwards.');
    if (guest && !EMAIL.test(email.trim())) return setPayErr('Enter a valid email: your ticket is sent there.');
    setBusy(true);
    try {
      const details = {
        name: name.trim(),
        dob,
        trip,
        from: from.trim(),
        gender,
        departDate: depart,
        ...(guest ? { contactEmail: email.trim() } : {}),
      };
      if (guest) {
        // no account: pay by card, then come back to the order page
        const g = await guestService.checkout({ service: 'flight', email: email.trim(), itemId: dest.id, quantity: 1, details });
        if (!g.data?.checkoutUrl) throw new Error('The payment page could not be opened. Please try again.');
        window.location.href = g.data.checkoutUrl;
        return;
      }
      const r = await catalogService.order('flights', { itemId: dest.id, quantity: 1, details });
      setMsg({ tone: 'ok', text: r.data?.message || 'Flight booked. It shows as Pending until our team approves it.' });
      setName('');
      setDob('');
      setGender('');
      setToId(null);
      setDepart('');
      await load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e2) {
      setPayErr(errText(e2, 'Could not book the flight.'));
    }
    setBusy(false);
  };

  const req = <span className="text-rose-500">*</span>;

  return (
    <div className="pb-10">
      {/* ---------- hero + the flight ticket form ---------- */}
      <div className="relative overflow-hidden bg-gradient-to-b from-brand-600 via-brand-400/80 to-transparent px-4 pb-10 pt-6 dark:from-brand-800 dark:via-brand-700/40 sm:px-6 lg:px-8">
        <span className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <h1 className="relative flex items-center gap-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
          <PlaneTakeoff className="h-7 w-7" /> Book a flight
        </h1>
        <p className="relative mt-1 text-sm text-white/90">
          {guest
            ? 'Fill in the form, pay by card (no account needed), and get your ticket as a PDF in your email once it’s approved.'
            : 'Fill in the form, pay from your wallet, and get your ticket as a PDF in your email once it’s approved.'}
        </p>

        <div ref={formRef} className="relative mt-5 rounded-3xl bg-white p-4 shadow-xl shadow-brand-800/15 dark:bg-[#111113] sm:p-5">
          <form onSubmit={pay} noValidate>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className={lbl}>Name {req}</span>
                <input className={box} maxLength={100} autoComplete="name" placeholder="As on passport or ID" value={name} onChange={(e) => setName(e.target.value)} />
              </label>

              <label className="block">
                <span className={lbl}>Date of birth {req}</span>
                <input type="date" className={box} max={min} value={dob} onChange={(e) => setDob(e.target.value)} />
              </label>

              <label className="block">
                <span className={lbl}>Type of flight {req}</span>
                <select className={box} value={trip} onChange={(e) => setTrip(e.target.value as 'one_way' | 'return')}>
                  <option value="one_way">One way</option>
                  <option value="return">Return</option>
                </select>
              </label>

              <label className="block">
                <span className={lbl}>Traveling from {req}</span>
                <input className={box} maxLength={80} placeholder="City or airport" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>

              <div ref={toRef} className="relative">
                <span className={lbl}>Traveling to {req}</span>
                <button type="button" onClick={() => setToOpen((v) => !v)} className={`${box} flex items-center justify-between text-left`}>
                  <span className={`truncate ${dest ? '' : 'text-zinc-400'}`}>{dest ? `${dest.name} (${dest.code})` : 'Where to?'}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                </button>
                {toOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-2 max-h-72 min-w-[240px] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#18181b]">
                    {items === null ? (
                      <p className="flex justify-center py-4">
                        <Loader2 className="h-4 w-4 animate-spin text-brand" />
                      </p>
                    ) : items.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-zinc-500">No destinations yet. Please check back later.</p>
                    ) : (
                      items.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => pickDestination(d)}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-brand-50 dark:hover:bg-white/5 ${d.id === toId ? 'bg-brand-50 dark:bg-white/5' : ''}`}
                        >
                          <span className="w-10 shrink-0 font-bold text-brand dark:text-brand-300">{d.code}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-zinc-900 dark:text-white">{d.name}</span>
                            {d.subtitle && <span className="block truncate text-[11px] text-zinc-500">{d.subtitle}</span>}
                          </span>
                          <span className="shrink-0 text-[11px] text-zinc-500">{naira(fareOf(d))}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <label className="block">
                <span className={lbl}>Gender {req}</span>
                <select className={`${box} ${gender ? '' : 'text-zinc-400'}`} value={gender} onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}>
                  <option value="" disabled>
                    Select
                  </option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </label>

              <label className="block">
                <span className={lbl}>Date of flight {req}</span>
                <input type="date" className={box} min={min} value={depart} onChange={(e) => setDepart(e.target.value)} />
              </label>

              <div className="block">
                <span className={lbl}>Amount</span>
                <div className={`${box} flex items-center justify-between bg-brand-50 font-bold dark:bg-brand/10`}>
                  {dest ? (
                    <>
                      <span className="text-zinc-900 dark:text-white">{naira(amount)}</span>
                      {trip === 'return' && <span className="text-[11px] font-medium text-zinc-500">2 × {naira(fareOf(dest))}</span>}
                    </>
                  ) : (
                    <span className="font-normal text-zinc-400">Choose a destination</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              {guest && (
                <label className="block sm:flex-1">
                  <span className={lbl}>Your email (your ticket is sent here) {req}</span>
                  <input type="email" inputMode="email" autoComplete="email" className={box} maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </label>
              )}
              {!guest && balance !== null && (
                <p className={`flex items-center gap-1.5 text-xs sm:flex-1 sm:pb-3.5 ${short ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'}`}>
                  <Wallet className="h-3.5 w-3.5" /> Wallet balance: {naira(balance)}
                  {short && (
                    <Link to="/dashboard/deposit" className="ml-1 font-bold underline">
                      Add funds
                    </Link>
                  )}
                </p>
              )}
              <button
                type="submit"
                disabled={busy || short}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] disabled:opacity-40 disabled:shadow-none sm:ml-auto sm:min-w-[220px]"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {dest ? (guest ? `Pay ${naira(amount)} by card` : `Pay ${naira(amount)} & book`) : 'Book flight'}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>

            {payErr && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" /> {payErr}
              </p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
              {guest ? (
                <>
                  No account needed.{' '}
                  <Link to="/login" className="font-semibold text-brand underline">
                    Log in
                  </Link>{' '}
                  to pay from your wallet.{' '}
                </>
              ) : null}
              Your booking shows as Pending until our team approves it. Your ticket is then emailed to you as a PDF. If we can’t book it, you get a full refund.
            </p>
          </form>
        </div>
      </div>

      <div className="space-y-6 px-4 sm:px-6 lg:px-8">
        <Note msg={msg} onClose={() => setMsg(null)} />

        {/* ---------- popular destinations ---------- */}
        <div>
          <h2 className="mb-4 text-3xl font-medium tracking-tight text-zinc-900 dark:text-white sm:text-4xl">Popular destinations.</h2>
          {items === null ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
            </div>
          ) : items.length === 0 ? (
            <div className={`${card} py-10 text-center text-sm text-zinc-500`}>No destinations are available right now. Please check back later.</div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {items.map((d, i) => {
                const t = TILE[i % TILE.length];
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      pickDestination(d);
                      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`group overflow-hidden rounded-2xl border bg-white text-left transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#111113] ${
                      d.id === toId ? 'border-brand ring-2 ring-brand/30' : 'border-zinc-200 hover:border-brand/40 dark:border-white/10'
                    }`}
                  >
                    <div className={`relative flex h-28 items-end p-4 sm:h-36 ${d.imageUrl ? 'bg-brand-800' : t.bg}`}>
                      {d.imageUrl && <img src={photoUrl(d.imageUrl)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
                      <span className={`relative text-4xl font-medium tracking-tight sm:text-5xl ${d.imageUrl ? 'text-white' : t.code}`}>{d.code}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-4">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-zinc-900 dark:text-white">{d.name}</span>
                        <span className="block truncate text-xs font-semibold text-brand dark:text-brand-300">from {naira(fareOf(d))}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand transition group-hover:translate-x-0.5 dark:text-brand-300" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ---------- my bookings ---------- */}
        {orders.length > 0 && (
          <div className={card}>
            <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">My flight bookings</h2>
            <div className="divide-y divide-zinc-100 dark:divide-white/5">
              {orders.map((o) => {
                const s = STATUS[o.status] || STATUS.pending;
                const open = openOrder === o.id;
                return (
                  <div key={o.id} className="py-3">
                    <button type="button" onClick={() => setOpenOrder(open ? null : o.id)} className="flex w-full items-center gap-3 text-left">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                        <PlaneTakeoff className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">{o.itemName}</span>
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
                          <div className="mt-2 rounded-xl bg-brand/10 px-3 py-2 text-brand dark:text-brand-300">
                            <span className="font-bold">Update: </span>
                            {o.note}
                          </div>
                        )}
                        {o.status === 'pending' && <p className="text-xs text-amber-600 dark:text-amber-400">Pending: waiting for our team to approve it. Your ticket will be emailed to you as a PDF.</p>}
                        {o.deliveredTo && (
                          <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                            <Mail className="h-3.5 w-3.5" /> Ticket sent to {o.deliveredTo}
                            {o.deliveredAt ? ` on ${niceDate(o.deliveredAt)}` : ''}
                            {o.deliveryFile ? ` (${o.deliveryFile})` : ''}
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
      </div>
    </div>
  );
};

/** Public website: book a flight without an account (email + card) */
export const GuestFlightBooking: React.FC = () => (
  <div className="mx-auto max-w-7xl pt-16 sm:pt-20">
    <FlightBooking guest />
  </div>
);

export default FlightBooking;
