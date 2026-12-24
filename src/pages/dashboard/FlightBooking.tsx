import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Loader2, Mail, Minus, PlaneTakeoff, Plus, Wallet, X } from 'lucide-react';
import { catalogService, dashboardService, guestService, photoUrl } from '../../services/api';

/**
 * Dashboard → Flight Tickets.
 *  1. Search: Return / One way, From, To (a destination the admin listed), Depart, Return, Travellers + cabin.
 *  2. Next step: each traveller's full name, contact email and phone, total, pay from the wallet.
 *  The booking shows Pending until an admin approves it and emails the ticket as a PDF.
 * Price = the destination's one-way fare for the cabin × travellers (× 2 for a return trip).
 */

type CabinKey = 'economy' | 'premium' | 'business' | 'first';
const CABINS: { key: CabinKey; label: string; short: string }[] = [
  { key: 'economy', label: 'Economy Class', short: 'Economy' },
  { key: 'premium', label: 'Premium Economy', short: 'Premium' },
  { key: 'business', label: 'Business Class', short: 'Business' },
  { key: 'first', label: 'First Class', short: 'First' },
];

type Destination = {
  id: number;
  name: string; // city
  code: string; // airport code
  subtitle: string;
  description: string;
  imageUrl: string;
  price: number;
  fares?: Record<CabinKey, number>;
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
const fareOf = (d: Destination | null, c: CabinKey) => (d ? Number(d.fares?.[c] ?? (c === 'economy' ? d.price : 0)) || 0 : 0);
const cheapest = (d: Destination) => Math.min(...CABINS.map((c) => fareOf(d, c.key)).filter((n) => n > 0));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{7,20}$/;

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

  // step 1: the search
  const [trip, setTrip] = useState<'return' | 'one_way'>('one_way');
  const [from, setFrom] = useState('');
  const [toId, setToId] = useState<number | null>(null);
  const [depart, setDepart] = useState('');
  const [ret, setRet] = useState('');
  const [count, setCount] = useState(1);
  const [cabin, setCabin] = useState<CabinKey>('economy');
  const [toOpen, setToOpen] = useState(false);
  const [travOpen, setTravOpen] = useState(false);
  const [searchErr, setSearchErr] = useState('');
  // step 2: travellers & pay
  const [step, setStep] = useState<1 | 2>(1);
  const [names, setNames] = useState<string[]>(['']);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [payErr, setPayErr] = useState('');

  const toRef = useRef<HTMLDivElement>(null);
  const travRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  useOutside(toRef, toOpen, useCallback(() => setToOpen(false), []));
  useOutside(travRef, travOpen, useCallback(() => setTravOpen(false), []));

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
  const offered = useMemo(() => CABINS.filter((c) => !dest || fareOf(dest, c.key) > 0), [dest]);
  // keep the cabin valid for the chosen destination
  useEffect(() => {
    if (dest && !(fareOf(dest, cabin) > 0) && offered[0]) setCabin(offered[0].key);
  }, [dest, cabin, offered]);
  // one name box per traveller
  useEffect(() => {
    setNames((n) => Array.from({ length: count }, (_, i) => n[i] || ''));
  }, [count]);

  const cabinInfo = CABINS.find((c) => c.key === cabin)!;
  const unit = fareOf(dest, cabin) * (trip === 'return' ? 2 : 1);
  const total = unit * count;
  const short = balance !== null && balance + 1e-9 < total;
  const min = todayStr();

  const pickDestination = (d: Destination) => {
    setToId(d.id);
    setToOpen(false);
    setSearchErr('');
    setStep(1);
  };

  const search = () => {
    setSearchErr('');
    if (from.trim().length < 2) return setSearchErr('Enter the city or airport you are flying from.');
    if (!dest) return setSearchErr('Choose where you are flying to.');
    if (!depart || depart < min) return setSearchErr('Pick a departure date from today onwards.');
    if (trip === 'return' && (!ret || ret < depart)) return setSearchErr('Pick a return date on or after the departure date.');
    if (!(fareOf(dest, cabin) > 0)) return setSearchErr(`${cabinInfo.label} is not available to ${dest.name}.`);
    setStep(2);
    setPayErr('');
    setTimeout(() => stepRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest) return;
    setPayErr('');
    if (names.some((n) => n.trim().length < 3)) return setPayErr('Enter the full name of every traveller, as on their ID.');
    if (!EMAIL.test(email.trim())) return setPayErr('Enter a valid email: your ticket is sent there.');
    if (!PHONE.test(phone.trim())) return setPayErr('Enter a valid phone number.');
    setBusy(true);
    try {
      const details = {
        trip,
        from: from.trim(),
        departDate: depart,
        returnDate: trip === 'return' ? ret : '',
        cabin,
        travellers: names.map((n) => n.trim()),
        contactEmail: email.trim(),
        contactPhone: phone.trim(),
        note: note.trim(),
      };
      if (guest) {
        // no account: pay by card, then come back to the order page
        const g = await guestService.checkout({ service: 'flight', email: email.trim(), itemId: dest.id, quantity: count, details });
        if (!g.data?.checkoutUrl) throw new Error('The payment page could not be opened. Please try again.');
        window.location.href = g.data.checkoutUrl;
        return;
      }
      const r = await catalogService.order('flights', {
        itemId: dest.id,
        quantity: count,
        details: {
          trip,
          from: from.trim(),
          departDate: depart,
          returnDate: trip === 'return' ? ret : '',
          cabin,
          travellers: names.map((n) => n.trim()),
          contactEmail: email.trim(),
          contactPhone: phone.trim(),
          note: note.trim(),
        },
      });
      setMsg({ tone: 'ok', text: r.data?.message || 'Flight booked. It shows as Pending until our team approves it.' });
      setStep(1);
      setToId(null);
      setDepart('');
      setRet('');
      setNames(Array.from({ length: count }, () => ''));
      setNote('');
      await load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e2) {
      setPayErr(errText(e2, 'Could not book the flight.'));
    }
    setBusy(false);
  };

  return (
    <div className="pb-10">
      {/* ---------- hero + search ---------- */}
      <div className="relative overflow-hidden bg-gradient-to-b from-brand-600 via-brand-400/80 to-transparent px-4 pb-10 pt-6 dark:from-brand-800 dark:via-brand-700/40 sm:px-6 lg:px-8">
        <span className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <h1 className="relative flex items-center gap-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
          <PlaneTakeoff className="h-7 w-7" /> Book a flight
        </h1>
        <p className="relative mt-1 text-sm text-white/90">
          {guest
            ? 'Search, pay by card (no account needed), and get your ticket as a PDF in your email once it’s approved.'
            : 'Search, pay from your wallet, and get your ticket as a PDF in your email once it’s approved.'}
        </p>

        <div ref={formRef} className="relative mt-5 rounded-3xl bg-white p-4 shadow-xl shadow-brand-800/15 dark:bg-[#111113] sm:p-5">
          <div className="mb-4 flex gap-2">
            {(['return', 'one_way'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTrip(t);
                  setStep(1);
                }}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  trip === t ? 'bg-brand text-white shadow-md shadow-brand/25' : 'border border-zinc-200 text-zinc-800 hover:border-brand/40 dark:border-white/10 dark:text-zinc-200'
                }`}
              >
                {t === 'return' ? 'Return' : 'One way'}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.1fr_auto] lg:items-end">
            <label className="block">
              <span className={lbl}>From</span>
              <input className={box} maxLength={80} placeholder="City or airport" value={from} onChange={(e) => (setFrom(e.target.value), setStep(1))} />
            </label>

            <div ref={toRef} className="relative">
              <span className={lbl}>To</span>
              <button type="button" onClick={() => setToOpen((v) => !v)} className={`${box} flex items-center justify-between text-left`}>
                <span className={dest ? '' : 'text-zinc-400'}>{dest ? `${dest.name} (${dest.code})` : 'Where to?'}</span>
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              </button>
              {toOpen && (
                <div className="absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#18181b]">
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
                        <span className="shrink-0 text-[11px] text-zinc-500">from {naira(cheapest(d))}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <label className="block">
              <span className={lbl}>Depart</span>
              <input type="date" className={box} min={min} value={depart} onChange={(e) => (setDepart(e.target.value), setStep(1))} />
            </label>

            <label className="block">
              <span className={lbl}>Return</span>
              {trip === 'return' ? (
                <input type="date" className={box} min={depart || min} value={ret} onChange={(e) => (setRet(e.target.value), setStep(1))} />
              ) : (
                <button type="button" onClick={() => setTrip('return')} className={`${box} text-left text-zinc-400`}>
                  One way · add return
                </button>
              )}
            </label>

            <div ref={travRef} className="relative">
              <span className={lbl}>Travellers</span>
              <button
                type="button"
                onClick={() => setTravOpen((v) => !v)}
                className={`${box} flex items-center justify-between text-left ${travOpen ? 'border-brand ring-2 ring-brand/20' : ''}`}
              >
                <span className="truncate">
                  {count} traveller{count > 1 ? 's' : ''} · {cabinInfo.short}
                </span>
                {travOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
              </button>
              {travOpen && (
                <div className="absolute right-0 z-30 mt-2 w-full min-w-[250px] rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-[#18181b]">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-zinc-800 dark:text-zinc-200">Travellers</span>
                    <span className="flex items-center gap-1 rounded-xl border border-zinc-200 p-1 dark:border-white/10">
                      <button type="button" aria-label="Fewer travellers" disabled={count <= 1} onClick={() => (setCount((c) => c - 1), setStep(1))} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm">{count}</span>
                      <button type="button" aria-label="More travellers" disabled={count >= 9} onClick={() => (setCount((c) => c + 1), setStep(1))} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </div>
                  <label className="mt-4 block">
                    <span className={lbl}>Cabin</span>
                    <select className={box} value={cabin} onChange={(e) => (setCabin(e.target.value as CabinKey), setStep(1))}>
                      {offered.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                          {dest ? ` · ${naira(fareOf(dest, c.key))}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="mt-3 text-[11px] text-zinc-500">You’ll add each traveller’s name on the next step.</p>
                </div>
              )}
            </div>

            <button type="button" onClick={search} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] sm:col-span-2 lg:col-span-1">
              Search flights <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {searchErr && (
            <p className="mt-3 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> {searchErr}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-6 px-4 sm:px-6 lg:px-8">
        <Note msg={msg} onClose={() => setMsg(null)} />

        {/* ---------- step 2: travellers & pay ---------- */}
        {step === 2 && dest && (
          <div ref={stepRef} className={`${card} scroll-mt-4`}>
            <form onSubmit={pay} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-black text-zinc-900 dark:text-white">Who’s travelling?</h2>
                  <p className="text-xs text-zinc-500">Enter names exactly as they appear on each traveller’s passport or ID.</p>
                </div>
                {names.map((n, i) => (
                  <label key={i} className="block">
                    <span className={lbl}>
                      Traveller {i + 1} · full name <span className="text-rose-500">*</span>
                    </span>
                    <input className={box} maxLength={100} value={n} onChange={(e) => setNames((all) => all.map((x, j) => (j === i ? e.target.value : x)))} placeholder="First and last name" />
                  </label>
                ))}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className={lbl}>
                      Email for the ticket <span className="text-rose-500">*</span>
                    </span>
                    <input type="email" inputMode="email" className={box} maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                  </label>
                  <label className="block">
                    <span className={lbl}>
                      Phone number <span className="text-rose-500">*</span>
                    </span>
                    <input type="tel" inputMode="tel" className={box} maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234…" />
                  </label>
                </div>
                <label className="block">
                  <span className={lbl}>Anything we should know? (optional)</span>
                  <input className={box} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Preferred airline or time, extra baggage…" />
                </label>
              </div>

              <div className="space-y-3 rounded-2xl border border-brand/15 bg-brand-50 p-4 dark:border-brand/25 dark:bg-brand/10">
                <p className="text-xs font-bold uppercase tracking-wider text-brand dark:text-brand-300">Your trip</p>
                <p className="text-base font-bold text-zinc-900 dark:text-white">
                  {from.trim()} → {dest.name} ({dest.code})
                </p>
                <div className="space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                  <p>
                    {trip === 'return' ? 'Return' : 'One way'} · {cabinInfo.label}
                  </p>
                  <p>
                    Depart {niceDate(depart)}
                    {trip === 'return' && ret ? ` · Return ${niceDate(ret)}` : ''}
                  </p>
                  <p>
                    {naira(unit)} × {count} traveller{count > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex items-end justify-between border-t border-brand/15 pt-3 dark:border-white/10">
                  <span className="text-sm text-zinc-500">Total</span>
                  <span className="text-2xl font-black text-zinc-900 dark:text-white">{naira(total)}</span>
                </div>
                {balance !== null && (
                  <p className={`flex items-center gap-1.5 text-xs ${short ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'}`}>
                    <Wallet className="h-3.5 w-3.5" /> Wallet balance: {naira(balance)}
                    {short && (
                      <Link to="/dashboard/deposit" className="ml-1 font-bold underline">
                        Add funds
                      </Link>
                    )}
                  </p>
                )}
                {payErr && (
                  <p className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">
                    <AlertCircle className="h-4 w-4 shrink-0" /> {payErr}
                  </p>
                )}
                <button type="submit" disabled={busy || short} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-600 active:scale-[0.98] disabled:opacity-40 disabled:shadow-none">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {guest ? `Pay ${naira(total)} by card` : `Pay ${naira(total)} & book`}
                </button>
                {guest && (
                  <p className="text-center text-[11px] text-zinc-500">
                    No account needed: your order link and ticket go to the email above.{' '}
                    <Link to="/login" className="font-semibold text-brand underline">
                      Log in
                    </Link>{' '}
                    to pay from your wallet.
                  </p>
                )}
                <button type="button" onClick={() => setStep(1)} className="w-full text-center text-xs font-semibold text-brand dark:text-brand-300">
                  Change search
                </button>
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Your booking shows as Pending until our team approves it. Your ticket is then emailed to you as a PDF. If we can’t book it, you get a full refund.
                </p>
              </div>
            </form>
          </div>
        )}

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
                        <span className="block truncate text-xs font-semibold text-brand dark:text-brand-300">from {naira(cheapest(d))}</span>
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
                          {o.ref} · {o.quantity} traveller{o.quantity > 1 ? 's' : ''} · {naira(o.charge)} · {niceDate(o.createdAt)}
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
