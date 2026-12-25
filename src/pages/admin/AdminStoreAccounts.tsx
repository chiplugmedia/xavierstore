import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Loader2, Package, Pencil, Plus, RotateCcw, Search, Store, Trash2, Upload, X } from 'lucide-react';
import { adminStoreAccountsService } from '../../services/api';
import { PlatformIcon, SOCIAL_BRANDS, isBrand } from '../../data/socialBrands';

/**
 * Admin → Store Accounts: social media accounts you stock yourself.
 * (Buy Accounts under Service Provider is the third-party supplier.)
 *  1. Add products: several at once, each with its own platform, name, price and description (what the buyer gets).
 *  2. Paste each product's accounts (in the same form, or later with Stock): one per line, or separated by an empty line for details over several lines.
 *  3. Users buy from Dashboard → Store Accounts; each account goes to exactly one buyer, instantly.
 * Login details are encrypted in the database; unsold ones show only a short preview here.
 */

type Product = { id: number; platform: string; name: string; category: string; description: string; price: number; active: boolean; sort: number; stock: number; sold: number };

const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113] sm:p-6';
const input =
  'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const label = 'mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400';
const naira = (n: any) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const when = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const platformName = (id: string) => (isBrand(id) ? SOCIAL_BRANDS[id].name : 'Other');
const PLATFORMS = [...Object.keys(SOCIAL_BRANDS), 'other'];

type Msg = { tone: 'ok' | 'err'; text: string } | null;
const Note: React.FC<{ msg: Msg; onClose: () => void }> = ({ msg, onClose }) =>
  msg ? (
    <div className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'}`}>
      {msg.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="flex-1">{msg.text}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

/* ---------------- product editor ---------------- */
const ProductModal: React.FC<{ initial: any; onClose: () => void; onSaved: (text: string) => void }> = ({ initial, onClose, onSaved }) => {
  const [f, setF] = useState<any>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s: any) => ({ ...s, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await adminStoreAccountsService.save({ ...f, price: Number(f.price), sort: Number(f.sort) || 0 });
      onSaved(r.data?.message || 'Saved.');
    } catch (e2) {
      setErr(errText(e2, 'Could not save.'));
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#111113]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-zinc-900 dark:text-white">{f.id ? 'Edit product' : 'Add a product'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={label}>Platform</span>
            <select className={input} value={f.platform} onChange={set('platform')}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {platformName(p)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={label}>Price per account (₦) *</span>
            <input className={input} required inputMode="decimal" value={f.price} onChange={set('price')} placeholder="2500" />
          </label>
        </div>
        <label className="block">
          <span className={label}>Name *</span>
          <input className={input} required maxLength={160} value={f.name} onChange={set('name')} placeholder="Instagram 1k followers, 2019, with email" />
        </label>
        <label className="block">
          <span className={label}>Category (optional)</span>
          <input className={input} maxLength={80} value={f.category} onChange={set('category')} placeholder="Aged accounts" />
        </label>
        <label className="block">
          <span className={label}>Description (optional)</span>
          <textarea className={`${input} min-h-[90px]`} maxLength={2000} value={f.description} onChange={set('description')} placeholder="What the buyer gets: login format, followers, country, 2FA…" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={label}>Order in the list</span>
            <input className={input} inputMode="numeric" value={f.sort} onChange={set('sort')} />
          </label>
          <label className="flex items-end gap-2 pb-2.5 text-sm text-zinc-700 dark:text-zinc-300">
            <input type="checkbox" checked={!!f.active} onChange={(e) => setF((s: any) => ({ ...s, active: e.target.checked }))} className="h-4 w-4 accent-[#2563EB]" />
            On sale
          </label>
        </div>
        {err && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">{err}</p>}
        <button type="submit" disabled={busy} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </button>
      </form>
    </div>
  );
};

/* ---------------- add several products at once ---------------- */
type Draft = { key: number; platform: string; name: string; category: string; description: string; price: string; active: boolean; accounts: string; mode: 'line' | 'block'; open: boolean };
let draftKey = 0;
const newDraft = (from?: Partial<Draft>): Draft => ({
  key: ++draftKey,
  platform: from?.platform || 'instagram',
  name: '',
  category: from?.category || '',
  description: '',
  price: '',
  active: true,
  accounts: '',
  mode: from?.mode || 'line',
  open: true,
});
const countAccounts = (d: Draft) => (d.mode === 'block' ? d.accounts.split(/\n\s*\n/) : d.accounts.split('\n')).map((x) => x.trim()).filter(Boolean).length;

const BulkAddModal: React.FC<{ onClose: () => void; onSaved: (text: string) => void }> = ({ onClose, onSaved }) => {
  const [rows, setRows] = useState<Draft[]>(() => [newDraft()]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const upd = (key: number, patch: Partial<Draft>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = () => setRows((all) => [...all.map((r) => ({ ...r, open: false })), newDraft(all[all.length - 1])]);
  const duplicate = (d: Draft) => setRows((all) => [...all.map((r) => ({ ...r, open: false })), { ...newDraft(d), name: d.name, description: d.description, price: d.price }]);
  const remove = (key: number) => setRows((all) => (all.length > 1 ? all.filter((r) => r.key !== key) : all));

  const save = async () => {
    setErr('');
    const bad = rows.findIndex((r) => r.name.trim().length < 2 || !(Number(r.price) > 0));
    if (bad >= 0) {
      setRows((all) => all.map((r, i) => ({ ...r, open: r.open || i === bad })));
      return setErr(`Product ${bad + 1}: enter a name and a price above ₦0.`);
    }
    setBusy(true);
    try {
      const r = await adminStoreAccountsService.saveMany(
        rows.map((d) => ({
          platform: d.platform,
          name: d.name.trim(),
          category: d.category.trim(),
          description: d.description.trim(),
          price: Number(d.price),
          active: d.active,
          accounts: d.accounts,
          mode: d.mode,
        }))
      );
      onSaved(r.data?.message || 'Products added.');
    } catch (e) {
      setErr(errText(e, 'Could not save the products.'));
    }
    setBusy(false);
  };

  const totalAccounts = rows.reduce((n, r) => n + countAccounts(r), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-[#111113]">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-white/10">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white">Add products</h2>
            <p className="text-xs text-zinc-500">Add as many as you like, each with its own description of what the buyer gets.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
          {rows.map((d, i) => {
            const n = countAccounts(d);
            return (
              <div key={d.key} className="rounded-2xl border border-zinc-200 dark:border-white/10">
                <div className="flex items-center gap-3 px-4 py-3">
                  <PlatformIcon id={d.platform} size="sm" />
                  <button type="button" onClick={() => upd(d.key, { open: !d.open })} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-bold text-zinc-900 dark:text-white">
                      {i + 1}. {d.name.trim() || 'New product'}
                    </span>
                    <span className="block truncate text-xs text-zinc-500">
                      {platformName(d.platform)} · {Number(d.price) > 0 ? naira(d.price) : 'No price'} · {n} account{n === 1 ? '' : 's'}
                    </span>
                  </button>
                  <button type="button" title="Duplicate" onClick={() => duplicate(d)} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
                    <Copy className="h-4 w-4" />
                  </button>
                  {rows.length > 1 && (
                    <button type="button" title="Remove" onClick={() => remove(d.key)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" onClick={() => upd(d.key, { open: !d.open })} className="rounded-lg p-1.5 text-zinc-500">
                    {d.open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>

                {d.open && (
                  <div className="space-y-3 border-t border-zinc-100 px-4 py-4 dark:border-white/10">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="block">
                        <span className={label}>Platform</span>
                        <select className={input} value={d.platform} onChange={(e) => upd(d.key, { platform: e.target.value })}>
                          {PLATFORMS.map((p) => (
                            <option key={p} value={p}>
                              {platformName(p)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block sm:col-span-2">
                        <span className={label}>Name *</span>
                        <input className={input} maxLength={160} value={d.name} onChange={(e) => upd(d.key, { name: e.target.value })} placeholder="Instagram 1k followers, 2019" />
                      </label>
                      <label className="block">
                        <span className={label}>Price per account (₦) *</span>
                        <input className={input} inputMode="decimal" value={d.price} onChange={(e) => upd(d.key, { price: e.target.value })} placeholder="2500" />
                      </label>
                      <label className="block">
                        <span className={label}>Category (optional)</span>
                        <input className={input} maxLength={80} value={d.category} onChange={(e) => upd(d.key, { category: e.target.value })} placeholder="Aged accounts" />
                      </label>
                      <label className="flex items-end gap-2 pb-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                        <input type="checkbox" checked={d.active} onChange={(e) => upd(d.key, { active: e.target.checked })} className="h-4 w-4 accent-[#2563EB]" />
                        On sale
                      </label>
                    </div>
                    <label className="block">
                      <span className={label}>Description: what the buyer gets</span>
                      <textarea
                        className={`${input} min-h-[80px]`}
                        maxLength={2000}
                        value={d.description}
                        onChange={(e) => upd(d.key, { description: e.target.value })}
                        placeholder={'e.g. Username, password, email and email password\nCreated 2019 · 1,000+ real followers · USA · no 2FA'}
                      />
                    </label>
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span className={`${label} !mb-0`}>Accounts for this product (optional: you can add them later with Stock)</span>
                        <span className="flex gap-1">
                          {(
                            [
                              ['line', 'One per line'],
                              ['block', 'Empty line between'],
                            ] as const
                          ).map(([k, t]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => upd(d.key, { mode: k })}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${d.mode === k ? 'bg-brand text-white' : 'border border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'}`}
                            >
                              {t}
                            </button>
                          ))}
                        </span>
                      </div>
                      <textarea
                        className={`${input} min-h-[90px] font-mono text-xs`}
                        value={d.accounts}
                        onChange={(e) => upd(d.key, { accounts: e.target.value })}
                        placeholder={d.mode === 'line' ? 'username|password|email|email password' : 'Username: user1\nPassword: pass1\n\nUsername: user2\nPassword: pass2'}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={add}
            disabled={rows.length >= 50}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand/30 py-3 text-sm font-bold text-brand hover:bg-brand/5 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Add another product
          </button>
        </div>

        <div className="border-t border-zinc-100 px-6 py-4 dark:border-white/10">
          {err && <p className="mb-3 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">{err}</p>}
          <button type="button" onClick={save} disabled={busy} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white disabled:opacity-50">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save {rows.length} product{rows.length === 1 ? '' : 's'}
            {totalAccounts ? ` with ${totalAccounts} account${totalAccounts === 1 ? '' : 's'}` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- stock manager ---------------- */
const StockModal: React.FC<{ p: Product; onClose: () => void; onChanged: (text: string) => void }> = ({ p, onClose, onChanged }) => {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'line' | 'block'>('line');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [stock, setStock] = useState<{ id: number; preview: string; createdAt: string }[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const loadStock = useCallback(async () => {
    try {
      const r = await adminStoreAccountsService.stock(p.id);
      setStock(r.data?.stock || []);
    } catch (e) {
      setStock([]);
      setErr(errText(e, 'Could not load the stock.'));
    }
  }, [p.id]);
  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const count = (mode === 'block' ? text.split(/\n\s*\n/) : text.split('\n')).map((s) => s.trim()).filter(Boolean).length;

  const add = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await adminStoreAccountsService.addStock(p.id, text, mode);
      setText('');
      onChanged(`${p.name}: ${r.data?.message || 'Accounts added.'}`);
      loadStock();
    } catch (e) {
      setErr(errText(e, 'Could not add the accounts.'));
    }
    setBusy(false);
  };

  const removePicked = async () => {
    if (!picked.size || !window.confirm(`Remove ${picked.size} unsold account${picked.size === 1 ? '' : 's'} from stock? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const r = await adminStoreAccountsService.deleteStock(p.id, [...picked]);
      setPicked(new Set());
      onChanged(`${p.name}: ${r.data?.message || 'Removed.'}`);
      loadStock();
    } catch (e) {
      setErr(errText(e, 'Could not remove.'));
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#111113]">
        <div className="flex items-center gap-3">
          <PlatformIcon id={p.platform} size="md" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-black text-zinc-900 dark:text-white">{p.name}</h2>
            <p className="text-xs text-zinc-500">
              {stock === null ? '…' : stock.length} in stock · {p.sold} sold · {naira(p.price)} each
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
          <p className="mb-2 text-sm font-bold text-zinc-900 dark:text-white">Add accounts</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {(
              [
                ['line', 'One account per line'],
                ['block', 'Separated by an empty line'],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${mode === k ? 'bg-brand text-white' : 'border border-zinc-200 text-zinc-700 dark:border-white/10 dark:text-zinc-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${input} min-h-[160px] font-mono text-xs`}
            placeholder={
              mode === 'line'
                ? 'username|password|email|email password\nuser2|pass2|mail2@example.com|mailpass2'
                : 'Username: user1\nPassword: pass1\nEmail: mail1@example.com\n\nUsername: user2\nPassword: pass2\nEmail: mail2@example.com'
            }
          />
          <p className="mt-1.5 text-[11px] text-zinc-500">Each account is sold to one buyer exactly as you type it. Accounts already in this product’s stock are skipped.</p>
          {err && <p className="mt-2 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-400">{err}</p>}
          <button type="button" onClick={add} disabled={busy || !count} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Add {count || ''} account{count === 1 ? '' : 's'}
          </button>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold text-zinc-900 dark:text-white">Unsold accounts</p>
            {picked.size > 0 && (
              <button type="button" onClick={removePicked} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600">
                <Trash2 className="h-3.5 w-3.5" /> Remove {picked.size}
              </button>
            )}
          </div>
          {stock === null ? (
            <p className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-brand" />
            </p>
          ) : stock.length === 0 ? (
            <p className="rounded-2xl bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500 dark:bg-white/[0.03]">No unsold accounts. Add some above.</p>
          ) : (
            <div className="max-h-64 divide-y divide-zinc-100 overflow-y-auto rounded-2xl border border-zinc-200 dark:divide-white/5 dark:border-white/10">
              <label className="flex items-center gap-3 bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-500 dark:bg-white/[0.03]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#2563EB]"
                  checked={picked.size === stock.length}
                  onChange={(e) => setPicked(e.target.checked ? new Set(stock.map((s) => s.id)) : new Set())}
                />
                Select all
              </label>
              {stock.map((s) => (
                <label key={s.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#2563EB]"
                    checked={picked.has(s.id)}
                    onChange={(e) =>
                      setPicked((cur) => {
                        const n = new Set(cur);
                        if (e.target.checked) n.add(s.id);
                        else n.delete(s.id);
                        return n;
                      })
                    }
                  />
                  <span className="flex-1 font-mono text-xs text-zinc-700 dark:text-zinc-300">{s.preview}</span>
                  <span className="text-[11px] text-zinc-400">{when(s.createdAt)}</span>
                </label>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-[11px] text-zinc-500">Only a short preview is shown: the full details are encrypted and revealed only to the buyer.</p>
        </div>
      </div>
    </div>
  );
};

/* ---------------- page ---------------- */
export const AdminStoreAccounts: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState<Msg>(null);
  const [editing, setEditing] = useState<any>(null);
  const [adding, setAdding] = useState(false);
  const [stockOf, setStockOf] = useState<Product | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminStoreAccountsService.get({ search: search.trim() || undefined, page });
      setData(r.data);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not load store accounts.') });
    }
  }, [search, page]);
  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const products: Product[] = data?.products || [];
  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.limit || 25))) : 1;

  const toggle = async (p: Product) => {
    setBusy(p.id);
    try {
      await adminStoreAccountsService.save({ ...p, active: !p.active });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not update.') });
    }
    setBusy(null);
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Delete “${p.name}” and its ${p.stock} unsold account${p.stock === 1 ? '' : 's'}? This cannot be undone.`)) return;
    setBusy(p.id);
    try {
      const r = await adminStoreAccountsService.remove(p.id);
      setMsg({ tone: 'ok', text: r.data?.message || 'Deleted.' });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not delete.') });
    }
    setBusy(null);
  };

  const refund = async (o: any) => {
    const note = window.prompt(`Refund ${naira(o.charge)} to ${o.username}'s wallet for ${o.ref}?\nOptional note for the buyer:`, '');
    if (note === null) return;
    setBusy(-o.id);
    try {
      const r = await adminStoreAccountsService.refund(o.id, note);
      setMsg({ tone: 'ok', text: `${o.ref}: ${r.data?.message || 'Refunded.'}` });
      load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not refund.') });
    }
    setBusy(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-zinc-900 dark:text-white">
            <Store className="h-6 w-6 text-brand" /> Store Accounts
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Accounts you stock yourself. Users buy them from Dashboard → Store Accounts and get the login details instantly. (Buy Accounts under Service Provider is the third-party supplier.)
          </p>
        </div>
        <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-2 self-start rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand/25">
          <Plus className="h-4 w-4" /> Add products
        </button>
      </div>

      <Note msg={msg} onClose={() => setMsg(null)} />

      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Products', products.length],
            ['In stock', products.reduce((n, p) => n + p.stock, 0)],
            ['Sold (30 days)', data.stats?.sold || 0],
            ['Revenue (30 days)', naira(data.stats?.revenue)],
          ].map(([k, v]) => (
            <div key={String(k)} className={card}>
              <p className="text-xs text-zinc-500">{k}</p>
              <p className="mt-1 text-xl font-black text-zinc-900 dark:text-white">{typeof v === 'number' ? v.toLocaleString() : v}</p>
            </div>
          ))}
        </div>
      )}

      {/* products */}
      <div className={card}>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Products</h2>
        {data === null ? (
          <p className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-brand" />
          </p>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <Package className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-500">No products yet. Click “Add products” to add one or more, each with its own description and accounts.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {products.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <PlatformIcon id={p.platform} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                    {p.name}
                    {!p.active && <span className="ml-2 rounded-full bg-zinc-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-500">Hidden</span>}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {platformName(p.platform)}
                    {p.category ? ` · ${p.category}` : ''} · {naira(p.price)} ·{' '}
                    <span className={p.stock ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'font-semibold text-rose-500'}>{p.stock} in stock</span> · {p.sold} sold
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setStockOf(p)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand">
                    <Upload className="h-3.5 w-3.5" /> Stock
                  </button>
                  <button type="button" title={p.active ? 'Hide from users' : 'Put on sale'} disabled={busy === p.id} onClick={() => toggle(p)} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5">
                    {p.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    title="Edit"
                    onClick={() => setEditing({ ...p, price: String(p.price), sort: String(p.sort) })}
                    className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" title="Delete" disabled={busy === p.id} onClick={() => remove(p)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* orders */}
      <div className={card}>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Sales</h2>
          <label className="relative block sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} placeholder="Username, product or SAC-…" className={`${input} pl-9`} />
          </label>
        </div>
        {!data?.orders?.length ? (
          <p className="py-8 text-center text-sm text-zinc-500">No sales yet.</p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-white/5">
            {data.orders.map((o: any) => (
              <div key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                <PlatformIcon id={o.platform} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                    {o.productName}
                    {o.quantity > 1 ? ` × ${o.quantity}` : ''}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {o.ref} · {o.username} · {naira(o.charge)} · {when(o.createdAt)}
                  </p>
                </div>
                {o.status === 'refunded' ? (
                  <span className="rounded-full bg-zinc-500/10 px-2.5 py-1 text-[11px] font-bold text-zinc-500">Refunded</span>
                ) : (
                  <>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Delivered</span>
                    <button type="button" disabled={busy === -o.id} onClick={() => refund(o)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/5">
                      <RotateCcw className="h-3.5 w-3.5" /> Refund
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage((n) => n - 1)} className="rounded-lg border border-zinc-200 px-3 py-1.5 disabled:opacity-40 dark:border-white/10">
              Previous
            </button>
            <span className="text-zinc-500">
              {page} / {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((n) => n + 1)} className="rounded-lg border border-zinc-200 px-3 py-1.5 disabled:opacity-40 dark:border-white/10">
              Next
            </button>
          </div>
        )}
      </div>

      {editing && (
        <ProductModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(t) => {
            setEditing(null);
            setMsg({ tone: 'ok', text: t });
            load();
          }}
        />
      )}
      {adding && (
        <BulkAddModal
          onClose={() => setAdding(false)}
          onSaved={(t) => {
            setAdding(false);
            setMsg({ tone: 'ok', text: t });
            load();
          }}
        />
      )}
      {stockOf && (
        <StockModal
          p={stockOf}
          onClose={() => {
            setStockOf(null);
            load();
          }}
          onChanged={(t) => setMsg({ tone: 'ok', text: t })}
        />
      )}
    </div>
  );
};

export default AdminStoreAccounts;
