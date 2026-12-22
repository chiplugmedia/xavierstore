import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/api';
import { Ban, Eye, EyeOff, KeyRound, Plug, RefreshCw, Save, Wallet } from 'lucide-react';

/**
 * Admin → Buy Accounts: the second supplier, ShopViaClone22 (shopviaclone22.com/api).
 * Its prices are in US dollars, so the admin sets how many naira $1 is worth;
 * sync converts with that rate, then adds the same markup % as Sujan products.
 */

const card = 'bg-white dark:bg-secondary border border-slate-200 dark:border-white/5 rounded-3xl p-5 sm:p-6 shadow-sm';
const label = 'block text-[10px] text-slate-500 dark:text-text-secondary uppercase font-bold tracking-widest mb-1.5';
const input =
  'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-brand dark:focus:border-brand';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-50 hover:bg-brand-600';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-transform active:scale-[0.97] disabled:opacity-50 dark:border-white/10 dark:text-slate-200';

interface Props {
  /** masked key from GET /admin/codedfone ('' when none) */
  savedKey: string;
  rate: number;
  notify: (type: 'ok' | 'err', text: string) => void;
  onSaved: () => void | Promise<unknown>;
}

export const ShopViaCloneCard: React.FC<Props> = ({ savedKey, rate, notify, onSaved }) => {
  const [keyInput, setKeyInput] = useState('');
  const [rateInput, setRateInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [balance, setBalance] = useState<{ value: number | null; error: string | null } | null>(null);
  const [balLoading, setBalLoading] = useState(false);
  const [preview, setPreview] = useState<{ topLevel: string[]; sample: any[]; total: number } | null>(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => setRateInput(rate ? String(rate) : ''), [rate]);

  const checkBalance = async () => {
    setBalLoading(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'balance' });
      const b = (res.data?.balances || []).find((x: any) => x.product === 'svc');
      setBalance(b ? { value: b.balance, error: b.error } : { value: null, error: 'No data' });
    } catch (e: any) {
      setBalance({ value: null, error: e.message || 'Failed' });
    } finally {
      setBalLoading(false);
    }
  };

  const save = async () => {
    const typed = keyInput.trim();
    setSaving(true);
    try {
      const body: any = { action: 'saveSettings', svc_rate: rateInput === '' ? 0 : rateInput };
      if (typed && !typed.includes('•')) body.svc_api_key = typed;
      const res = await adminService.codedfoneAction(body);
      const check = res.data?.data?.keyCheck ?? res.data?.keyCheck;
      notify(check && check.ok === false ? 'err' : 'ok', res.data?.message || 'Saved.');
      setKeyInput('');
      setShowKey(false);
      await onSaved();
      if (typed) checkBalance();
    } catch (e: any) {
      // An older backend ignores the ShopViaClone22 fields and answers "Nothing to save."
      notify(
        'err',
        /nothing to save/i.test(e.message || '')
          ? 'The server is still running the old backend, which does not know ShopViaClone22 yet. Rebuild and restart the backend, then save again.'
          : e.message || 'Failed to save.'
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleKey = async () => {
    if (showKey) return setShowKey(false);
    if (!keyInput && savedKey) {
      setRevealing(true);
      try {
        const res = await adminService.codedfoneAction({ action: 'revealKey', product: 'svc' });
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
    if (!window.confirm('Remove the ShopViaClone22 API key? Its products will be hidden from users at the next sync.')) return;
    try {
      await adminService.codedfoneAction({ action: 'clearKey', product: 'svc' });
      notify('ok', 'ShopViaClone22 key removed. Run a sync to hide its products.');
      setBalance(null);
      setKeyInput('');
      onSaved();
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const loadPreview = async () => {
    setPreviewing(true);
    try {
      const res = await adminService.codedfoneAction({ action: 'previewLogs', supplier: 'svc' });
      const p = res.data?.preview;
      setPreview(p || null);
      if (p && !p.sample?.length) notify('err', 'ShopViaClone22 answered, but no products were found in the response.');
    } catch (e: any) {
      notify('err', e.message || 'Could not reach ShopViaClone22.');
    } finally {
      setPreviewing(false);
    }
  };

  return (
    <div className={`${card} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Plug className="h-4 w-4" />
          </span>
          <div>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">ShopViaClone22 connection</h5>
            <p className="text-xs text-slate-500 dark:text-slate-400">Second supplier · shopviaclone22.com/api · products show as “svc-…”</p>
          </div>
        </div>
        <button type="button" onClick={checkBalance} disabled={balLoading || !savedKey} className={btnGhost}>
          <Wallet className="h-4 w-4" />
          {balLoading
            ? 'Checking…'
            : balance
              ? balance.error
                ? `Error: ${balance.error}`
                : `Balance $${Number(balance.value).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
              : 'Check balance'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className={label}>
            API key {savedKey && <span className="normal-case tracking-normal text-emerald-600">({savedKey} saved)</span>}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                className={`${input} pl-9 pr-11 ${showKey ? 'font-mono text-xs' : ''}`}
                placeholder={savedKey ? 'Leave blank to keep current key' : 'Paste your ShopViaClone22 api_key'}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
              />
              <button
                type="button"
                onClick={toggleKey}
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
        </div>
        <div>
          <label className={label}>₦ per $1 (USD rate)</label>
          <input
            type="number"
            min={0}
            step="any"
            className={input}
            value={rateInput}
            placeholder="e.g. 1600"
            onChange={(e) => setRateInput(e.target.value)}
          />
        </div>
      </div>
      <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">
        ShopViaClone22 prices are in US dollars. Enter how many naira $1 is worth. Cost = USD price × this rate, then your markup % is
        added. Update it when the dollar rate changes, then sync. Products are not imported while the rate is empty.
      </p>

      <div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-white/15">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">See the first products exactly as ShopViaClone22 sends them.</p>
          <button type="button" onClick={loadPreview} disabled={previewing || !savedKey} className={btnGhost}>
            <Eye className="h-4 w-4" /> {previewing ? 'Asking ShopViaClone22…' : 'Check their response'}
          </button>
        </div>
        {preview && (
          <>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {preview.total} product(s) found · top-level fields: {preview.topLevel.join(', ') || '—'}
            </p>
            {preview.sample.length > 0 && (
              <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-100">
                {JSON.stringify(preview.sample, null, 2)}
              </pre>
            )}
          </>
        )}
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={save} disabled={saving} className={btnPrimary}>
          <Save className="h-4 w-4" /> {saving ? 'Saving & testing…' : 'Save ShopViaClone22'}
        </button>
      </div>
    </div>
  );
};

export default ShopViaCloneCard;
