import React, { useState } from 'react';
import { userService } from '../../services/api';
import { Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound, Check, Loader2, ShieldCheck, Lock } from 'lucide-react';
import { PageHeader, cardCls, fieldCls } from '../../components/dashboard/ServiceKit';

const scorePassword = (pw: string) => {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
};
const STRENGTH = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

const PasswordField: React.FC<{
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  delay: number;
}> = ({ label, name, value, onChange, show, onToggle, delay }) => (
  <div className="dx-reveal" style={{ ['--d' as any]: `${delay}ms` }}>
    <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
      {label}
    </label>
    <div className="relative">
      <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <input
        id={name}
        type={show ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••••••"
        className={`${fieldCls} py-3.5 pl-11 pr-12`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        className="absolute inset-y-0 right-0 flex items-center px-4 text-zinc-500"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  </div>
);

export const ChangePassword: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const score = newPassword ? scorePassword(newPassword) : 0;
  const rules = [
    { ok: newPassword.length >= 6, label: 'At least 6 characters' },
    { ok: /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword), label: 'Upper & lower case letters' },
    { ok: /\d/.test(newPassword), label: 'At least one number' },
    { ok: !!newPassword && newPassword === confirmPassword, label: 'Both new passwords match' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!currentPassword) {
      setErrorMsg('Please enter your current password.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    try {
      setSaving(true);
      const res = await userService.changePassword({
        currentPassword,
        newPassword,
      });
      setSuccessMsg(res.data?.message || 'Password successfully updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={KeyRound} title="Change Password" subtitle="Keep your account safe with a strong, unique password." />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className={`${cardCls} dx-glow-border dx-reveal relative p-5 sm:p-8`} style={{ ['--d' as any]: '80ms' }}>
          {successMsg && (
            <div className="dx-reveal mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="dx-reveal mb-5 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <PasswordField label="Current Password" name="currPsw" value={currentPassword} onChange={setCurrentPassword} show={showCurrent} onToggle={() => setShowCurrent(!showCurrent)} delay={120} />
            <PasswordField label="New Password" name="newPsw" value={newPassword} onChange={setNewPassword} show={showNew} onToggle={() => setShowNew(!showNew)} delay={180} />

            {/* strength meter */}
            <div className="dx-reveal -mt-2" style={{ ['--d' as any]: '220ms' }}>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
                    <span
                      className="dx-accent block h-full origin-left rounded-full transition-transform duration-500 ease-out"
                      style={{ transform: `scaleX(${score >= i ? 1 : 0})`, transitionDelay: `${(i - 1) * 60}ms` }}
                    />
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                Strength: <span className="text-zinc-900 dark:text-white">{newPassword ? STRENGTH[score] : '—'}</span>
              </p>
            </div>

            <PasswordField label="Confirm New Password" name="confirmPsw" value={confirmPassword} onChange={setConfirmPassword} show={showConfirm} onToggle={() => setShowConfirm(!showConfirm)} delay={260} />

            <button
              type="submit"
              disabled={saving}
              className="dx-btn-glow dx-reveal flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50"
              style={{ ['--d' as any]: '320ms' }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {saving ? 'Updating Password…' : 'Update Password'}
            </button>
          </form>
        </section>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: '160ms' }}>
            <h2 className="mb-3 font-bold text-zinc-900 dark:text-white">Password checklist</h2>
            <ul className="space-y-2.5">
              {rules.map((r) => (
                <li key={r.label} className="flex items-center gap-2.5 text-sm">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-500 ${
                      r.ok ? 'dx-accent scale-100' : 'scale-90 border border-zinc-300 dark:border-white/15'
                    }`}
                  >
                    {r.ok && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span className={r.ok ? 'font-semibold text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}>{r.label}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="dx-silver dx-reveal rounded-3xl p-5 text-sm" style={{ ['--d' as any]: '220ms' }}>
            <p className="flex items-center gap-2 font-bold"><ShieldCheck className="h-4 w-4" /> Tip</p>
            <p className="mt-1 text-xs leading-relaxed opacity-80">Never reuse a password from another site, and never share it — our team will never ask for it.</p>
          </section>
        </aside>
      </div>
    </div>
  );
};
