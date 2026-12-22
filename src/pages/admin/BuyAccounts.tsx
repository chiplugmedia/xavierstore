import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/api';
import { ShopViaCloneCard } from '../../components/admin/ShopViaCloneCard';
import {
  RefreshCw,
  KeyRound,
  Wallet,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  History,
  Save,
  Loader2,
  Ban,
  Eye,
  EyeOff,
  Plug,
  Layers,
  Percent,
  ClipboardList,
} from 'lucide-react';

/**
 * Admin → Service Provider → Buy Accounts
 * Social media accounts from two suppliers: Sujan Department (sku "sd-…") and ShopViaClone22 (sku "svc-…").
 * Uses the same backend as the SMM panel (/api/admin/codedfone, product "logs"),
 * scoped to accounts only.
 */

type Tab = 'products' | 'orders';

const ORDER_STATUS_CLS: Record<string, string> = {
  completed: 'text-emerald-600 dark:text-emerald-400',
  refunded: 'text-slate-500',
  failed: 'text-slate-500',
  partial: 'text-sky-600 dark:text-sky-400',
  review: 'text-amber-600 dark:text-amber-400 font-bold',
};

const naira = (n: any) =>
  n === null || n === undefined || n === '' ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const when = (d: any) => (d ? new Date(d).toLocaleString() : 'Never');

const card = 'bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-5 sm:p-6 shadow-sm';
const label = 'block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5';
const input =
  'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-brand dark:focus:border-brand';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-50 hover:bg-brand-600';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-transform active:scale-[0.97] disabled:opacity-50 dark:border-white/10 dark:text-slate-200';

const Switch: React.FC<{ on: boolean; onChange: () => void; label?: string }> = ({ on, onChange, label: aria }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={aria}
    onClick={onChange}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-white/15'}`}
  >
    <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
  </button>
);

export const BuyAccounts: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const notify = (type: 'ok' | 'err', text: string) => setFlash({ type, text });

  // connection form
  const [keyInput, setKeyInput] = useState('');
  const [markup, setMarkup] = useState<string>('');
  // which Sujan product field is the price ('' = detect automatically)
  const [priceField, setPriceField] = useState('');
  const [preview, setPreview] = useState<{ sample: any[]; fields: { path: string; example: string }[]; detected: string | null } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [saving, setSaving] = useState(false);

  // provider balance
  const [balance, setBalance] = useState<{ value: number | null; error: string | null } | null>(null);
  const [balLoading, setBalLoading] = useState(false);

  // sync
  const [syncing, setSyncing] = useState(false);

  // catalog / orders
  const [tab, setTab] = useState<Tab>('products');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [list, setList] = useState<any>({ items: [], total: 0, pages: 1, categories: [] });
  const [listLoading, setListLoading] = useState(false);
  // Sell-price boxes being typed in, by sku (saved on Enter / Save)
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingSku, setSavingSku] = useState<string | null>(null);
  const [openCreds, setOpenCreds] = useState<number | null>(null);

  const s = overview?.settings;
  const savedKey: string = s?.logs_api_key || '';
  const svcKey: string = s?.svc_api_key || '';
  const anyKey = !!savedKey || !!svcKey;
  const supplierOf = (sku: string) => (String(sku).startsWith('svc-') ? 'ShopViaClone22' : 'Sujan');
  const counts = overview?.counts?.logs;
  const accountSyncs = (overview?.logs || []).filter((l: any) => l.product === 'logs');
  const lastSync = accountSyncs[0];

  const loadOverview = useCallback(async () => {
    try {
      const res = await adminService.getCodedfone();
      const d = res.data?.data || res.data;
      setOverview(d);
      setMarkup(String(d.settings.logs_markup ?? ''));
      setPriceField(String(d.settings.logs_price_field || ''));
      return d;
    } catch (e: any) {
      notify('err', e.message || 'Failed to load Buy Accounts settings.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadList = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await adminService.getCodedfoneCatalog(
        tab === 'orders'
          ? { type: 'orders', product: 'log', search: search || undefined, status, page, limit: 25 }
          : { type: 'logs', search: search || undefined, status, category: category || undefined, page, limit: 25 }
      );
      setList(res.data?.data || res.data);
    } catch (e: any) {
      notify('err', e.message || 'Failed to load.');
    } finally {
      setListLoading(false);
    }
  }, [tab, search, status, category, page]);

  const checkBalance = useCallback(async () => {
    setBalLoading(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'balance' });
      const b = (res.data?.balances || []).find((x: any) => x.product === 'logs');
      setBalance(b ? { value: b.balance, error: b.error } : { value: null, error: 'No data' });
    } catch (e: any) {
      setBalance({ value: null, error: e.message || 'Failed' });
    } finally {
      setBalLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview().then((d) => {
      if (d?.settings?.logs_api_key) checkBalance();
    });
  }, [loadOverview, checkBalance]);

  useEffect(() => {
    const t = setTimeout(loadList, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [loadList, search]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setPage(1);
    setSearch('');
    setStatus('all');
    setCategory('');
    setDrafts({});
  };

  /* ---------------- connection ---------------- */

  const saveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    const typed = keyInput.trim();
    if (typed && !/^rs_/.test(typed)) {
      notify('err', 'Sujan Department keys start with “rs_”. Check you copied the right key.');
      return;
    }
    setSaving(true);
    try {
      const body: any = { action: 'saveSettings', logs_markup: markup, logs_price_field: priceField };
      if (typed) body.logs_api_key = typed;
      const res = await adminService.codedfoneAction(body);
      const check = res.data?.data?.keyCheck ?? res.data?.keyCheck;
      notify(check && check.ok === false ? 'err' : 'ok', res.data?.message || 'Saved.');
      setKeyInput('');
      setShowKey(false);
      await loadOverview();
      if (typed) checkBalance();
      loadList();
    } catch (e: any) {
      notify('err', e.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const toggleKeyVisibility = async () => {
    if (showKey) {
      setShowKey(false);
      return;
    }
    if (!keyInput && savedKey) {
      setRevealing(true);
      try {
        const res = await adminService.codedfoneAction({ action: 'revealKey', product: 'logs' });
        setKeyInput(res.data?.key || '');
      } catch (e: any) {
        notify('err', e.message || 'Could not load the saved key.');
        return;
      } finally {
        setRevealing(false);
      }
    }
    setShowKey(true);
  };

  const clearKey = async () => {
    if (!window.confirm('Remove the Sujan Department API key? Buy Accounts will stop working until a new key is added.')) return;
    try {
      await adminService.codedfoneAction({ action: 'clearKey', product: 'logs' });
      notify('ok', 'API key removed.');
      setBalance(null);
      setKeyInput('');
      loadOverview();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  /* ---------------- sync ---------------- */

  const watchSync = useCallback(
    async (afterLogId: number) => {
      setSyncing(true);
      try {
        for (let i = 0; i < 240; i++) {
          await new Promise((r) => setTimeout(r, 4000));
          const res = await adminService.getCodedfone();
          const d = res.data?.data || res.data;
          setOverview(d);
          const mine = (d.logs || []).filter((l: any) => l.product === 'logs' && Number(l.id) > afterLogId);
          if (!d.syncRunning || (mine.length && mine.every((l: any) => l.status !== 'running'))) {
            const r = mine[0];
            if (r?.status === 'failed') notify('err', `Sync failed: ${r.message || 'unknown error'}`);
            else if (r) notify('ok', `Accounts synced: +${r.added} new · ${r.updated} updated · ${r.removed} gone.`);
            loadList();
            break;
          }
        }
      } catch (e: any) {
        notify('err', e.message || 'Lost track of the sync. Refresh to see its status.');
      } finally {
        setSyncing(false);
      }
    },
    [loadList]
  );

  const runSync = async () => {
    const lastId = Math.max(0, ...(overview?.logs || []).map((l: any) => Number(l.id)));
    try {
      const res = await adminService.codedfoneAction({ action: 'sync', products: ['logs'] });
      notify('ok', res.data?.message || 'Sync started.');
      watchSync(lastId);
    } catch (e: any) {
      notify('err', e.message || 'Could not start the sync.');
    }
  };

  /* ---------------- catalog ---------------- */

  const toggleRow = async (row: any) => {
    const next = !Number(row.is_active);
    setList((c: any) => ({ ...c, items: c.items.map((r: any) => (r.sku === row.sku ? { ...r, is_active: next ? 1 : 0 } : r)) }));
    try {
      await adminService.codedfoneAction({ action: 'toggle', type: 'logs', id: row.sku, is_active: next });
    } catch (e: any) {
      notify('err', e.message);
      loadList();
    }
  };

  const toggleCategory = async (on: boolean) => {
    if (!category) return;
    try {
      const res = await adminService.codedfoneAction({ action: 'toggleGroup', type: 'logs', category, is_active: on });
      notify('ok', res.data?.message || 'Updated.');
      loadList();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  /** Ask Sujan for a few products and show exactly what comes back */
  const loadPreview = async () => {
    setPreviewing(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'previewLogs' });
      setPreview(res.data?.preview || null);
      if (!res.data?.preview?.sample?.length) notify('err', 'Sujan returned no products.');
    } catch (e: any) {
      notify('err', e.message || 'Could not reach Sujan Department.');
    } finally {
      setPreviewing(false);
    }
  };

  const savePrice = async (row: any, value: string | null) => {
    setSavingSku(row.sku);
    try {
      const res = await adminService.codedfoneAction({ action: 'setPrice', type: 'logs', id: row.sku, price: value === '' ? null : value });
      setDrafts((d) => {
        const n = { ...d };
        delete n[row.sku];
        return n;
      });
      notify('ok', res.data?.message || 'Price saved.');
      loadList();
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setSavingSku(null);
    }
  };

  const orderAction = async (id: number, action: 'refreshOrder' | 'resolveOrder', resolution?: 'refund' | 'complete') => {
    if (resolution === 'refund' && !window.confirm('Refund this order to the user’s wallet? Check on Sujan Department first that it was not delivered.')) return;
    if (resolution === 'complete' && !window.confirm('Mark this order completed (no refund)?')) return;
    try {
      const res = await adminService.codedfoneAction({ action, id, resolution });
      notify('ok', res.data?.message || 'Done.');
      loadList();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const parseCreds = (raw: any): string[] => {
    if (Array.isArray(raw)) return raw.map(String);
    try {
      const v = JSON.parse(raw || '[]');
      return Array.isArray(v) ? v.map(String) : [];
    } catch {
      return [];
    }
  };

  /** What users pay: your own price if set, else Sujan cost + markup */
  const sellOf = (row: any) => Number(row.custom_price ?? row.price ?? 0);

  const priceCell = (row: any) => {
    const custom = row.custom_price !== null && row.custom_price !== undefined;
    const draft = drafts[row.sku];
    const value = draft ?? String(sellOf(row) || '');
    const changed = draft !== undefined && draft !== '' && Number(draft) !== sellOf(row);
    const below = Number(value) > 0 && Number(value) < Number(row.cost);
    return (
      <div className="min-w-[150px]">
        <div className="flex items-center gap-1.5">
          <div className={`flex items-center rounded-lg border bg-white px-2 dark:bg-white/5 ${below ? 'border-rose-400' : changed ? 'border-brand' : 'border-slate-300 dark:border-white/15'}`}>
            <span className="text-xs text-slate-400">₦</span>
            <input
              type="number"
              min={0}
              step="1"
              inputMode="decimal"
              value={value}
              onChange={(e) => setDrafts((d) => ({ ...d, [row.sku]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && changed) savePrice(row, draft!);
                if (e.key === 'Escape') setDrafts((d) => { const n = { ...d }; delete n[row.sku]; return n; });
              }}
              aria-label={`Sell price for ${row.name}`}
              className={`w-20 bg-transparent py-1 pl-1 text-xs font-bold outline-none ${custom ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}
            />
          </div>
          {changed && (
            <button
              type="button"
              disabled={savingSku === row.sku}
              onClick={() => savePrice(row, draft!)}
              className="rounded-lg bg-brand p-1.5 text-white disabled:opacity-50"
              aria-label="Save price"
            >
              {savingSku === row.sku ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
            </button>
          )}
        </div>
        <p className="mt-0.5 text-[10px] text-slate-400">
          {below ? (
            <span className="font-semibold text-rose-500">Below cost</span>
          ) : custom ? (
            <>
              Your price ·{' '}
              <button type="button" onClick={() => savePrice(row, null)} className="font-semibold underline" title={`Go back to cost + markup (${naira(row.price)})`}>
                use markup
              </button>
            </>
          ) : (
            'Cost + markup'
          )}
        </p>
      </div>
    );
  };

  const profitCell = (row: any) => {
    const sell = Number(drafts[row.sku] ?? sellOf(row));
    const cost = Number(row.cost || 0);
    const profit = sell - cost;
    const pct = cost > 0 ? (profit / cost) * 100 : null;
    return (
      <span className={`text-xs font-bold ${profit < 0 ? 'text-rose-500' : profit > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
        {profit < 0 ? '−' : ''}
        {naira(Math.abs(profit))}
        {pct !== null && <span className="block text-[10px] font-semibold opacity-75">{pct.toFixed(0)}%</span>}
      </span>
    );
  };

  const typed = keyInput.trim();
  const connected = !!savedKey && balance && !balance.error;

  const tiles = [
    {
      label: 'Sujan balance',
      icon: Wallet,
      value: !savedKey ? '—' : balLoading ? '…' : balance?.error ? 'Error' : naira(balance?.value),
      sub: !savedKey ? 'Add your API key' : balance?.error ? String(balance.error) : 'Reseller wallet',
      bad: !!balance?.error,
    },
    {
      label: 'Live products',
      icon: ShoppingBag,
      value: loading ? '…' : (counts?.live ?? 0).toLocaleString(),
      sub: `of ${(counts?.total ?? 0).toLocaleString()} imported`,
    },
    {
      label: 'Markup',
      icon: Percent,
      value: s ? `${Number(s.logs_markup)}%` : '…',
      sub: 'Added to supplier cost',
    },
    {
      label: 'Last sync',
      icon: History,
      value: lastSync ? (lastSync.status === 'success' ? 'OK' : lastSync.status === 'running' ? 'Running' : 'Failed') : 'Never',
      sub: lastSync ? when(lastSync.started_at) : 'Run a sync to load products',
      bad: lastSync?.status === 'failed',
    },
  ];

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
              <li className="font-medium text-slate-900 dark:text-white">Buy Accounts</li>
            </ol>
            <h1 className="mt-1 flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Buy Accounts
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  connected
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : savedKey
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500' : savedKey ? 'bg-amber-500' : 'bg-slate-400'}`} />
                {connected ? 'Connected' : savedKey ? (balLoading ? 'Checking…' : 'Not verified') : 'Not connected'}
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Social media accounts supplied by Sujan Department and ShopViaClone22. Credentials are delivered to users instantly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={checkBalance} disabled={balLoading || !savedKey} className={btnGhost}>
              <Wallet className="h-4 w-4" /> {balLoading ? 'Checking…' : 'Check balance'}
            </button>
            <button type="button" onClick={runSync} disabled={syncing || !anyKey} className={btnPrimary}>
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing…' : 'Sync products'}
            </button>
            <a
              href="/services/accounts"
              target="_blank"
              rel="noopener noreferrer"
              className={btnGhost}
              title="Open the public Buy Account page in a new tab, as visitors see it"
            >
              <Eye className="h-4 w-4" /> Public preview
            </a>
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
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.label} className={card}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{t.label}</span>
                <Icon className="h-4 w-4 text-brand" />
              </div>
              <p className={`mt-2 truncate text-2xl font-black ${t.bad ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>{t.value}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400" title={t.sub}>{t.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
        {/* Connection */}
        <form onSubmit={saveConnection} className={`${card} space-y-5 lg:col-span-3`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Plug className="h-4 w-4" />
            </span>
            <div>
              <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">Sujan Department connection</h5>
              <p className="text-xs text-slate-500 dark:text-slate-400">api.sujandepartment.com · Bearer authentication</p>
            </div>
          </div>

          <div>
            <label className={label}>
              Reseller API key {savedKey && <span className="normal-case tracking-normal text-emerald-600">({savedKey} saved)</span>}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  className={`${input} pl-9 pr-11 ${showKey ? 'font-mono text-xs' : ''}`}
                  placeholder={savedKey ? 'Leave blank to keep current key' : 'Paste your key (rs_…)'}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                />
                <button
                  type="button"
                  onClick={toggleKeyVisibility}
                  disabled={revealing}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  aria-pressed={showKey}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 disabled:opacity-50 dark:text-slate-400"
                >
                  {revealing ? <RefreshCw className="h-4 w-4 animate-spin" /> : showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {savedKey && (
                <button type="button" onClick={clearKey} className="rounded-xl border border-slate-200 px-3 text-rose-500 dark:border-white/10" aria-label="Remove key">
                  <Ban className="h-4 w-4" />
                </button>
              )}
            </div>
            {typed && !/^rs_/.test(typed) ? (
              <p className="mt-1.5 text-xs font-semibold text-rose-500">Sujan Department keys start with “rs_”. Check you copied the right key.</p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Copy it from sujandepartment.com → Dashboard → API. Stored on the server only, never shown to users, and tested when you save.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Markup %</label>
              <input type="number" min={0} max={1000} step="0.5" className={input} value={markup} placeholder="5" onChange={(e) => setMarkup(e.target.value)} />
            </div>
            <div className="flex items-end">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sell price = Sujan cost + markup. Custom prices set below are kept.
              </p>
            </div>
          </div>

          {/* Where the Sujan cost comes from in Sujan's product list */}
          <div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-white/15">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label className={label}>Sujan price field</label>
                <select className={input} value={priceField} onChange={(e) => setPriceField(e.target.value)}>
                  <option value="">Detect automatically{preview?.detected ? ` (found “${preview.detected}”)` : ''}</option>
                  {priceField && !preview?.fields.some((f) => f.path === priceField) && <option value={priceField}>{priceField}</option>}
                  {preview?.fields.map((f) => (
                    <option key={f.path} value={f.path}>
                      {f.path} (e.g. {f.example})
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" onClick={loadPreview} disabled={previewing || !savedKey} className={btnGhost}>
                <Eye className="h-4 w-4" /> {previewing ? 'Asking Sujan…' : 'Check Sujan’s response'}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Click <b>Check Sujan’s response</b> to see the first products exactly as Sujan sends them, pick the field that is the price, save, then <b>Sync products</b>.
            </p>
            {preview && preview.sample.length > 0 && (
              <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-100">
                {JSON.stringify(preview.sample, null, 2)}
              </pre>
            )}
            {preview && preview.sample.length > 0 && preview.fields.length === 0 && (
              <p className="mt-2 text-xs font-semibold text-rose-500">No field in these products looks like a price. Sujan may not send prices in this list: check with them.</p>
            )}
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className={btnPrimary}>
              <Save className="h-4 w-4" /> {saving ? 'Saving & testing…' : 'Save & test connection'}
            </button>
          </div>
        </form>

        {/* Sync history */}
        <div className={`${card} space-y-4 lg:col-span-2`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <History className="h-4 w-4" />
            </span>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">Sync history</h5>
          </div>
          {accountSyncs.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500 dark:bg-white/5 dark:text-slate-400">
              No syncs yet. Save a supplier key, then click <strong>Sync products</strong> to import the catalog.
            </p>
          ) : (
            <div className="space-y-2">
              {accountSyncs.slice(0, 6).map((l: any) => (
                <div key={l.id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5">
                  <p className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      {when(l.started_at)} · <span className="capitalize">{l.trigger_source}</span>
                    </span>
                    <span className={`font-bold ${l.status === 'success' ? 'text-emerald-500' : l.status === 'failed' ? 'text-rose-500' : 'text-amber-500'}`}>
                      {l.status}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-slate-600 dark:text-slate-300" title={l.message || ''}>
                    {l.status === 'success' ? `+${l.added} new · ${l.updated} updated · ${l.removed} gone` : l.message || 'Importing…'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Second supplier */}
      <div className="px-4 sm:px-6 lg:px-8">
        <ShopViaCloneCard savedKey={svcKey} rate={Number(s?.svc_rate || 0)} notify={notify} onSaved={loadOverview} />
      </div>

      {/* Products / orders */}
      <div className="px-4 sm:px-6 lg:px-8">
        <div className={card}>
          <div className="mb-4 flex flex-wrap gap-2">
            {([
              ['products', 'Products', Layers],
              ['orders', 'Orders', ClipboardList],
            ] as [Tab, string, React.ElementType][]).map(([t, l, Icon]) => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                  tab === t ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" /> {l}
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className={`${input} pl-9`}
                placeholder={tab === 'orders' ? 'Search order #, user or product…' : 'Search product, category or SKU…'}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select className={`${input} sm:w-44`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {tab === 'orders' ? (
                <>
                  <option value="all">All orders</option>
                  <option value="review">Needs review</option>
                  <option value="open">Open</option>
                  <option value="completed">Completed</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                </>
              ) : (
                <>
                  <option value="all">All</option>
                  <option value="active">Live</option>
                  <option value="inactive">Disabled</option>
                  <option value="unavailable">Gone from supplier</option>
                </>
              )}
            </select>
            {tab === 'products' && (
              <select className={`${input} sm:w-56`} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">All categories</option>
                {(list.categories || []).map((c: string) => (
                  <option key={c} value={c}>{c || '(none)'}</option>
                ))}
              </select>
            )}
          </div>

          {tab === 'products' && category && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Whole category:</span>
              <button type="button" className={btnGhost + ' !py-1.5 !text-xs'} onClick={() => toggleCategory(true)}>Enable all</button>
              <button type="button" className={btnGhost + ' !py-1.5 !text-xs'} onClick={() => toggleCategory(false)}>Disable all</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-widest text-slate-500 dark:border-white/5 dark:text-slate-400">
                  {tab === 'products' ? (
                    <>
                      <th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Cost</th>
                      <th className="py-2 pr-3">Sell price</th><th className="py-2 pr-3">Profit</th><th className="py-2 pr-3">Stock</th><th className="py-2 text-right">Enabled</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2 pr-3">Order</th><th className="py-2 pr-3">User</th><th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">Charged / Cost</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className={listLoading ? 'opacity-50' : ''}>
                {list.items.length === 0 && (
                  <tr>
                    <td colSpan={tab === 'products' ? 7 : 6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      {listLoading
                        ? 'Loading…'
                        : tab === 'orders'
                          ? 'No account orders yet.'
                          : anyKey
                            ? 'No products yet. Click “Sync products” to import from your suppliers.'
                            : 'Add a supplier API key above, then sync products.'}
                    </td>
                  </tr>
                )}

                {tab === 'products' &&
                  list.items.map((row: any) => {
                    const gone = !Number(row.is_available);
                    return (
                      <tr key={row.sku} className={`border-b border-slate-100 dark:border-white/5 ${gone ? 'opacity-50' : ''}`}>
                        <td className="max-w-[300px] py-2.5 pr-3">
                          <p className="truncate font-semibold text-slate-900 dark:text-white" title={row.name}>{row.name}</p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {row.sku}
                            <span className="ml-2 font-sans font-semibold text-slate-500">{supplierOf(row.sku)}</span>
                            {gone && <span className="ml-2 font-sans font-bold uppercase text-rose-500">gone</span>}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.category}</td>
                        <td className="py-2.5 pr-3 text-slate-500">{naira(row.cost)}</td>
                        <td className="py-2.5 pr-3">{priceCell(row)}</td>
                        <td className="py-2.5 pr-3">{profitCell(row)}</td>
                        <td className="py-2.5 pr-3">
                          {Number(row.in_stock) ? (
                            <span className="text-emerald-600 dark:text-emerald-400">{Number(row.stock) === -1 ? 'Available' : Number(row.stock).toLocaleString()}</span>
                          ) : (
                            <span className="text-rose-500">Sold out</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <Switch on={!!Number(row.is_active)} onChange={() => toggleRow(row)} label="Enable" />
                        </td>
                      </tr>
                    );
                  })}

                {tab === 'orders' &&
                  list.items.map((row: any) => {
                    const creds = parseCreds(row.credentials);
                    return (
                      <React.Fragment key={row.id}>
                        <tr className="border-b border-slate-100 dark:border-white/5">
                          <td className="py-2.5 pr-3">
                            <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">ACC-{String(row.id).padStart(6, '0')}</p>
                            <p className="text-[10px] text-slate-400">{when(row.created_at)}</p>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.username || '—'}</td>
                          <td className="max-w-[280px] py-2.5 pr-3">
                            <p className="truncate font-semibold text-slate-900 dark:text-white" title={row.item_name}>{row.item_name}</p>
                            <p className="truncate text-[10px] text-slate-400">
                              qty {row.quantity}
                              {row.provider_order_id ? ` · ${supplierOf(row.sku)} #${row.provider_order_id}` : ''}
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
                          <td className="py-2.5 text-right">
                            <div className="flex justify-end gap-1.5">
                              {creds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setOpenCreds(openCreds === row.id ? null : row.id)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold dark:border-white/10"
                                >
                                  {openCreds === row.id ? 'Hide' : `View (${creds.length})`}
                                </button>
                              )}
                              {['pending', 'in_progress'].includes(row.status) && (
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
                          </td>
                        </tr>
                        {openCreds === row.id && (
                          <tr className="border-b border-slate-100 dark:border-white/5">
                            <td colSpan={6} className="pb-3">
                              <div className="space-y-1 rounded-xl bg-slate-50 p-3 font-mono text-[11px] text-slate-700 dark:bg-white/5 dark:text-slate-200">
                                {creds.map((c, i) => (
                                  <p key={i} className="break-all">{c}</p>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{Number(list.total || 0).toLocaleString()} {tab === 'orders' ? 'order(s)' : 'product(s)'}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>Page {page} of {list.pages || 1}</span>
              <button type="button" disabled={page >= (list.pages || 1)} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-white/10" aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyAccounts;
