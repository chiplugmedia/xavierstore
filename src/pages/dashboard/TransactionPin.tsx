import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../../services/api';
import { CheckCircle2, AlertCircle, ChevronLeft, ShieldCheck, KeyRound, Mail, RefreshCw, Lock } from 'lucide-react';
import { PageHeader, cardCls, fieldCls } from '../../components/dashboard/ServiceKit';

export const TransactionPin: React.FC = () => {
  const navigate = useNavigate();
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [awaitingVerification, setAwaitingVerification] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // STEP 1: Validate PIN and request 6-digit email OTP (Matches PHP: dashboard/actions/password.php)
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!/^\d{4}$/.test(newPin)) {
      setErrorMsg('Transaction PIN must be exactly 4 digits.');
      return;
    }

    if (newPin !== confirmPin) {
      setErrorMsg('Transaction PINs do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await userService.requestTransactionPinOtp({ pin: newPin });
      setAwaitingVerification(true);
      setVerifyCode('');
      setSuccessMsg(
        res.data?.message || 'A verification code has been sent to your email'
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // STEP 2: Confirm 6-digit OTP and save PIN to database
  const handleConfirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setErrorMsg('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await userService.setTransactionPin({
        pin: newPin,
        otpCode: verifyCode.trim(),
      });
      setSuccessMsg(
        res.data?.message || 'Transaction pin has been updated'
      );
      setAwaitingVerification(false);
      setNewPin('');
      setConfirmPin('');
      setVerifyCode('');

      // Smooth redirect to dashboard after 2.5 seconds (matching PHP)
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 2500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid or expired verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setSuccessMsg('');
    setErrorMsg('');
    try {
      setResending(true);
      const res = await userService.requestTransactionPinOtp({ action: 'resend_otp', pin: newPin });
      setSuccessMsg(
        res.data?.message || 'A new 6-digit verification code has been sent to your email.'
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const handleCancel = () => {
    setAwaitingVerification(false);
    setVerifyCode('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const pinBoxes = (value: string, label: string) => (
    <div className="flex gap-2.5" aria-hidden>
      {[0, 1, 2, 3].map((i) => {
        const filled = i < value.length;
        return (
          <span
            key={`${label}-${i}`}
            className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border transition-all duration-300 ${
              filled ? 'border-brand dark:border-brand scale-100' : 'border-zinc-200 dark:border-white/10 scale-95'
            }`}
          >
            <span className={`h-3 w-3 rounded-full dx-accent transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${filled ? 'scale-100' : 'scale-0'}`} />
          </span>
        );
      })}
    </div>
  );

  const pinInput = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    delay: number
  ) => (
    <div className="dx-reveal" style={{ ['--d' as any]: `${delay}ms` }}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
        {label}
      </label>
      <label htmlFor={id} className="relative block w-fit cursor-text">
        {pinBoxes(value, id)}
        <input
          id={id}
          type="password"
          name={id}
          maxLength={4}
          inputMode="numeric"
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
          className="absolute inset-0 h-full w-full cursor-text opacity-0"
          aria-label={label}
          required
        />
      </label>
    </div>
  );

  const steps = ['Set PIN', 'Verify email'];
  const stepIdx = awaitingVerification ? 1 : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28 lg:pb-10">
      <div className="flex items-start justify-between gap-3">
        <PageHeader icon={Lock} title="Transaction PIN" subtitle="A 4-digit PIN that protects every payment you make." />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className={`${cardCls} dx-glow-border dx-reveal relative space-y-6 p-5 sm:p-8`} style={{ ['--d' as any]: '80ms' }}>
          {/* step indicator */}
          <div className="flex items-center gap-3">
            {steps.map((label, i) => (
              <React.Fragment key={label}>
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-500 ${
                      i <= stepIdx ? 'dx-accent' : 'border border-zinc-300 text-zinc-500 dark:border-white/15 dark:text-zinc-400'
                    }`}
                  >
                    {i < stepIdx ? '✓' : i + 1}
                  </span>
                  <span className={`text-xs font-semibold sm:text-sm ${i <= stepIdx ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>{label}</span>
                </div>
                {i < steps.length - 1 && (
                  <span className="h-px flex-1 overflow-hidden bg-zinc-200 dark:bg-white/10">
                    <span className="dx-accent block h-full origin-left transition-transform duration-700" style={{ transform: `scaleX(${stepIdx > i ? 1 : 0})` }} />
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          {successMsg && (
            <div className="dx-reveal flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="font-semibold">{successMsg}</p>
            </div>
          )}

          {errorMsg && (
            <div className="dx-reveal flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!awaitingVerification ? (
            /* STEP 1: Enter new pin */
            <form key="step1" onSubmit={handleRequestCode} className="space-y-6">
              {pinInput('newpin', 'New PIN (4 digits)', newPin, setNewPin, 120)}
              {pinInput('confirmpin', 'Confirm PIN', confirmPin, setConfirmPin, 180)}
              {confirmPin.length === 4 && newPin !== confirmPin && (
                <p className="dx-reveal text-xs font-medium text-rose-500">The two PINs don’t match.</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="dx-btn-glow dx-reveal flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50"
                style={{ ['--d' as any]: '240ms' }}
              >
                {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {submitting ? 'Requesting Code…' : 'Request Code'}
              </button>
            </form>
          ) : (
            /* STEP 2: Enter verification code */
            <div key="step2" className="space-y-6">
              <div className="dx-reveal flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="dx-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Mail className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  We sent a 6-digit code to your email. Enter it below to confirm your new PIN.
                </p>
              </div>

              <form onSubmit={handleConfirmCode} className="space-y-6">
                <div className="dx-reveal" style={{ ['--d' as any]: '80ms' }}>
                  <label htmlFor="verifycode" className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Verification Code
                  </label>
                  <input
                    id="verifycode"
                    type="text"
                    name="verifycode"
                    maxLength={6}
                    inputMode="numeric"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className={`${fieldCls} py-4 text-center font-mono text-2xl tracking-[0.6em]`}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="dx-btn-glow dx-reveal flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-50"
                  style={{ ['--d' as any]: '140ms' }}
                >
                  {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  {submitting ? 'Confirming…' : 'Confirm Code'}
                </button>
              </form>

              <div className="flex items-center gap-6 pt-1">
                <button
                  type="button"
                  disabled={resending || submitting}
                  onClick={handleResendCode}
                  className="text-sm font-semibold text-zinc-900 underline underline-offset-2 disabled:opacity-50 dark:text-white"
                >
                  {resending ? 'Resending code…' : 'Resend code'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCancel}
                  className="text-sm text-zinc-500 disabled:opacity-50 dark:text-zinc-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: '160ms' }}>
            <h2 className="mb-3 font-bold text-zinc-900 dark:text-white">Why a PIN?</h2>
            <ul className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
              {[
                { icon: ShieldCheck, t: 'Every payment asks for your PIN, so no one else can spend your balance.' },
                { icon: KeyRound, t: 'Use 4 digits that are not your birthday or 1234.' },
                { icon: Mail, t: 'Changing it always needs a code sent to your email.' },
              ].map(({ icon: Icon, t }, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/10 dark:text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="pt-1 text-xs leading-relaxed">{t}</span>
                </li>
              ))}
            </ul>
          </section>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="dx-reveal inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300"
            style={{ ['--d' as any]: '220ms' }}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
        </aside>
      </div>
    </div>
  );
};
