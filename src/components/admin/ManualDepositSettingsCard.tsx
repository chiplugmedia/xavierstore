import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminManualDepositService } from '../../services/api';

/* Admin → Settings → Manual deposit: on/off switch + the bank account users pay into */

type Form = { enabled: boolean; bankName: string; accountName: string; accountNumber: string; note: string };
const EMPTY: Form = { enabled: false, bankName: '', accountName: '', accountNumber: '', note: '' };

const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:border-brand';

export const ManualDepositSettingsCard: React.FC = () => {
  const [form, setForm] = useState<Form>(EMPTY);
  const [saved, setSaved] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    adminManualDepositService
      .getSettings()
      .then((res) => {
        const s = { ...EMPTY, ...(res.data?.settings || {}) };
        setForm(s);
        setSaved(s);
      })
      .catch((e) => setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not load settings.' }));
  }, []);

  const complete = !!form.bankName.trim() && !!form.accountName.trim() && /^\d{6,20}$/.test(form.accountNumber.trim());
  const dirty = !saved || JSON.stringify(saved) !== JSON.stringify(form);

  const save = async (next: Form) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await adminManualDepositService.saveSettings(next);
      const s = { ...EMPTY, ...(res.data?.settings || next) };
      setForm(s);
      setSaved(s);
      setMsg({ tone: 'ok', text: res.data?.message || 'Saved.' });
    } catch (e: any) {
      setMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(form);
      }}
      className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]"
    >
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <Landmark className="h-4 w-4" />
        </div>
        <h5 className="flex-1 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Manual Deposit</h5>

        {/* on/off switch */}
        <button
          type="button"
          role="switch"
          aria-checked={form.enabled}
          aria-label="Manual deposit on or off"
          disabled={busy || (!form.enabled && !complete)}
          onClick={() => save({ ...form, enabled: !form.enabled })}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${form.enabled ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-white/15'}`}
        >
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${form.enabled ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>
      <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">
        {form.enabled ? (
          <>
            <b className="text-emerald-600 dark:text-emerald-400">ON</b> — users see “Manual Slip Upload” on Add Funds and pay into the account below.
          </>
        ) : (
          <>
            <b>OFF</b> — the option is hidden from users. {complete ? 'Flip the switch to turn it on.' : 'Fill in the account details to turn it on.'}
          </>
        )}{' '}
        Slips are reviewed in{' '}
        <Link to="/admin/manual-deposits" className="font-semibold underline">
          Manual Deposits
        </Link>
        .
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Bank name</span>
          <input value={form.bankName} onChange={set('bankName')} maxLength={80} placeholder="e.g. Moniepoint" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Account number</span>
          <input
            value={form.accountNumber}
            onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 20) }))}
            inputMode="numeric"
            placeholder="10 digits"
            className={`${input} font-mono tracking-wider`}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Account name</span>
          <input value={form.accountName} onChange={set('accountName')} maxLength={120} placeholder="Name on the account" className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Note to users <span className="font-normal normal-case">(optional)</span>
          </span>
          <textarea
            value={form.note}
            onChange={set('note')}
            maxLength={250}
            rows={2}
            placeholder="e.g. Use your username as the transfer narration. Slips are checked within 30 minutes."
            className={`${input} resize-none`}
          />
        </label>
      </div>

      {msg && (
        <p
          className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !dirty}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-40 dark:bg-brand dark:text-white"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Account Details
      </button>
    </form>
  );
};

export default ManualDepositSettingsCard;
