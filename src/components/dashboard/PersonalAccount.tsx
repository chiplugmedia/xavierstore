import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, RefreshCw, ShieldCheck, AlertCircle, Clock, Landmark } from 'lucide-react';
import { userService, type UserVirtualAccount, type VirtualAccountKyc } from '../../services/api';

/* The user's own Bachs account number (Deposit → Bank Account).
   No number yet → a one-time form; Bachs checks the name + date of birth against the BVN. */

type Enabled = Extract<UserVirtualAccount, { enabled: true }>;

const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT',
  'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

const input =
  'w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:focus:ring-brand/40';
const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400';

export const AccountDetails: React.FC<{ account: NonNullable<Enabled['account']>; sandbox: boolean; compact?: boolean }> = ({ account, sandbox, compact }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className={`rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-white/[0.03] ${compact ? 'p-4' : 'p-5'}`}>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Your personal account — transfer any amount</p>
      <div className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-zinc-500 dark:text-zinc-400">Bank</span>
          <span className="font-semibold text-zinc-900 dark:text-white">{account.bankName}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-zinc-500 dark:text-zinc-400">Account name</span>
          <span className="truncate font-semibold text-zinc-900 dark:text-white">{account.accountName}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-zinc-500 dark:text-zinc-400">Account number</span>
          <span className="flex items-center gap-1.5">
            <span className={`font-mono font-extrabold tracking-wider text-zinc-900 dark:text-white ${compact ? 'text-lg' : 'text-xl'}`}>{account.accountNumber}</span>
            <button
              type="button"
              aria-label="Copy account number"
              onClick={() => {
                navigator.clipboard?.writeText(account.accountNumber).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="rounded-lg p-1.5 text-zinc-500 active:scale-90"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </span>
        </div>
      </div>
      {sandbox && <p className="mt-3 border-t border-zinc-200 pt-3 text-[11px] font-semibold text-amber-700 dark:border-white/10 dark:text-amber-300">Test mode — this number can't receive real money.</p>}
    </div>
  );
};

export const PersonalAccountPanel: React.FC<{ va: Enabled; onChange: (v: UserVirtualAccount) => void }> = ({ va, onChange }) => {
  const [form, setForm] = useState<VirtualAccountKyc>({
    firstName: va.prefill.firstName,
    lastName: va.prefill.lastName,
    dob: '',
    phone: va.prefill.phone,
    bvn: '',
    address: '',
    city: '',
    state: '',
  });
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState('');
  // only the BVN shows by default; names come from the profile. Open the rest when the
  // profile has no name, or after Bachs rejected the details.
  const namesMissing = !va.prefill.firstName.trim() || !va.prefill.lastName.trim();
  const [showDetails, setShowDetails] = useState(namesMissing || va.status === 'action_required');
  const set = (k: keyof VirtualAccountKyc) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const refresh = async () => {
    setChecking(true);
    try {
      const res = await userService.getVirtualAccount();
      onChange(res.data?.enabled ? res.data : { enabled: false });
    } catch {
      /* keep what we have */
    } finally {
      setChecking(false);
    }
  };

  // while Bachs is verifying, look again every 20 s
  useEffect(() => {
    if (va.status !== 'pending') return;
    const t = window.setInterval(refresh, 20000);
    return () => window.clearInterval(t);
  }, [va.status]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await userService.requestVirtualAccount(form);
      setForm((f) => ({ ...f, bvn: '' })); // don't keep the BVN in memory
      onChange(res.data?.enabled ? res.data : { enabled: false });
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || 'Could not set up your account.');
      setShowDetails(true); // let them fix the name / add details
      refresh();
    } finally {
      setBusy(false);
    }
  };

  if (va.status === 'active' && va.account) {
    return (
      <div className="space-y-5">
        <AccountDetails account={va.account} sandbox={va.sandbox} />
        <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <li>This number is yours alone — save it as a beneficiary in your bank app.</li>
          <li>Transfer any amount, any time. No code or narration needed.</li>
          <li>Your wallet is credited automatically, usually within a minute.</li>
        </ol>
        <p className="rounded-xl bg-zinc-100 p-3 text-[11px] text-zinc-600 dark:bg-white/[0.04] dark:text-zinc-400">
          Transfers above ₦{va.maxAuto.toLocaleString()} are checked by our team before crediting.
        </p>
      </div>
    );
  }

  if (va.status === 'pending') {
    return (
      <div className="py-8 text-center">
        <Clock className="mx-auto mb-3 h-8 w-8 text-zinc-400" />
        <p className="text-sm font-semibold text-zinc-900 dark:text-white">Verifying your details</p>
        <p className="mx-auto mt-1 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
          Our payment partner is checking your BVN. Your account number will appear here as soon as it's ready — usually within a few minutes.
        </p>
        <button
          type="button"
          onClick={refresh}
          disabled={checking}
          className="mx-auto mt-5 flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-bold text-zinc-800 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:text-zinc-200"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} /> Check again
        </button>
      </div>
    );
  }

  const blocked = va.triesLeft <= 0;
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white dark:bg-brand dark:text-white">
          <Landmark className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-zinc-900 dark:text-white">Get your own account number</p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">A permanent bank account in your name. Transfer to it any time and your wallet is funded automatically.</p>
        </div>
      </div>

      {(va.status === 'action_required' || va.status === 'restricted') && va.note && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {va.note}
        </p>
      )}
      {va.sandbox && (
        <p className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
          Test mode — the number you get can't receive real money.
        </p>
      )}

      {blocked ? (
        <p className="rounded-xl bg-zinc-100 p-4 text-sm text-zinc-700 dark:bg-white/[0.04] dark:text-zinc-300">
          Too many attempts. Please contact support to finish setting up your account. You can still fund your wallet with the other options.
        </p>
      ) : (
        <>
          {/* BVN — the only field shown by default */}
          <label className="block">
            <span className={label}>BVN</span>
            <input
              required
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              maxLength={11}
              pattern="\d{11}"
              title="11 digits"
              placeholder="11 digits — dial *565*0# to get it"
              value={form.bvn}
              onChange={(e) => setForm((f) => ({ ...f, bvn: e.target.value.replace(/\D/g, '').slice(0, 11) }))}
              className={`${input} font-mono tracking-widest`}
            />
          </label>

          {/* name + optional details stay hidden; they open only if the profile has no name or Bachs rejected the details */}
          {showDetails && (
            <div className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-white/10">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>First name</span>
                  <input required autoComplete="given-name" value={form.firstName} onChange={set('firstName')} className={input} />
                </label>
                <label className="block">
                  <span className={label}>Last name</span>
                  <input required autoComplete="family-name" value={form.lastName} onChange={set('lastName')} className={input} />
                </label>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Optional — helps verification</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>Date of birth</span>
                  <input type="date" autoComplete="bday" value={form.dob} onChange={set('dob')} max={new Date().toISOString().slice(0, 10)} className={input} />
                </label>
                <label className="block">
                  <span className={label}>Phone number</span>
                  <input type="tel" inputMode="tel" autoComplete="tel" placeholder="08012345678" value={form.phone} onChange={set('phone')} className={input} />
                </label>
              </div>
              <label className="block">
                <span className={label}>Home address</span>
                <input autoComplete="street-address" placeholder="House number and street" value={form.address} onChange={set('address')} className={input} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>City</span>
                  <input autoComplete="address-level2" value={form.city} onChange={set('city')} className={input} />
                </label>
                <label className="block">
                  <span className={label}>State</span>
                  <select value={form.state} onChange={set('state')} className={input}>
                    <option value="">Select state</option>
                    {STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {!namesMissing && (
                <button type="button" onClick={() => setShowDetails(false)} className="text-xs font-semibold text-zinc-500 underline underline-offset-2 dark:text-zinc-400">
                  Hide details
                </button>
              )}
            </div>
          )}

          <div className="flex items-start gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-[11px] leading-relaxed text-zinc-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Nigerian rules require a verified BVN for every bank account. Your BVN goes straight to our licensed payment partner (Bachs) to confirm your name — we
              don't store it, and it can't be used to access your bank account. Your name must match the name on your BVN.
            </span>
          </div>

          {err && <p className="rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">{err}</p>}

          <button
            type="submit"
            disabled={busy}
            className="dx-accent flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white shadow-md disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Landmark className="h-4 w-4" />}
            {busy ? 'Verifying…' : 'Get my account number'}
          </button>
        </>
      )}
    </form>
  );
};
