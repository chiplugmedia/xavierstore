import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import {
  RefreshCw,
  KeyRound,
  Wallet,
  Globe2,
  Smartphone,
  ShoppingBag,
  Rocket,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  History,
  Save,
  Pencil,
  Ban,
  Eye,
  EyeOff,
} from 'lucide-react';

type Product = 'numbers' | 'logs' | 'smm';
type CatalogType = 'countries' | 'numbers' | 'logs' | 'smm' | 'orders';

const ORDER_STATUS_CLS: Record<string, string> = {
  completed: 'text-emerald-600 dark:text-emerald-400',
  refunded: 'text-slate-500',
  failed: 'text-slate-500',
  partial: 'text-sky-600 dark:text-sky-400',
  review: 'text-amber-600 dark:text-amber-400 font-bold',
};

const PRODUCT_META: Record<Product, { label: string; icon: React.ElementType; desc: string }> = {
  numbers: { label: 'Buy Numbers', icon: Smartphone, desc: 'Virtual numbers for OTP (US excluded)' },
  logs: { label: 'Buy Accounts', icon: ShoppingBag, desc: 'Managed on its own page' },
  smm: { label: 'Boost Socials', icon: Rocket, desc: 'Followers, likes, views (SMM)' },
};
/** Products managed on this page. Buy Accounts (Sujan Department) has its own page: /admin/buy-accounts */
const CF_PRODUCTS: Product[] = ['numbers', 'smm'];

const naira = (n: any) =>
  n === null || n === undefined || n === '' ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const when = (d: any) => (d ? new Date(d).toLocaleString() : 'Never');

const card = 'bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-5 sm:p-6 shadow-sm';
const label = 'block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5';
const input =
  'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-slate-900 dark:focus:border-brand';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-50 dark:bg-brand dark:text-white';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-transform active:scale-[0.97] disabled:opacity-50 dark:border-white/10 dark:text-slate-200';

const Switch: React.FC<{ on: boolean; onChange: () => void; disabled?: boolean; label?: string }> = ({ on, onChange, disabled, label: aria }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={aria}
    disabled={disabled}
    onClick={onChange}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/15'}`}
  >
    <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
  </button>
);

export const CodedFone: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // settings form
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState<Record<Product, boolean>>({ numbers: false, logs: false, smm: false });
  const [revealing, setRevealing] = useState<Product | null>(null);

  // sync
  const [syncSel, setSyncSel] = useState<Product[]>(CF_PRODUCTS);
  const [syncing, setSyncing] = useState(false);
  const [syncResults, setSyncResults] = useState<any[] | null>(null);

  // balances
  const [balances, setBalances] = useState<any[] | null>(null);
  const [balLoading, setBalLoading] = useState(false);

  // catalog
  const [tab, setTab] = useState<CatalogType>('numbers');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('');
  const [country, setCountry] = useState<{ id: number; name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [catalog, setCatalog] = useState<any>({ items: [], total: 0, pages: 1, categories: [] });
  const [catLoading, setCatLoading] = useState(false);
  const [editing, setEditing] = useState<{ id: any; value: string } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => setFlash({ type, text });

  const loadOverview = useCallback(async () => {
    try {
      const res = await adminService.getCodedfone();
      const d = res.data?.data || res.data;
      setOverview(d);
      setForm({
        numbers_api_key: '',
        smm_api_key: '',
        numbers_markup: d.settings.numbers_markup,
        smm_markup: d.settings.smm_markup,
        auto_sync: d.settings.auto_sync,
        sync_interval_minutes: d.settings.sync_interval_minutes,
      });
    } catch (e: any) {
      notify('err', e.message || 'Failed to load CodedFone settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatLoading(true);
    try {
      const res = await adminService.getCodedfoneCatalog({
        type: tab,
        search: search || undefined,
        status,
        category: category || undefined,
        country: tab === 'numbers' && country ? country.id : undefined,
        page,
        limit: 25,
      });
      setCatalog(res.data?.data || res.data);
    } catch (e: any) {
      notify('err', e.message || 'Failed to load catalog.');
    } finally {
      setCatLoading(false);
    }
  }, [tab, search, status, category, country, page]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const t = setTimeout(loadCatalog, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [loadCatalog, search]);

  const switchTab = (t: CatalogType) => {
    setTab(t);
    setPage(1);
    setCategory('');
    setSearch('');
    setEditing(null);
    setStatus('all');
    if (t !== 'numbers') setCountry(null);
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'saveSettings', ...form });
      notify('ok', res.data?.message || 'Saved.');
      await loadOverview();
      loadCatalog();
    } catch (e: any) {
      notify('err', e.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const toggleKeyVisibility = async (product: Product) => {
    if (showKey[product]) {
      setShowKey((v) => ({ ...v, [product]: false }));
      return;
    }
    // Nothing typed but a key is saved: fetch the saved key so the eye shows it
    if (!form[`${product}_api_key`] && overview?.settings?.[`${product}_api_key`]) {
      setRevealing(product);
      try {
        const res = await adminService.codedfoneAction({ action: 'revealKey', product });
        setForm((f: any) => ({ ...f, [`${product}_api_key`]: res.data?.key || '' }));
      } catch (e: any) {
        notify('err', e.message || 'Could not load the saved key.');
        return;
      } finally {
        setRevealing(null);
      }
    }
    setShowKey((v) => ({ ...v, [product]: true }));
  };

  const clearKey = async (product: Product) => {
    if (!window.confirm(`Remove the ${PRODUCT_META[product].label} API key?`)) return;
    try {
      await adminService.codedfoneAction({ action: 'clearKey', product });
      notify('ok', 'API key removed.');
      loadOverview();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  // Polls the overview until the background sync finishes, then shows the new log rows.
  const watchSync = useCallback(
    async (afterLogId: number) => {
      setSyncing(true);
      try {
        for (let i = 0; i < 240; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          const res = await adminService.getCodedfone();
          const d = res.data?.data || res.data;
          setOverview(d);
          const fresh = (d.logs || []).filter((l: any) => Number(l.id) > afterLogId && l.product !== 'logs');
          setSyncResults(
            fresh
              .slice()
              .reverse()
              .map((l: any) => ({ ...l, message: l.message || (l.status === 'running' ? 'Importing…' : '') }))
          );
          if (!d.syncRunning) {
            const failed = fresh.filter((l: any) => l.status === 'failed').length;
            notify(failed ? 'err' : 'ok', failed ? `Import finished with ${failed} failure(s).` : 'Catalog imported from CodedFone.');
            loadCatalog();
            break;
          }
        }
      } catch (e: any) {
        notify('err', e.message || 'Lost track of the sync. Refresh to see its status.');
      } finally {
        setSyncing(false);
      }
    },
    [loadCatalog]
  );

  const runSync = async () => {
    if (!syncSel.length) return;
    setSyncResults(null);
    const lastId = Math.max(0, ...(overview?.logs || []).map((l: any) => Number(l.id)));
    try {
      const res = await adminService.codedfoneAction({ action: 'sync', products: syncSel });
      notify('ok', res.data?.message || 'Import started.');
      watchSync(lastId);
    } catch (e: any) {
      notify('err', e.message || 'Could not start the import.');
    }
  };

  // If a sync is already running when the page opens (e.g. cron or another tab), follow it
  const [resumed, setResumed] = useState(false);
  useEffect(() => {
    if (resumed || !overview) return;
    setResumed(true);
    if (overview.syncRunning) {
      const running = (overview.logs || []).filter((l: any) => l.status === 'running').map((l: any) => Number(l.id));
      watchSync(running.length ? Math.min(...running) - 1 : 0);
    }
  }, [overview, resumed, watchSync]);

  const checkBalances = async () => {
    setBalLoading(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'balance' });
      setBalances(res.data?.balances || []);
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setBalLoading(false);
    }
  };

  const rowId = (row: any) => (tab === 'logs' || tab === 'smm' ? row.sku : row.id);

  const orderAction = async (id: number, action: 'refreshOrder' | 'resolveOrder', resolution?: 'refund' | 'complete') => {
    if (resolution === 'refund' && !window.confirm('Refund this order to the user’s wallet? Check on CodedFone first that it was not delivered.')) return;
    if (resolution === 'complete' && !window.confirm('Mark this order completed (no refund)?')) return;
    try {
      const res = await adminService.codedfoneAction({ action, id, resolution });
      notify('ok', res.data?.message || 'Done.');
      loadCatalog();
      loadOverview();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const toggleRow = async (row: any) => {
    const next = !Number(row.is_active);
    setCatalog((c: any) => ({ ...c, items: c.items.map((r: any) => (rowId(r) === rowId(row) ? { ...r, is_active: next ? 1 : 0 } : r)) }));
    try {
      await adminService.codedfoneAction({ action: 'toggle', type: tab, id: rowId(row), is_active: next });
    } catch (e: any) {
      notify('err', e.message);
      loadCatalog();
    }
  };

  const toggleCategory = async (on: boolean) => {
    if (!category) return;
    try {
      const res = await adminService.codedfoneAction({ action: 'toggleGroup', type: tab, category, is_active: on });
      notify('ok', res.data?.message || 'Updated.');
      loadCatalog();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const savePrice = async (row: any, value: string | null) => {
    try {
      await adminService.codedfoneAction({ action: 'setPrice', type: tab, id: rowId(row), price: value === '' ? null : value });
      setEditing(null);
      loadCatalog();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const s = overview?.settings;
  const counts = overview?.counts;

  const statTiles = [
    { key: 'countries', label: 'Countries', icon: Globe2 },
    { key: 'numbers', label: 'Number services', icon: Smartphone },
    { key: 'smm', label: 'Boost services', icon: Rocket },
  ];

  const priceCell = (row: any) => {
    const base = tab === 'smm' ? row.price_per_1000 : row.price;
    const custom = tab === 'smm' ? row.custom_price_per_1000 : row.custom_price;
    if (editing && editing.id === rowId(row)) {
      return (
        <div className="flex items-center gap-1.5">
          <input
            autoFocus
            type="number"
            min={0}
            value={editing.value}
            onChange={(e) => setEditing({ id: editing.id, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') savePrice(row, editing.value);
              if (e.key === 'Escape') setEditing(null);
            }}
            className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-white/5"
            placeholder={String(base ?? '')}
          />
          <button type="button" onClick={() => savePrice(row, editing.value)} className="rounded-lg bg-brand p-1.5 text-white dark:bg-brand dark:text-white" aria-label="Save price">
            <Save className="h-3 w-3" />
          </button>
          <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 p-1.5 dark:border-white/10" aria-label="Cancel">
            <X className="h-3 w-3" />
          </button>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <span className={`font-bold ${custom !== null && custom !== undefined ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
          {naira(custom ?? base)}
        </span>
        {custom !== null && custom !== undefined && (
          <button type="button" onClick={() => savePrice(row, null)} className="text-[10px] font-semibold text-slate-400 underline" title="Use markup price">
            reset
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditing({ id: rowId(row), value: String(custom ?? base ?? '') })}
          className="rounded-md p-1 text-slate-400"
          aria-label="Set custom price"
        >
          <Pencil className="h-3 w-3" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <ol className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <li><Link to="/admin">Dashboard</Link></li>
              <li className="text-slate-400 dark:text-slate-600">/</li>
              <li>Service Provider</li>
              <li className="text-slate-400 dark:text-slate-600">/</li>
              <li className="font-medium text-slate-900 dark:text-white">SMM Panel</li>
            </ol>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white">CodedFone Catalog</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Numbers and boost services are imported automatically from CodedFone. US numbers are never imported. Buy Accounts has its own page under Service Provider.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={checkBalances} disabled={balLoading} className={btnGhost}>
              <Wallet className="h-4 w-4" /> {balLoading ? 'Checking…' : 'Provider balance'}
            </button>
            <button type="button" onClick={runSync} disabled={syncing || !syncSel.length} className={btnPrimary}>
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing…' : 'Sync now'}
            </button>
          </div>
        </div>
      </div>

      {flash && (
        <div className="px-4 sm:px-6 lg:px-8">
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm shadow-sm ${
              flash.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400'
            }`}
          >
            <span className="flex items-center gap-3">
              {flash.type === 'ok' ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertCircle className="h-5 w-5 shrink-0" />}
              {flash.text}
            </span>
            <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {statTiles.map((t) => {
          const Icon = t.icon;
          const c = counts?.[t.key];
          return (
            <div key={t.key} className={card}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{t.label}</span>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{loading ? '…' : (c?.live ?? 0).toLocaleString()}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">live of {(c?.total ?? 0).toLocaleString()} imported</p>
            </div>
          );
        })}
      </div>

      {balances && (
        <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:px-8">
          {balances.filter((b) => b.product !== 'logs').map((b) => (
            <div key={b.product} className={card}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {PRODUCT_META[b.product as Product].label} wallet
              </p>
              <p className={`mt-1 text-xl font-black ${b.error ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>
                {b.error ? b.error : naira(b.balance)}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
        {/* Settings */}
        <form onSubmit={saveSettings} className={`${card} space-y-5 lg:col-span-3`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/5 text-slate-900 dark:bg-white/10 dark:text-white">
              <KeyRound className="h-4 w-4" />
            </span>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">API keys & pricing</h5>
          </div>

          {CF_PRODUCTS.map((p) => {
            const Icon = PRODUCT_META[p].icon;
            const current = s?.[`${p}_api_key`];
            return (
              <div key={p} className="rounded-2xl border border-slate-200 p-4 dark:border-white/5">
                <div className="mb-3 flex items-center gap-2">
                  <Icon className="h-4 w-4 text-slate-500" />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{PRODUCT_META[p].label}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">— {PRODUCT_META[p].desc}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className={label}>API key {current && <span className="normal-case tracking-normal text-emerald-600">({current} saved)</span>}</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showKey[p] ? 'text' : 'password'}
                          autoComplete="off"
                          spellCheck={false}
                          className={`${input} pr-11 ${showKey[p] ? 'font-mono text-xs' : ''}`}
                          placeholder={current ? 'Leave blank to keep current key' : 'Paste API key'}
                          value={form[`${p}_api_key`] || ''}
                          onChange={(e) => setForm({ ...form, [`${p}_api_key`]: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => toggleKeyVisibility(p)}
                          disabled={revealing === p}
                          aria-label={showKey[p] ? 'Hide API key' : 'Show API key'}
                          aria-pressed={showKey[p]}
                          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 disabled:opacity-50 dark:text-slate-400"
                        >
                          {revealing === p ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : showKey[p] ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {current && (
                        <button type="button" onClick={() => clearKey(p)} className="rounded-xl border border-slate-200 px-3 text-rose-500 dark:border-white/10" aria-label="Remove key">
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className={label}>Markup %</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step="0.5"
                      className={input}
                      value={form[`${p}_markup`] ?? ''}
                      onChange={(e) => setForm({ ...form, [`${p}_markup`]: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/5">
            <div className="flex items-center gap-3">
              <Switch on={!!form.auto_sync} onChange={() => setForm({ ...form, auto_sync: !form.auto_sync })} label="Auto sync" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Automatic import</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Runs from the system cron (/api/cron/all)</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Every</span>
              <input
                type="number"
                min={5}
                max={10080}
                className={`${input} w-24`}
                value={form.sync_interval_minutes ?? 60}
                onChange={(e) => setForm({ ...form, sync_interval_minutes: e.target.value })}
              />
              <span className="text-xs text-slate-500">min</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">Saving recalculates every sell price from the provider cost.</p>
            <button type="submit" disabled={saving} className={btnPrimary}>
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>

        {/* Sync panel */}
        <div className={`${card} space-y-4 lg:col-span-2`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/5 text-slate-900 dark:bg-white/10 dark:text-white">
              <RefreshCw className="h-4 w-4" />
            </span>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">Import catalog</h5>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Last sync: {when(s?.last_sync_at)}</p>
          <div className="space-y-2">
            {CF_PRODUCTS.map((p) => (
              <label key={p} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-white/5">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-slate-900 dark:accent-brand"
                  checked={syncSel.includes(p)}
                  onChange={() => setSyncSel(syncSel.includes(p) ? syncSel.filter((x) => x !== p) : [...syncSel, p])}
                />
                <span className="font-semibold text-slate-900 dark:text-white">{PRODUCT_META[p].label}</span>
                {!s?.[`${p}_api_key`] && <span className="ml-auto text-[10px] font-bold uppercase text-amber-500">no key</span>}
              </label>
            ))}
          </div>
          <button type="button" onClick={runSync} disabled={syncing || !syncSel.length} className={`${btnPrimary} w-full`}>
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Importing… this can take a few minutes' : 'Import selected now'}
          </button>
          {syncResults && (
            <div className="space-y-2">
              {syncResults.map((r) => (
                <div key={r.product} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5">
                  <p className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                    {PRODUCT_META[r.product as Product]?.label}
                    <span className={r.status === 'success' ? 'text-emerald-500' : r.status === 'failed' ? 'text-rose-500' : 'text-amber-500'}>{r.status}</span>
                  </p>
                  <p className="mt-1 text-slate-500 dark:text-slate-400">
                    {r.status === 'success' ? `+${r.added} new · ${r.updated} updated · ${r.removed} gone · ${r.message}` : r.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Catalog browser */}
      <div className="px-4 sm:px-6 lg:px-8">
        <div className={card}>
          <div className="mb-4 flex flex-wrap gap-2">
            {([
              ['numbers', 'Numbers'],
              ['countries', 'Countries'],
              ['smm', 'Boost'],
              ['orders', 'User orders'],
            ] as [CatalogType, string][]).map(([t, l]) => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                  tab === t ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className={`${input} pl-9`}
                placeholder="Search name, code or category…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select className={`${input} sm:w-40`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {tab === 'orders' ? (
                <>
                  <option value="all">All orders</option>
                  <option value="review">Needs review</option>
                  <option value="open">Open</option>
                  <option value="completed">Completed</option>
                  <option value="partial">Partial</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                </>
              ) : (
                <>
                  <option value="all">All</option>
                  <option value="active">Live</option>
                  <option value="inactive">Disabled</option>
                  <option value="unavailable">Gone from provider</option>
                </>
              )}
            </select>
            {(tab === 'logs' || tab === 'smm') && (
              <select className={`${input} sm:w-56`} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">All categories</option>
                {(catalog.categories || []).map((c: string) => (
                  <option key={c} value={c}>{c || '(none)'}</option>
                ))}
              </select>
            )}
          </div>

          {tab === 'numbers' && country && (
            <div className="mb-3 flex items-center gap-2 text-sm">
              <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white dark:bg-brand dark:text-white">{country.name}</span>
              <button type="button" className="text-xs font-semibold text-slate-500 underline" onClick={() => { setCountry(null); setPage(1); }}>
                show all countries
              </button>
            </div>
          )}
          {(tab === 'logs' || tab === 'smm') && category && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Whole category:</span>
              <button type="button" className={btnGhost + ' !py-1.5 !text-xs'} onClick={() => toggleCategory(true)}>Enable all</button>
              <button type="button" className={btnGhost + ' !py-1.5 !text-xs'} onClick={() => toggleCategory(false)}>Disable all</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-widest text-slate-500 dark:border-white/5 dark:text-slate-400">
                  {tab === 'countries' && (<><th className="py-2 pr-3">Country</th><th className="py-2 pr-3">Server ID</th><th className="py-2 pr-3">Services</th></>)}
                  {tab === 'numbers' && (<><th className="py-2 pr-3">Service</th><th className="py-2 pr-3">Country</th><th className="py-2 pr-3">Cost</th><th className="py-2 pr-3">Sell price</th><th className="py-2 pr-3">Stock</th></>)}
                  {tab === 'logs' && (<><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Cost</th><th className="py-2 pr-3">Sell price</th><th className="py-2 pr-3">Stock</th></>)}
                  {tab === 'smm' && (<><th className="py-2 pr-3">Service</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Cost /1k</th><th className="py-2 pr-3">Sell /1k</th><th className="py-2 pr-3">Min–Max</th></>)}
                  {tab === 'orders' && (<><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">User</th><th className="py-2 pr-3">Details</th><th className="py-2 pr-3">Charged / Cost</th><th className="py-2 pr-3">Status</th></>)}
                  <th className="py-2 text-right">{tab === 'orders' ? 'Actions' : 'Enabled'}</th>
                </tr>
              </thead>
              <tbody className={catLoading ? 'opacity-50' : ''}>
                {catalog.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      {catLoading ? 'Loading…' : 'Nothing here yet. Add API keys and run an import.'}
                    </td>
                  </tr>
                )}
                {catalog.items.map((row: any) => {
                  const gone = tab !== 'orders' && !Number(row.is_available);
                  return (
                    <tr key={rowId(row)} className={`border-b border-slate-100 dark:border-white/5 ${gone ? 'opacity-50' : ''}`}>
                      {tab === 'countries' && (
                        <>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                            <button type="button" className="text-left underline-offset-2" onClick={() => { switchTab('numbers'); setCountry({ id: row.id, name: row.name }); }}>
                              {row.name}
                            </button>
                            {gone && <span className="ml-2 text-[10px] font-bold uppercase text-rose-500">gone</span>}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">{row.id}</td>
                          <td className="py-2.5 pr-3">{row.services}</td>
                        </>
                      )}
                      {tab === 'numbers' && (
                        <>
                          <td className="py-2.5 pr-3">
                            <span className="font-semibold text-slate-900 dark:text-white">{row.name}</span>
                            <span className="ml-2 font-mono text-[10px] text-slate-400">{row.service_code}</span>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                            {row.country}
                            {!Number(row.country_active) && <span className="ml-1 text-[10px] text-rose-500">(country off)</span>}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-500">{naira(row.cost)}</td>
                          <td className="py-2.5 pr-3">{priceCell(row)}</td>
                          <td className="py-2.5 pr-3 text-slate-500">{Number(row.stock).toLocaleString()}</td>
                        </>
                      )}
                      {tab === 'logs' && (
                        <>
                          <td className="max-w-[280px] py-2.5 pr-3">
                            <p className="truncate font-semibold text-slate-900 dark:text-white" title={row.name}>{row.name}</p>
                            <p className="font-mono text-[10px] text-slate-400">{row.sku}</p>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.category}</td>
                          <td className="py-2.5 pr-3 text-slate-500">{naira(row.cost)}</td>
                          <td className="py-2.5 pr-3">{priceCell(row)}</td>
                          <td className="py-2.5 pr-3">
                            {Number(row.in_stock) ? (
                              <span className="text-emerald-600 dark:text-emerald-400">{Number(row.stock) === -1 ? 'Available' : row.stock}</span>
                            ) : (
                              <span className="text-rose-500">Sold out</span>
                            )}
                          </td>
                        </>
                      )}
                      {tab === 'smm' && (
                        <>
                          <td className="max-w-[300px] py-2.5 pr-3">
                            <p className="truncate font-semibold text-slate-900 dark:text-white" title={row.name}>{row.name}</p>
                            <p className="font-mono text-[10px] text-slate-400">
                              {row.sku}
                              {!Number(row.orderable) && <span className="ml-2 font-sans font-bold uppercase text-amber-500">{row.type} · not orderable</span>}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.category}</td>
                          <td className="py-2.5 pr-3 text-slate-500">{naira(row.cost_per_1000)}</td>
                          <td className="py-2.5 pr-3">{priceCell(row)}</td>
                          <td className="py-2.5 pr-3 text-xs text-slate-500">{Number(row.min_qty).toLocaleString()}–{Number(row.max_qty).toLocaleString()}</td>
                        </>
                      )}
                      {tab === 'orders' && (
                        <>
                          <td className="py-2.5 pr-3">
                            <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                              {row.product === 'smm' ? 'BST' : row.product === 'log' ? 'ACC' : 'NUM'}-{String(row.id).padStart(6, '0')}
                            </p>
                            <p className="text-[10px] text-slate-400">{when(row.created_at)}</p>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.username || '—'}</td>
                          <td className="max-w-[300px] py-2.5 pr-3">
                            <p className="truncate font-semibold text-slate-900 dark:text-white" title={row.item_name}>{row.item_name}</p>
                            <p className="truncate text-[10px] text-slate-400" title={row.link || row.phone || ''}>
                              {row.phone ? `+${row.phone}` : row.link || `qty ${row.quantity}`}
                              {row.code ? ` · code ${row.code}` : ''}
                              {row.provider_order_id ? ` · CF ${row.provider_order_id}` : ''}
                            </p>
                            {row.error && <p className="truncate text-[10px] text-rose-500" title={row.error}>{row.error}</p>}
                          </td>
                          <td className="py-2.5 pr-3 text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">{naira(row.charge)}</span>
                            <span className="text-slate-400"> / {naira(row.cost)}</span>
                            {Number(row.refund_amount) > 0 && <p className="text-[10px] text-slate-500">refunded {naira(row.refund_amount)}</p>}
                          </td>
                          <td className={`py-2.5 pr-3 text-xs capitalize ${ORDER_STATUS_CLS[row.status] || 'text-slate-600 dark:text-slate-300'}`}>
                            {String(row.status).replace('_', ' ')}
                          </td>
                        </>
                      )}
                      <td className="py-2.5 text-right">
                        {tab === 'orders' ? (
                          <div className="flex justify-end gap-1.5">
                            {['waiting', 'pending', 'in_progress'].includes(row.status) && (
                              <button type="button" onClick={() => orderAction(row.id, 'refreshOrder')} className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold dark:border-white/10">
                                Check
                              </button>
                            )}
                            {(row.status === 'review' || row.status === 'processing') && (
                              <>
                                <button type="button" onClick={() => orderAction(row.id, 'resolveOrder', 'refund')} className="rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-bold text-white">
                                  Refund
                                </button>
                                <button type="button" onClick={() => orderAction(row.id, 'resolveOrder', 'complete')} className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold dark:border-white/10">
                                  Mark done
                                </button>
                              </>
                            )}
                          </div>
                        ) : (
                          <Switch on={!!Number(row.is_active)} onChange={() => toggleRow(row)} label="Enable" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{catalog.total.toLocaleString()} item(s)</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>Page {page} of {catalog.pages}</span>
              <button type="button" disabled={page >= catalog.pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sync history */}
      <div className="px-4 sm:px-6 lg:px-8">
        <div className={card}>
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/5 text-slate-900 dark:bg-white/10 dark:text-white">
              <History className="h-4 w-4" />
            </span>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">Sync history</h5>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-widest text-slate-500 dark:border-white/5">
                  <th className="py-2 pr-3">Started</th><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Trigger</th>
                  <th className="py-2 pr-3">Status</th><th className="py-2 pr-3">New / Upd / Gone</th><th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.logs || []).filter((l: any) => l.product !== 'logs').length === 0 && (
                  <tr><td colSpan={6} className="py-6 text-center text-slate-500">No syncs yet.</td></tr>
                )}
                {(overview?.logs || []).filter((l: any) => l.product !== 'logs').map((l: any) => (
                  <tr key={l.id} className="border-b border-slate-100 dark:border-white/5">
                    <td className="py-2 pr-3 text-slate-500">{when(l.started_at)}</td>
                    <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">{PRODUCT_META[l.product as Product]?.label || l.product}</td>
                    <td className="py-2 pr-3 capitalize text-slate-500">{l.trigger_source}</td>
                    <td className={`py-2 pr-3 font-bold ${l.status === 'success' ? 'text-emerald-500' : l.status === 'failed' ? 'text-rose-500' : 'text-amber-500'}`}>{l.status}</td>
                    <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{l.added} / {l.updated} / {l.removed}</td>
                    <td className="max-w-[320px] truncate py-2 text-slate-500" title={l.message || ''}>{l.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodedFone;
