import React, { useState, useEffect, useRef } from 'react';
import { setPageTitle, useSiteName } from '../../components/brand/BrandLogo';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../services/api';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, RotateCw } from 'lucide-react';
import { AuthShell } from '../../components/auth/AuthShell';

export function VerifyCode() {
  const site = useSiteName();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const emailParam = searchParams.get('email') || '';
  // ?sent=1 / ?sent=0: sent here from login, which has just tried to email a new code
  const sentParam = searchParams.get('sent');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    sentParam === '0' ? 'Your email is not verified yet, and we could not send the code just now. Tap "Resend code" to try again.' : ''
  );
  const [successMsg, setSuccessMsg] = useState(
    sentParam === '1' ? 'Your email is not verified yet. We just sent a new 6-digit code to your inbox: enter it below to continue.' : ''
  );
  const [countdown, setCountdown] = useState(sentParam === '0' ? 0 : 60);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setPageTitle('Verify Email');
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setDigits(newDigits);

    const nextIndex = Math.min(pasted.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const code = digits.join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setErrorMsg('Please enter all 6 digits of the verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await authService.verifyCode({ code, email: emailParam });
      if (res.data?.success) {
        setSuccessMsg('Account verified successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!emailParam) {
      setErrorMsg('Email address missing. Please log in or register again.');
      return;
    }
    setResending(true);
    setErrorMsg('');
    try {
      await authService.resendCode({ email: emailParam });
      setSuccessMsg('New 6-digit verification code sent to your inbox.');
      setCountdown(60);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="EMAIL VERIFICATION"
      title="Almost there on"
      highlightText={`${site}.`}
      subtitle="Verifying your email keeps your account secure and unlocks instant access to boosts, accounts, and virtual numbers."
      highlights={[
        { value: '6-Digit', label: 'One-Time Code' },
        { value: 'Encrypted', label: 'Inbox Delivery' },
        { value: '< 30s', label: 'Average Arrival' },
        { value: '100%', label: 'Account Protection' },
      ]}
      formTitle="Enter verification code"
      formSubtitle={
        emailParam
          ? `We sent a 6-digit code to ${emailParam}`
          : 'Enter the 6-digit code sent to your email address.'
      }
    >
      {successMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 6-Digit OTP Input Boxes */}
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={index === 0 ? handlePaste : undefined}
              aria-label={`Verification digit ${index + 1}`}
              className="h-12 sm:h-14 w-full text-center text-lg sm:text-xl font-extrabold rounded-xl bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white border border-black/15 dark:border-white/15 focus:border-brand dark:focus:border-brand focus:outline-none transition-colors"
            />
          ))}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="btn-sheen w-full h-12 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <>
              <span>Verify Account</span>
              <ArrowRight className="w-4 h-4 transition-transform" />
            </>
          )}
        </button>

        {/* Resend Row */}
        <div className="flex items-center justify-between text-xs text-[#52525B] dark:text-[#A1A1AA] pt-1">
          <span>Didn&apos;t receive the code?</span>
          {countdown > 0 ? (
            <span className="font-mono font-semibold text-[#09090B] dark:text-[#D4D4D8]">
              Resend in {countdown}s
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="inline-flex items-center gap-1.5 font-bold text-[#09090B] dark:text-white underline cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Sending...' : 'Resend Code'}</span>
            </button>
          )}
        </div>

        <p className="text-center text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] border-t border-black/10 dark:border-white/10 pt-4">
          Back to{' '}
          <Link
            to="/login"
            className="font-bold text-[#09090B] dark:text-white underline"
          >
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default VerifyCode;
