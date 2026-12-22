import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  DownloadCloud,
  ListOrdered,
  Loader2,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { adminVtuService, type VtuItemKind } from '../../services/api';

/* ------------------------------------------------------------------ */
/* Admin price list for bills: one row per network / plan / provider.   */
/*  - Airtime, electricity, betting: Discount % (what the user pays of  */
/*    the amount), Cost % (what WhogoPay charges us), flat fee, min/max */
/*  - Data, cable plans, WAEC: fixed price and cost in ₦                */
/* ------------------------------------------------------------------ */

interface Item {
  id: number;
  kind: VtuItemKind;
  parent: string;
  code: string;
  name: string;
  logo: string | null;
  planType: string | null;
  size: string | null;
  validity: string | null;
  period: string | null;
  price: number | null;
  cost: number | null;
  discountPct: number | null;
  costPct: number | null;
  fee: number;
  min: number | null;
  max: number | null;
  enabled: boolean;
  available: boolean;
  plans?: number;
  network?: string;
}

type Tab = 'airtime' | 'data' | 'cable' | 'electricity' | 'exam' | 'betting';
const TABS: { id: Tab; label: string }[] = [
  { id: 'airtime', label: 'Airtime' },
  { id: 'data', label: 'Data' },
  { id: 'cable', label: 'Cable TV' },
  { id: 'electricity', label: 'Electricity' },
  { id: 'exam', label: 'Exam PINs' },
  { id: 'betting', label: 'Betting' },
];
const PCT: VtuItemKind[] = ['airtime', 'electricity', 'betting'];
const NAME_COL: Record<string, string> = { airtime: 'Network', electricity: 'Disco', betting: 'Platform', exam: 'Exam', cable: 'Name' };

const n = (v: number | null | undefined, d = 2) =>
  v === null || v === undefined ? '—' : Number(v).toLocaleString('en-NG', { minimumFractionDigits: d, maximumFractionDigits: d });
const pctTxt = (v: number | null | undefined) => (v === null || v === undefined ? '—' : String(Number(v)));
const errText = (e: any, f: string) => e?.response?.data?.error || e?.message || f;

const th = 'whitespace-nowrap px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const td = 'whitespace-nowrap px-4 py-3.5 text-center text-sm font-semibold text-zinc-800 dark:text-zinc-100';
const inputCls =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';
const labelCls = 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold active:scale-95 disabled:opacity-40';
const btnDark = `${btn} bg-brand text-white dark:bg-brand dark:text-white`;
const btnLine = `${btn} border border-zinc-200 text-zinc-800 dark:border-white/10 dark:text-zinc-200`;

/* ---------- on/off switch ---------- */
const Switch: React.FC<{ on: boolean; busy?: boolean; onChange: () => void; label: string }> = ({ on, busy, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={busy}
    onClick={onChange}
    className={`relative inline-flex h-8 w-[4.5rem] shrink-0 items-center rounded-full px-2.5 text-[11px] font-bold transition-colors disabled:opacity-50 ${
      on ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'bg-zinc-200 text-zinc-500 dark:bg-white/10 dark:text-zinc-400'
    }`}
  >
    <span className={on ? '' : 'ml-auto'}>{on ? 'On' : 'Off'}</span>
    <span
      className={`absolute top-1 h-6 w-6 rounded-full shadow transition-all ${on ? 'right-1 bg-white dark:bg-zinc-900' : 'left-1 bg-white dark:bg-zinc-300'}`}
    />
  </button>
);

/* ---------- edit / add dialog ---------- */
const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string; wide?: boolean }> = ({ label, children, hint, wide }) => (
  <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
    <span className={labelCls}>{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] text-zinc-400">{hint}</span>}
  </label>
);

const ItemDialog: React.FC<{
  kind: VtuItemKind;
  item: Item | null; // null = new
  parent?: string;
  networks: Item[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}> = ({ kind, item, parent, networks, onClose, onSaved }) => {
  const isPct = PCT.includes(kind);
  const [f, setF] = useState<Record<string, string>>(() => ({
    name: item?.name ?? '',
    code: item?.code ?? '',
    parent: item?.parent ?? parent ?? (kind === 'data' ? networks[0]?.code ?? '' : ''),
    price: item?.price != null ? String(item.price) : '',
    cost: item?.cost != null ? String(item.cost) : '',
    discountPct: item?.discountPct != null ? String(item.discountPct) : '100',
    costPct: item?.costPct != null ? String(item.costPct) : '100',
    fee: item ? String(item.fee ?? 0) : '0',
    min: item?.min != null ? String(item.min) : '',
    max: item?.max != null ? String(item.max) : '',
    validity: item?.validity ?? (kind === 'data' || kind === 'cable_plan' ? '30 days' : ''),
    planType: item?.planType ?? '',
    period: item?.period ?? '1',
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const data: Record<string, any> = { kind, name: f.name };
      if (item) data.id = item.id;
      else {
        data.code = f.code;
        if (kind === 'data' || kind === 'cable_plan') data.parent = f.parent;
      }
      if (isPct) Object.assign(data, { discountPct: f.discountPct, costPct: f.costPct, fee: f.fee || 0, min: f.min, max: f.max });
      if (kind === 'data' || kind === 'cable_plan' || kind === 'exam') Object.assign(data, { price: f.price, cost: f.cost === '' ? null : f.cost });
      if (kind === 'data' || kind === 'cable_plan') data.validity = f.validity;
      if (kind === 'data') data.planType = f.planType;
      if (kind === 'cable_plan') data.period = f.period;
      const res = await adminVtuService.saveItem(data);
      onSaved(res.data?.message || 'Saved.');
    } catch (e2) {
      setErr(errText(e2, 'Could not save.'));
    } finally {
      setBusy(false);
    }
  };

  // live example so the admin sees what Discount % means
  const ex = 1000;
  const exCharge = Math.ceil((ex * Number(f.discountPct || 100)) / 100 + Number(f.fee || 0));
  const exCost = (ex * Number(f.costPct || 100)) / 100;
  const profit = Number(f.price || 0) - Number(f.cost || 0);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <form onSubmit={save} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 dark:bg-[#111113] sm:rounded-3xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white">{item ? `Edit ${item.name}` : 'Add item'}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 active:scale-95">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'data' && !item && (
            <Field label="Network">
              <select value={f.parent} onChange={set('parent')} className={inputCls}>
                {networks.map((nw) => (
                  <option key={nw.code} value={nw.code}>
                    {nw.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label={kind === 'data' || kind === 'cable_plan' ? 'Plan name' : 'Name'} wide={!(kind === 'data' && !item)}>
            <input value={f.name} onChange={set('name')} className={inputCls} required maxLength={160} />
          </Field>
          {!item && (
            <Field label="WhogoPay code" hint={kind === 'data' ? 'The product_id of the plan' : kind === 'cable_plan' ? 'The bouquet code' : 'The id WhogoPay uses'}>
              <input value={f.code} onChange={set('code')} className={`${inputCls} font-mono`} required maxLength={60} />
            </Field>
          )}

          {isPct && (
            <>
              <Field label="Discount %" hint="User pays this % of the amount. 100 = face value, 98 = 2% off, 101 = 1% extra.">
                <input type="number" step="0.01" min="1" max="200" value={f.discountPct} onChange={set('discountPct')} className={inputCls} required />
              </Field>
              <Field label="Cost %" hint="What WhogoPay charges you, as % of the amount.">
                <input type="number" step="0.01" min="1" max="200" value={f.costPct} onChange={set('costPct')} className={inputCls} required />
              </Field>
              <Field label="Flat fee (₦)" hint="Added to every payment. Leave 0 for none.">
                <input type="number" step="1" min="0" value={f.fee} onChange={set('fee')} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Min (₦)">
                  <input type="number" step="1" min="0" value={f.min} onChange={set('min')} className={inputCls} />
                </Field>
                <Field label="Max (₦)">
                  <input type="number" step="1" min="0" value={f.max} onChange={set('max')} className={inputCls} />
                </Field>
              </div>
              <p className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-white/[0.03] dark:text-zinc-300 sm:col-span-2">
                For ₦{ex.toLocaleString()}: user pays <b>₦{exCharge.toLocaleString()}</b>, you pay ₦{exCost.toLocaleString()} →{' '}
                <b className={exCharge - exCost < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  {exCharge - exCost < 0 ? 'loss' : 'profit'} ₦{Math.abs(exCharge - exCost).toLocaleString()}
                </b>
              </p>
            </>
          )}

          {(kind === 'data' || kind === 'cable_plan' || kind === 'exam') && (
            <>
              <Field label="Price (₦)" hint="What the user pays">
                <input type="number" step="0.01" min="0" value={f.price} onChange={set('price')} className={inputCls} required />
              </Field>
              <Field label="Cost (₦)" hint="What WhogoPay charges you">
                <input type="number" step="0.01" min="0" value={f.cost} onChange={set('cost')} className={inputCls} />
              </Field>
              {f.cost !== '' && f.price !== '' && (
                <p className={`text-xs font-bold sm:col-span-2 ${profit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {profit < 0 ? `Loss of ₦${Math.abs(profit).toLocaleString()} per sale. Payments are blocked while the price is below cost.` : `Profit ₦${profit.toLocaleString()} per sale`}
                </p>
              )}
            </>
          )}
          {(kind === 'data' || kind === 'cable_plan') && (
            <Field label="Validity">
              <input value={f.validity} onChange={set('validity')} placeholder="30 days" className={inputCls} maxLength={40} />
            </Field>
          )}
          {kind === 'data' && (
            <Field label="Type">
              <input value={f.planType} onChange={set('planType')} placeholder="SME, Gifting, Corporate…" className={inputCls} maxLength={40} />
            </Field>
          )}
          {kind === 'cable_plan' && (
            <Field label="Months" hint="Sent to WhogoPay with the payment">
              <input type="number" min="1" max="24" value={f.period} onChange={set('period')} className={inputCls} />
            </Field>
          )}
        </div>

        {err && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" /> {err}
          </p>
        )}
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={onClose} className={`${btnLine} flex-1 py-3`}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={`${btnDark} flex-1 py-3`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
          </button>
        </div>
      </form>
    </div>
  );
};

/* ---------- bulk dialog ---------- */
const BulkDialog: React.FC<{ kind: VtuItemKind; parent?: string; label: string; onClose: () => void; onDone: (msg: string) => void }> = ({
  kind,
  parent,
  label,
  onClose,
  onDone,
}) => {
  const isPct = PCT.includes(kind);
  const [f, setF] = useState({ discountPct: '', costPct: '', fee: '', profit: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await adminVtuService.bulkItems(kind, { ...f, parent });
      onDone(res.data?.message || 'Updated.');
    } catch (e2) {
      setErr(errText(e2, 'Could not update.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <form onSubmit={go} className="w-full max-w-md rounded-t-3xl bg-white p-6 dark:bg-[#111113] sm:rounded-3xl">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white">Change all · {label}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 active:scale-95">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">Leave a box empty to keep it as it is.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {isPct ? (
            <>
              <Field label="Discount %">
                <input type="number" step="0.01" value={f.discountPct} onChange={(e) => setF({ ...f, discountPct: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Cost %">
                <input type="number" step="0.01" value={f.costPct} onChange={(e) => setF({ ...f, costPct: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Flat fee (₦)" wide>
                <input type="number" step="1" min="0" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} className={inputCls} />
              </Field>
            </>
          ) : (
            <Field label="Profit per sale (₦)" hint="Sets every price to its cost plus this amount." wide>
              <input type="number" step="1" min="0" value={f.profit} onChange={(e) => setF({ ...f, profit: e.target.value })} className={inputCls} />
            </Field>
          )}
        </div>
        {err && <p className="mt-4 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">{err}</p>}
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={onClose} className={`${btnLine} flex-1 py-3`}>
            Cancel
          </button>
          <button type="submit" disabled={busy || !Object.values(f).some((v) => v !== '')} className={`${btnDark} flex-1 py-3`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Apply to all
          </button>
        </div>
      </form>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const VtuPriceList: React.FC = () => {
  const [tab, setTab] = useState<Tab>('airtime');
  const [cablePlansFor, setCablePlansFor] = useState<Item | null>(null);
  const kind: VtuItemKind = tab === 'cable' && cablePlansFor ? 'cable_plan' : tab;
  const parent = kind === 'cable_plan' ? cablePlansFor?.code : undefined;

  const [rows, setRows] = useState<Item[] | null>(null);
  const [networks, setNetworks] = useState<Item[]>([]);
  const [netFilter, setNetFilter] = useState('all');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busy, setBusy] = useState<'sync' | 'import' | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [edit, setEdit] = useState<Item | 'new' | null>(null);
  const [bulk, setBulk] = useState(false);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    try {
      const res = await adminVtuService.items(kind, parent);
      setRows(res.data?.items || []);
    } catch (e) {
      setRows([]);
      setMsg({ tone: 'err', text: errText(e, 'Could not load the price list.') });
    }
  }, [kind, parent]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab === 'data') adminVtuService.items('airtime').then((r) => setNetworks(r.data?.items || [])).catch(() => {});
    setNetFilter('all');
    setQ('');
    setConfirmDel(null);
  }, [tab]);

  const toggle = async (it: Item) => {
    setBusyId(it.id);
    try {
      await adminVtuService.toggleItem(it.id, !it.enabled);
      setRows((r) => r?.map((x) => (x.id === it.id ? { ...x, enabled: !it.enabled } : x)) ?? r);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not switch it.') });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (it: Item) => {
    setBusyId(it.id);
    try {
      await adminVtuService.deleteItem(it.id);
      setRows((r) => r?.filter((x) => x.id !== it.id) ?? r);
      setMsg({ tone: 'ok', text: `${it.name} deleted.` });
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not delete.') });
    } finally {
      setBusyId(null);
      setConfirmDel(null);
    }
  };

  const sync = async () => {
    setBusy('sync');
    setMsg(null);
    try {
      const res = await adminVtuService.syncItems(kind === 'cable_plan' ? 'cable' : kind);
      setMsg({ tone: 'ok', text: res.data?.message || 'Imported.' });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not import from WhogoPay.') });
    } finally {
      setBusy(null);
    }
  };

  const importCable = async () => {
    if (!cablePlansFor) return;
    setBusy('import');
    setMsg(null);
    try {
      const res = await adminVtuService.importCable(cablePlansFor.code, '');
      setMsg({ tone: 'ok', text: res.data?.message || 'Imported.' });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not read bouquets for that card.') });
    } finally {
      setBusy(null);
    }
  };

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows || []).filter(
      (r) => (kind !== 'data' || netFilter === 'all' || r.parent === netFilter) && (!t || r.name.toLowerCase().includes(t) || r.code.toLowerCase().includes(t))
    );
  }, [rows, q, netFilter, kind]);

  const isPct = PCT.includes(kind);
  const tabLabel = kind === 'cable_plan' ? `${cablePlansFor?.name} plans` : TABS.find((t) => t.id === tab)!.label;

  const actions = (it: Item) => (
    <div className="flex items-center justify-center gap-1.5">
      {it.kind === 'cable' && (
        <button type="button" onClick={() => setCablePlansFor(it)} aria-label={`${it.name} plans`} className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800 active:scale-95 dark:bg-white/[0.06] dark:text-zinc-100">
          <ListOrdered className="h-4 w-4" />
        </button>
      )}
      <button type="button" onClick={() => setEdit(it)} aria-label={`Edit ${it.name}`} className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white active:scale-95 dark:bg-brand dark:text-white">
        <Pencil className="h-4 w-4" />
      </button>
      {confirmDel === it.id ? (
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => remove(it)} disabled={busyId === it.id} className="rounded-lg bg-rose-600 px-2.5 py-2 text-[11px] font-bold text-white active:scale-95">
            Delete
          </button>
          <button type="button" onClick={() => setConfirmDel(null)} className="rounded-lg px-2 py-2 text-[11px] font-bold text-zinc-500">
            No
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setConfirmDel(it.id)} aria-label={`Delete ${it.name}`} className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-600 active:scale-95 dark:border-rose-500/30 dark:text-rose-400">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  const status = (it: Item) => (
    <div className="flex flex-col items-center gap-1">
      <Switch on={it.enabled} busy={busyId === it.id} onChange={() => toggle(it)} label={`${it.name} on or off`} />
      {!it.available && <span className="text-[10px] font-bold text-amber-600">Not on WhogoPay</span>}
    </div>
  );

  const nameCell = (it: Item) => (
    <span className="inline-flex items-center gap-2">
      {it.logo && <img src={it.logo} alt="" className="h-6 w-6 rounded-md object-contain" loading="lazy" />}
      {it.name}
    </span>
  );

  const profitCell = (it: Item) => {
    if (it.price == null || it.cost == null) return <td className={td}>—</td>;
    const p = Number(it.price) - Number(it.cost);
    return <td className={`${td} ${p < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{n(p)}</td>;
  };

  const headers: string[] = isPct
    ? ['#', NAME_COL[kind], 'Code', 'Discount %', 'Cost %', 'Fee ₦', 'Min / Max', 'Status', 'Action']
    : kind === 'data'
    ? ['#', 'Network', 'Plan', 'Type', 'Code', 'Price', 'Cost', 'Profit', 'Validity', 'Status', 'Action']
    : kind === 'cable'
    ? ['#', 'Name', 'Code', 'Plans', 'Status', 'Action']
    : kind === 'cable_plan'
    ? ['#', 'Provider', 'Plan', 'Code', 'Price', 'Cost', 'Profit', 'Validity', 'Status', 'Action']
    : ['#', 'Exam', 'Code', 'Price', 'Cost', 'Profit', 'Status', 'Action'];

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="border-b border-zinc-100 p-5 dark:border-white/[0.06] sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Price list</h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Set the price of each network, plan and provider. Switch items off to hide them from users.
        </p>
        <div className="mt-4 flex gap-1 overflow-x-auto rounded-2xl bg-zinc-100 p-1 [scrollbar-width:none] dark:bg-white/[0.04]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setCablePlansFor(null);
                setMsg(null);
              }}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-white text-zinc-900 shadow-sm dark:bg-white dark:text-zinc-900' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-4 sm:px-6">
        {kind === 'cable_plan' && (
          <button type="button" onClick={() => setCablePlansFor(null)} className={btnLine}>
            <ArrowLeft className="h-4 w-4" /> Providers
          </button>
        )}
        <p className="mr-auto text-sm font-bold text-zinc-900 dark:text-white">
          {tabLabel} <span className="font-medium text-zinc-400">· {rows ? shown.length : '…'}</span>
        </p>
        {(kind === 'data' || kind === 'cable_plan') && (
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search plans" className={`${inputCls} w-44 py-2 pl-9`} />
          </label>
        )}
        {kind !== 'cable_plan' && (
          <button type="button" onClick={sync} disabled={!!busy} className={btnLine}>
            {busy === 'sync' ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadCloud className="h-4 w-4" />} Import from WhogoPay
          </button>
        )}
        {kind !== 'cable' && (
          <button type="button" onClick={() => setBulk(true)} className={btnLine}>
            <SlidersHorizontal className="h-4 w-4" /> Change all
          </button>
        )}
        <button type="button" onClick={() => setEdit('new')} disabled={kind === 'data' && !networks.length} className={btnDark}>
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {kind === 'data' && networks.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:px-6">
          {[{ code: 'all', name: 'All networks' }, ...networks].map((nw) => (
            <button
              key={nw.code}
              type="button"
              onClick={() => setNetFilter(nw.code)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                netFilter === nw.code ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white' : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
              }`}
            >
              {nw.name}
            </button>
          ))}
        </div>
      )}

      {kind === 'cable_plan' && (
        <div className="mx-4 mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-zinc-50 p-3 dark:bg-white/[0.03] sm:mx-6">
          <p className="min-w-[12rem] flex-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Bouquets come from WhogoPay’s catalogue. New bouquets are added with a starting price; your prices are kept.
          </p>
          <button type="button" onClick={importCable} disabled={!!busy} className={btnDark}>
            {busy === 'import' ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadCloud className="h-4 w-4" />} Refresh bouquets
          </button>
        </div>
      )}

      {msg && (
        <p
          className={`mx-4 mb-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold sm:mx-6 ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span className="flex-1">{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </p>
      )}

      {/* table */}
      <div className="overflow-x-auto border-t border-zinc-100 dark:border-white/[0.06]">
        <table className="w-full min-w-[760px] border-collapse">
          <thead className="bg-zinc-50 dark:bg-white/[0.02]">
            <tr>
              {headers.map((h) => (
                <th key={h} className={`${th} border-b border-zinc-100 dark:border-white/[0.06]`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
            {rows === null ? (
              <tr>
                <td colSpan={headers.length} className="py-12 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-zinc-400" />
                </td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-4 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  {kind === 'cable_plan' ? 'No plans yet. Import them with a smartcard above, or add one.' : 'Nothing here yet. Press “Import from WhogoPay”, or add one.'}
                </td>
              </tr>
            ) : (
              shown.map((it, i) => (
                <tr key={it.id} className={it.enabled ? '' : 'opacity-60'}>
                  <td className={`${td} text-left text-zinc-500`}>{i + 1}</td>
                  {isPct && (
                    <>
                      <td className={td}>{nameCell(it)}</td>
                      <td className={`${td} font-mono text-xs`}>{it.code}</td>
                      <td className={td}>{pctTxt(it.discountPct)}</td>
                      <td className={td}>{pctTxt(it.costPct)}</td>
                      <td className={td}>{it.fee ? n(it.fee, 0) : '0'}</td>
                      <td className={td}>
                        {n(it.min, 0)} / {n(it.max, 0)}
                      </td>
                    </>
                  )}
                  {kind === 'data' && (
                    <>
                      <td className={td}>{it.network || it.parent}</td>
                      <td className={`${td} max-w-[14rem] truncate`} title={it.name}>
                        {it.size || it.name}
                      </td>
                      <td className={td}>{it.planType || '—'}</td>
                      <td className={`${td} font-mono text-xs`}>{it.code}</td>
                      <td className={td}>{n(it.price)}</td>
                      <td className={td}>{n(it.cost)}</td>
                      {profitCell(it)}
                      <td className={td}>{it.validity || '—'}</td>
                    </>
                  )}
                  {kind === 'cable' && (
                    <>
                      <td className={td}>{nameCell(it)}</td>
                      <td className={`${td} font-mono text-xs`}>{it.code.toLowerCase()}</td>
                      <td className={td}>{it.plans ?? 0}</td>
                    </>
                  )}
                  {kind === 'cable_plan' && (
                    <>
                      <td className={td}>{cablePlansFor?.name}</td>
                      <td className={`${td} max-w-[14rem] truncate`} title={it.name}>
                        {it.name}
                      </td>
                      <td className={`${td} font-mono text-xs`}>{it.code}</td>
                      <td className={td}>{n(it.price)}</td>
                      <td className={td}>{n(it.cost)}</td>
                      {profitCell(it)}
                      <td className={td}>{it.validity || '—'}</td>
                    </>
                  )}
                  {kind === 'exam' && (
                    <>
                      <td className={td}>{it.name}</td>
                      <td className={`${td} font-mono text-xs`}>{it.code}</td>
                      <td className={td}>{n(it.price)}</td>
                      <td className={td}>{n(it.cost)}</td>
                      {profitCell(it)}
                    </>
                  )}
                  <td className={td}>{status(it)}</td>
                  <td className={td}>{actions(it)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {edit && (
        <ItemDialog
          kind={kind}
          item={edit === 'new' ? null : edit}
          parent={parent ?? (kind === 'data' && netFilter !== 'all' ? netFilter : undefined)}
          networks={networks}
          onClose={() => setEdit(null)}
          onSaved={(m) => {
            setEdit(null);
            setMsg({ tone: 'ok', text: m });
            load();
          }}
        />
      )}
      {bulk && (
        <BulkDialog
          kind={kind}
          parent={parent ?? (kind === 'data' && netFilter !== 'all' ? netFilter : undefined)}
          label={kind === 'data' && netFilter !== 'all' ? `${networks.find((x) => x.code === netFilter)?.name} data` : tabLabel}
          onClose={() => setBulk(false)}
          onDone={(m) => {
            setBulk(false);
            setMsg({ tone: 'ok', text: m });
            load();
          }}
        />
      )}
    </section>
  );
};

export default VtuPriceList;
