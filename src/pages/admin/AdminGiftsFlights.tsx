import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Cpu, FileText, Gift, ImagePlus, Loader2, Mail, Pencil, PlaneTakeoff, Plus, Save, Search, Send, Trash2, X } from 'lucide-react';
import { adminCatalogService, photoUrl } from '../../services/api';

/**
 * Admin → Gifts, Flights & eSIM
 *  - Catalogue: gifts, and eSIM / flight products (image, price, the order form buyers fill in).
 *  - Gift orders: In progress → Completed (with a note), or Cancel, which refunds the wallet.
 *  - eSIM / flight orders stay Pending until approved: "Approve & send email" emails the buyer a custom
 *    message (flights: with the ticket PDF) and marks the order delivered. Cancel refunds the wallet.
 */

type Kind = 'gift' | 'flight' | 'esim';
type Field = { label: string; type: 'text' | 'email' | 'number' | 'tel'; required: boolean };
const FIELD_TYPES: { v: Field['type']; t: string }[] = [
  { v: 'text', t: 'Text' },
  { v: 'email', t: 'Email' },
  { v: 'number', t: 'Numbers only' },
  { v: 'tel', t: 'Phone number' },
];
type Msg = { tone: 'ok' | 'err'; text: string } | null;

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const label = 'mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const btn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40';
const btnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const naira = (n: any) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
/** Shrink a picked photo in the browser (longest side 1200px, WebP/JPEG) so uploads stay small */
async function shrinkPhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > 15 * 1024 * 1024) throw new Error('That photo is too large. Choose one under 15 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('Could not read that photo.'));
      i.src = url;
    });
    const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const webp = c.toDataURL('image/webp', 0.85);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const when = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  processing: { label: 'In progress', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  completed: { label: 'Completed', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  cancelled: { label: 'Cancelled · refunded', cls: 'bg-zinc-500/10 text-zinc-500' },
};

const blank = (kind: Kind) => ({
  id: 0,
  name: '',
  description: '',
  category: kind === 'esim' ? 'eSIM' : '',
  imageUrl: '',
  subtitle: '',
  delivery: kind === 'esim' ? 'Within 24 hours' : '',
  fields: kind === 'esim' ? [{ label: 'Email', type: 'email', required: true }] : [],
  // flights: a destination with its airport code and a one-way fare per traveller for each cabin
  code: '',
  fares: { premium: '', business: '', first: '' },
  from: '',
  to: '',
  trip: 'one_way',
  price: '',
  sort: 0,
  active: true,
});

/* ------------------------------ item editor ------------------------------ */

const ItemEditor: React.FC<{ kind: Kind; item: any; onClose: () => void; onSaved: (m: string) => void }> = ({ kind, item, onClose, onSaved }) => {
  const [f, setF] = useState<any>({
    ...item,
    price: item.price === '' ? '' : String(item.price),
    fares: {
      premium: item.fares?.premium ? String(item.fares.premium) : '',
      business: item.fares?.business ? String(item.fares.business) : '',
      first: item.fares?.first ? String(item.fares.first) : '',
    },
  });
  const [photo, setPhoto] = useState(''); // new photo as a data URL, '' = keep the current one
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const preview = photo || photoUrl(f.imageUrl || '');

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReading(true);
    setErr('');
    try {
      setPhoto(await shrinkPhoto(file));
    } catch (e2: any) {
      setErr(e2?.message || 'Could not read that photo.');
    } finally {
      setReading(false);
    }
  };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s: any) => ({ ...s, [k]: e.target.value }));
  const isGift = kind === 'gift';
  const isEsim = kind === 'esim';
  const isFlight = kind === 'flight';
  const isForm = isEsim; // eSIM: product image + admin-built order form
  const hasPhoto = true; // optional for flights (cards show the airport code)
  const fields: Field[] = Array.isArray(f.fields) ? f.fields : [];
  const setFields = (next: Field[]) => setF((s: any) => ({ ...s, fields: next }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFlight && !preview) {
      setErr(isForm ? 'Upload a product image.' : 'Upload a photo of the gift.');
      return;
    }
    if (isForm && fields.some((x) => !x.label.trim())) {
      setErr('Give every field a name, or remove the empty ones.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const { imageUrl, ...rest } = f;
      const r = await adminCatalogService.saveItem(kind, {
        ...rest,
        // keep an old pasted link only if no photo was uploaded instead
        imageUrl: imageUrl && !imageUrl.startsWith('/') ? imageUrl : '',
        image: photo || undefined,
        sort: Number(f.sort) || 0,
        code: isFlight ? String(f.code || '').trim().toUpperCase() : undefined,
      });
      onSaved(r.data?.message || 'Saved.');
    } catch (e2) {
      setErr(errText(e2, 'Could not save.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#111113] sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-zinc-900 dark:text-white">
            {isEsim ? (f.id ? 'Edit eSIM product' : 'List an eSIM product') : isGift ? (f.id ? 'Edit gift' : 'Upload a gift') : f.id ? 'Edit destination' : 'Add a destination'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        {hasPhoto && (
          <div>
            <span className={label}>{isFlight ? 'Destination photo (optional)' : isForm ? 'Product image' : 'Gift photo'}</span>
            <label className="group relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 hover:border-brand dark:border-white/15 dark:bg-white/[0.03]">
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} />
              {preview ? (
                <>
                  <img src={preview} alt="" className="h-full w-full object-cover" />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-black/60 px-3 py-1.5 text-xs font-bold text-white">
                    <ImagePlus className="h-3.5 w-3.5" /> Change photo
                  </span>
                </>
              ) : (
                <span className="flex flex-col items-center gap-2 text-center text-sm text-zinc-500">
                  {reading ? <Loader2 className="h-7 w-7 animate-spin text-brand" /> : <ImagePlus className="h-8 w-8 text-brand" />}
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">Upload a photo</span>
                  <span className="text-xs">{isFlight ? 'Without a photo the card shows the airport code' : 'JPG, PNG or WebP · shown to users'}</span>
                </span>
              )}
            </label>
          </div>
        )}


        {isFlight && (
          <>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <label className="block">
                <span className={label}>Destination city</span>
                <input className={input} required maxLength={160} placeholder="Toronto" value={f.name} onChange={set('name')} />
              </label>
              <label className="block">
                <span className={label}>Airport code</span>
                <input
                  className={`${input} uppercase`}
                  required
                  maxLength={3}
                  placeholder="YYZ"
                  value={f.code || ''}
                  onChange={(e) => setF((s: any) => ({ ...s, code: e.target.value.replace(/[^a-z]/gi, '').toUpperCase() }))}
                />
              </label>
            </div>
            <label className="block">
              <span className={label}>Country or note (optional)</span>
              <input className={input} maxLength={160} placeholder="Canada" value={f.subtitle || ''} onChange={set('subtitle')} />
            </label>
            <div>
              <span className={label}>One-way fare per traveller (₦)</span>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-zinc-500">Economy Class *</span>
                  <input className={input} required inputMode="decimal" value={f.price} onChange={set('price')} />
                </label>
                {(
                  [
                    ['premium', 'Premium Economy'],
                    ['business', 'Business Class'],
                    ['first', 'First Class'],
                  ] as const
                ).map(([k, t]) => (
                  <label key={k} className="block">
                    <span className="mb-1 block text-[11px] text-zinc-500">{t}</span>
                    <input
                      className={input}
                      inputMode="decimal"
                      placeholder="Not offered"
                      value={f.fares?.[k] || ''}
                      onChange={(e) => setF((s: any) => ({ ...s, fares: { ...s.fares, [k]: e.target.value } }))}
                    />
                  </label>
                ))}
              </div>
              <span className="mt-1 block text-[11px] text-zinc-500">
                Leave a cabin empty if you don’t sell it. A return trip is charged at 2 × the one-way fare, times the number of travellers.
              </span>
            </div>
          </>
        )}

        {!isFlight && (
        <label className="block">
          <span className={label}>{isGift ? 'Gift name' : 'Product name'}</span>
          <input
            className={input}
            required
            maxLength={160}
            placeholder={isEsim ? 'TMobile eSIM' : 'Red roses & chocolate box'}
            value={f.name}
            onChange={set('name')}
          />
        </label>
        )}

        {isForm && (
          <label className="block">
            <span className={label}>Subtitle (optional)</span>
            <input className={input} maxLength={160} placeholder="Instant TMobile eSIM" value={f.subtitle || ''} onChange={set('subtitle')} />
          </label>
        )}

        {!isFlight && (
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={label}>Category</span>
            <input
              className={input}
              maxLength={60}
              placeholder={isEsim ? 'eSIM' : 'Flowers, Cakes, Hampers…'}
              value={f.category}
              onChange={set('category')}
            />
          </label>
          <label className="block">
            <span className={label}>Price (₦)</span>
            <input className={input} required inputMode="decimal" value={f.price} onChange={set('price')} />
          </label>
        </div>
        )}

        {isForm && (
          <>
            <label className="block">
              <span className={label}>Delivery time</span>
              <input className={input} maxLength={60} placeholder="Within 24 hours" value={f.delivery || ''} onChange={set('delivery')} />
            </label>

            <div>
              <span className={label}>Order form: what the buyer fills in</span>
              <div className="space-y-2">
                {fields.map((fl, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-xl border border-zinc-200 p-2 dark:border-white/10">
                    <input
                      className={`${input} !py-2`}
                      maxLength={40}
                      placeholder="Field name, e.g. IMEI"
                      value={fl.label}
                      onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    />
                    <select
                      className={`${input} !w-36 shrink-0 !py-2`}
                      value={fl.type}
                      onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, type: e.target.value as Field['type'] } : x)))}
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.v} value={t.v}>
                          {t.t}
                        </option>
                      ))}
                    </select>
                    <label className="flex shrink-0 items-center gap-1 text-xs font-bold text-zinc-600 dark:text-zinc-300" title="The buyer must fill this in">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5"
                        checked={fl.required}
                        onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))}
                      />
                      Required
                    </label>
                    <button type="button" onClick={() => setFields(fields.filter((_, j) => j !== i))} aria-label="Remove field" className="shrink-0 rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {fields.length < 12 && (
                  <button
                    type="button"
                    onClick={() => setFields([...fields, { label: '', type: 'text', required: true }])}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-3 py-2 text-xs font-bold text-zinc-700 hover:border-brand dark:border-white/15 dark:text-zinc-200"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add field
                  </button>
                )}
              </div>
              <span className="mt-1 block text-[11px] text-zinc-500">Shown on the product page, in this order. Example: Email, IMEI, EID, ZIP code. An Email field is used as the address you deliver to.</span>
            </div>
          </>
        )}

        <label className="block">
          <span className={label}>Description (optional)</span>
          <textarea
            className={`${input} min-h-[70px] resize-y`}
            maxLength={500}
            placeholder={isEsim ? 'What the buyer gets, how it is delivered…' : isGift ? 'What’s included, delivery areas…' : 'Airlines you book, baggage allowance… (for your reference)'}
            value={f.description}
            onChange={set('description')}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={label}>Order in list</span>
            <input className={input} inputMode="numeric" value={f.sort} onChange={set('sort')} />
          </label>
          <label className="flex items-end gap-2 pb-2.5 text-sm font-bold text-zinc-800 dark:text-zinc-200">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={!!f.active} onChange={(e) => setF((s: any) => ({ ...s, active: e.target.checked }))} />
            On sale
          </label>
        </div>

        {err && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          </p>
        )}
        <button type="submit" disabled={busy || reading} className={`${btn} w-full py-3`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </form>
    </div>
  );
};

/* ------------------------------ approve & send email ------------------------------ */

const MAX_PDF = 8 * 1024 * 1024;
const readFile = (file: File) =>
  new Promise<string>((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => bad(new Error('Could not read that file.'));
    r.readAsDataURL(file);
  });

const ApproveModal: React.FC<{ kind: Kind; o: any; onClose: () => void; onDone: (m: Msg) => void }> = ({ kind, o, onClose, onDone }) => {
  const isFlight = kind === 'flight';
  const name = o.firstName || o.username;
  const [to, setTo] = useState(o.suggestedEmail || o.userEmail || '');
  const [subject, setSubject] = useState(isFlight ? `Your flight ticket: ${o.itemName}` : `Your eSIM is ready: ${o.itemName}`);
  const [message, setMessage] = useState(
    isFlight
      ? `Hello ${name},\n\nYour flight ticket for ${o.itemName} (order ${o.ref}) is attached to this email as a PDF.\n\nPlease check the passenger details and travel date, and carry a valid ID to the airport.\n\nSafe travels!`
      : `Hello ${name},\n\nYour eSIM for ${o.itemName} (order ${o.ref}) is ready.\n\n[Paste the activation details here: QR code link, SM-DP+ address, activation code…]\n\nTo install: Settings → Mobile data → Add eSIM.\n\nEnjoy!`
  );
  const [pdf, setPdf] = useState<{ data: string; name: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return setErr('Choose a PDF file.');
    if (file.size > MAX_PDF) return setErr('That PDF is too large. Use one under 8 MB.');
    try {
      const data = (await readFile(file)).replace(/^data:[^;]*;base64,/, 'data:application/pdf;base64,');
      setPdf({ data, name: file.name, size: file.size });
    } catch (e2: any) {
      setErr(e2?.message || 'Could not read that file.');
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFlight && !pdf) return setErr('Attach the flight ticket PDF.');
    setBusy(true);
    setErr('');
    try {
      const r = await adminCatalogService.approve(kind, o.id, { to: to.trim(), subject: subject.trim(), message, pdf: pdf?.data, pdfName: pdf?.name });
      onDone({ tone: 'ok', text: `${o.ref}: ${r.data?.message || 'Approved and emailed.'}` });
    } catch (e2) {
      setErr(errText(e2, 'Could not send the email.'));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={busy ? undefined : onClose}>
      <form onSubmit={send} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 dark:bg-[#111113] sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-black text-zinc-900 dark:text-white">
              <Mail className="h-5 w-5 text-brand" /> Approve &amp; send email
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {o.ref} · {o.itemName} · {o.username}. The order is marked delivered once the email is sent.
            </p>
          </div>
          <button type="button" disabled={busy} onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="block">
          <span className={label}>To</span>
          <input className={input} type="email" required maxLength={160} value={to} onChange={(e) => setTo(e.target.value)} />
          {o.userEmail && o.userEmail !== to && (
            <button type="button" onClick={() => setTo(o.userEmail)} className="mt-1 text-[11px] font-semibold text-brand">
              Use account email ({o.userEmail})
            </button>
          )}
        </label>
        <label className="block">
          <span className={label}>Subject</span>
          <input className={input} required minLength={3} maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="block">
          <span className={label}>Message</span>
          <textarea className={`${input} min-h-[180px] resize-y`} required minLength={5} maxLength={8000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <span className="mt-1 block text-[11px] text-zinc-500">Sent inside your branded email layout. Line breaks are kept.</span>
        </label>

        <div>
          <span className={label}>{isFlight ? 'Ticket PDF (required)' : 'PDF attachment (optional)'}</span>
          {pdf ? (
            <div className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3 dark:border-white/10">
              <FileText className="h-5 w-5 shrink-0 text-rose-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">{pdf.name}</span>
                <span className="block text-[11px] text-zinc-500">{(pdf.size / 1024).toFixed(0)} KB</span>
              </span>
              <button type="button" onClick={() => setPdf(null)} aria-label="Remove PDF" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3 py-4 text-sm font-bold text-zinc-700 hover:border-brand dark:border-white/15 dark:text-zinc-200">
              <FileText className="h-4 w-4" /> Choose PDF (max 8 MB)
              <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={pick} />
            </label>
          )}
        </div>

        {err && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          </p>
        )}
        <button type="submit" disabled={busy || (isFlight && !pdf)} className={`${btn} w-full py-3`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {busy ? 'Sending…' : 'Send email & approve'}
        </button>
      </form>
    </div>
  );
};

/* ------------------------------ order row ------------------------------ */

const OrderRow: React.FC<{ kind: Kind; o: any; onChanged: (m: Msg) => void }> = ({ kind, o, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(o.note || '');
  const [busy, setBusy] = useState('');
  const [approving, setApproving] = useState(false);
  const isForm = kind !== 'gift' && Array.isArray(o.details?.fields);
  const d = o.details || {};
  const s = STATUS[o.status] || STATUS.pending;
  const done = o.status === 'completed' || o.status === 'cancelled';

  const act = async (status: string) => {
    const ask = o.guest
      ? `Cancel ${o.ref}? This is a guest order paid by card (${o.userEmail}): refund ${naira(o.charge)} in the Bachs dashboard, then mark it refunded in Guest Orders.`
      : `Cancel ${o.ref} and return ${naira(o.charge)} to ${o.username}’s wallet?`;
    if (status === 'cancelled' && !window.confirm(ask)) return;
    setBusy(status);
    try {
      const r = await adminCatalogService.updateOrder(kind, o.id, status, note);
      onChanged({ tone: 'ok', text: `${o.ref}: ${r.data?.message || 'Updated.'}` });
    } catch (e) {
      onChanged({ tone: 'err', text: errText(e, 'Could not update the order.') });
    } finally {
      setBusy('');
    }
  };

  const rows: [string, string][] =
    isForm
      ? (Array.isArray(d.fields) ? d.fields : []).map((x: any) => [String(x.label), String(x.value)] as [string, string])
      : kind === 'gift'
      ? [
          ['Recipient', d.recipientName],
          ['Phone', d.recipientPhone],
          ['Address', `${d.address || ''}${d.city ? `, ${d.city}` : ''}`],
          ['Delivery date', d.deliveryDate || 'Any'],
          ['Card message', d.message || '—'],
          ['From', d.senderName || 'Anonymous'],
        ]
      : [
          ['Departure', d.departDate],
          ...(d.returnDate ? [['Return', d.returnDate] as [string, string]] : []),
          ['Passengers', (d.passengers || []).join(', ')],
          ['Phone', d.contactPhone],
          ['Email', d.contactEmail],
          ['Note', d.note || '—'],
        ];

  return (
    <div className="py-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
            {o.itemName}
            {o.quantity > 1 ? ` × ${o.quantity}` : ''}
          </span>
          <span className="block truncate text-xs text-zinc-500">
            {o.ref} · {o.guest ? `Guest · ${o.userEmail}` : o.username} · {naira(o.charge)} · {when(o.createdAt)}
          </span>
        </span>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${s.cls}`}>{s.label}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-3 rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03]">
          <div className="space-y-1.5 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <span className="w-28 shrink-0 text-zinc-500">{k}</span>
                <span className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">{v || '—'}</span>
              </div>
            ))}
          </div>
          {!done && isForm ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!!busy} onClick={() => setApproving(true)} className={`${btn} !px-3 !py-2 text-xs`}>
                <Send className="h-3.5 w-3.5" /> Approve &amp; send email
              </button>
              {o.status === 'pending' && (
                <button type="button" disabled={!!busy} onClick={() => act('processing')} className={btnGhost}>
                  {busy === 'processing' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Mark in progress
                </button>
              )}
              <button type="button" disabled={!!busy} onClick={() => act('cancelled')} className={`${btnGhost} border-rose-500/40 text-rose-600 dark:text-rose-400`}>
                {busy === 'cancelled' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cancel &amp; refund
              </button>
            </div>
          ) : !done ? (
            <>
              <label className="block">
                <span className={label}>Note for the user</span>
                <input
                  className={input}
                  maxLength={500}
                  placeholder={
                    kind === 'flight'
                      ? 'e.g. Ticket issued. Booking ref ABC123, sent to your email.'
                      : kind === 'esim'
                        ? 'e.g. Your eSIM QR code was sent to your email.'
                        : 'e.g. Delivered to Mrs Ade at 2:15pm.'
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {o.status === 'pending' && (
                  <button type="button" disabled={!!busy} onClick={() => act('processing')} className={btnGhost}>
                    {busy === 'processing' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Mark in progress
                  </button>
                )}
                <button type="button" disabled={!!busy} onClick={() => act('completed')} className={`${btnGhost} border-emerald-500/40 text-emerald-700 dark:text-emerald-400`}>
                  {busy === 'completed' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Mark completed
                </button>
                <button type="button" disabled={!!busy} onClick={() => act('cancelled')} className={`${btnGhost} border-rose-500/40 text-rose-600 dark:text-rose-400`}>
                  {busy === 'cancelled' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cancel &amp; refund
                </button>
              </div>
            </>
          ) : (
            <>
              {o.deliveredTo && (
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
                  <Mail className="h-4 w-4" /> Emailed to {o.deliveredTo}
                  {o.deliveredAt ? ` · ${when(o.deliveredAt)}` : ''}
                  {o.deliveryFile ? ` · ${o.deliveryFile}` : ''}
                </p>
              )}
              {o.note && <p className="text-sm text-zinc-600 dark:text-zinc-300">Note: {o.note}</p>}
            </>
          )}
        </div>
      )}
      {approving && (
        <ApproveModal
          kind={kind}
          o={o}
          onClose={() => setApproving(false)}
          onDone={(m) => {
            setApproving(false);
            onChanged(m);
          }}
        />
      )}
    </div>
  );
};

/* ------------------------------ page ------------------------------ */

export const AdminGiftsFlights: React.FC = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const kind: Kind = tab === 'flights' ? 'flight' : tab === 'esim' ? 'esim' : 'gift';
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any>(null);
  const [loadErr, setLoadErr] = useState('');
  const [seeding, setSeeding] = useState(false);
  const addSamples = async () => {
    setSeeding(true);
    try {
      const r = await adminCatalogService.addSamples(kind);
      setMsg({ tone: 'ok', text: r.data?.message || 'Sample items added.' });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not add the sample items.') });
    } finally {
      setSeeding(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const r = await adminCatalogService.get(kind, { status, search: search.trim() || undefined, page });
      // the API puts its fields at the top level: { success, items, orders, ... }
      const d = r.data?.items ? r.data : r.data?.data;
      if (!d?.items) throw new Error('Unexpected reply from the server.');
      setData(d);
      setLoadErr('');
    } catch (e) {
      setLoadErr(errText(e, 'Could not load gifts and flights.'));
    }
  }, [kind, status, search, page]);

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  useEffect(() => {
    setData(null);
    setLoadErr('');
    setStatus('all');
    setSearch('');
    setPage(1);
    setMsg(null);
  }, [kind]);

  const remove = async (it: any) => {
    if (!window.confirm(`Remove “${it.name}” from the list? Past orders are kept.`)) return;
    try {
      await adminCatalogService.deleteItem(kind, it.id);
      setMsg({ tone: 'ok', text: 'Removed.' });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not remove.') });
    }
  };

  const Icon = kind === 'gift' ? Gift : kind === 'esim' ? Cpu : PlaneTakeoff;
  const pages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <Icon className="h-6 w-6 text-brand" /> Gifts, Flights &amp; eSIM
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Set what users can buy and fulfil their orders. Users pay from their wallet when they order; cancelling an order refunds them.
        </p>
      </div>

      <div className="inline-flex rounded-2xl bg-zinc-100 p-1 dark:bg-white/5">
        {(['gifts', 'flights', 'esim'] as const).map((t) => {
          const on = t === (kind === 'gift' ? 'gifts' : kind === 'flight' ? 'flights' : 'esim');
          return (
            <button
              key={t}
              type="button"
              onClick={() => navigate(`/admin/gifts-flights/${t}`)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${on ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/10 dark:text-white' : 'text-zinc-500'}`}
            >
              {t === 'gifts' ? <Gift className="h-4 w-4" /> : t === 'esim' ? <Cpu className="h-4 w-4" /> : <PlaneTakeoff className="h-4 w-4" />}
              {t === 'gifts' ? 'Sending of Gifts' : t === 'esim' ? 'eSIM' : 'Flight Tickets'}
            </button>
          );
        })}
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
        </div>
      )}

      {!data && loadErr ? (
        <div className={`${card} flex flex-col items-center py-12 text-center`}>
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-3 max-w-md text-sm text-zinc-600 dark:text-zinc-300">{loadErr}</p>
          <button
            type="button"
            onClick={() => {
              setLoadErr('');
              load();
            }}
            className={`${btn} mt-4`}
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              ['Orders (30 days)', String(data.stats.orders)],
              ['Sales (30 days)', naira(data.stats.revenue)],
              ['To handle', String(data.stats.open)],
            ].map(([k, v]) => (
              <div key={k} className={`${card} !p-4`}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{k}</p>
                <p className="mt-1 text-lg font-black text-zinc-900 dark:text-white">{v}</p>
              </div>
            ))}
          </div>

          <div className={card}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">{kind === 'gift' ? 'Your gifts' : kind === 'esim' ? 'Your eSIM products' : 'Flight destinations'}</h2>
              <span className="flex flex-wrap justify-end gap-2">
              {kind !== 'gift' && (
                <button type="button" onClick={addSamples} disabled={seeding} className={btnGhost} title="Adds ready-made items you can edit; existing names are skipped">
                  {seeding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add sample items
                </button>
              )}
              <button type="button" onClick={() => setEditing(blank(kind))} className={btn}>
                <Plus className="h-4 w-4" /> {kind === 'gift' ? 'Upload gift' : kind === 'flight' ? 'Add destination' : 'List product'}
              </button>
              </span>
            </div>
            {data.items.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">
                {kind === 'gift'
                  ? 'No gifts yet. Upload your first gift with a photo and price, and users can start sending it.'
                  : kind === 'esim'
                    ? 'No eSIM products yet. List your first one with an image, price and the details buyers must fill in.'
                    : 'No destinations yet. Add a city with its airport code and fares; users then search and book flights to it.'}
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/5">
                {data.items.map((it: any) => (
                  <div key={it.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand/10">
                      {it.imageUrl ? <img src={photoUrl(it.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Icon className="h-5 w-5 text-brand" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                        {kind === 'flight' ? `${it.name}${it.code ? ` (${it.code})` : ''}` : it.name}
                        {!it.active && <span className="ml-2 rounded-full bg-zinc-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-500">Hidden</span>}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {kind === 'flight'
                          ? it.code
                            ? `${[['Economy', it.fares?.economy], ['Premium', it.fares?.premium], ['Business', it.fares?.business], ['First', it.fares?.first]]
                                .filter(([, v]) => Number(v) > 0)
                                .map(([k, v]) => `${k} ${naira(v)}`)
                                .join(' · ')}`
                            : 'Old flight listing: edit it to add an airport code'
                          : kind === 'esim'
                          ? `${it.fields?.length || 0} field${it.fields?.length === 1 ? '' : 's'} · ${it.delivery || 'No delivery time'}`
                          : kind === 'gift'
                          ? it.category || 'No category'
                          : `${it.name} · ${it.category || 'Economy'} · ${it.trip === 'return' ? 'Return' : 'One way'}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-black text-zinc-900 dark:text-white">{naira(it.price)}</span>
                    <button type="button" onClick={() => setEditing(it)} aria-label="Edit" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => remove(it)} aria-label="Remove" className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={card}>
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <h2 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Orders</h2>
              <select
                className={`${input} sm:w-44`}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All orders</option>
                <option value="pending">New</option>
                <option value="processing">In progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <div className="relative sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  className={`${input} pl-9`}
                  placeholder="User, item, name…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
            {data.orders.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">No orders found.</p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/5">
                {data.orders.map((o: any) => (
                  <OrderRow
                    key={`${o.id}-${o.status}`}
                    kind={kind}
                    o={o}
                    onChanged={(m) => {
                      setMsg(m);
                      load();
                    }}
                  />
                ))}
              </div>
            )}
            {pages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3 text-sm">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={btnGhost}>
                  Previous
                </button>
                <span className="text-zinc-500">
                  Page {page} of {pages}
                </span>
                <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={btnGhost}>
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {editing && (
        <ItemEditor
          kind={kind}
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={(m) => {
            setEditing(null);
            setMsg({ tone: 'ok', text: m });
            load();
          }}
        />
      )}
    </div>
  );
};

export default AdminGiftsFlights;
