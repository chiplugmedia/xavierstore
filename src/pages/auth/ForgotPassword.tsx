import React, { useEffect, useState } from 'react';
import { setPageTitle, useSiteName } from '../../components/brand/BrandLogo';
import { Link } from 'react-router-dom';
import { authService } from '../../services/api';
import { Mail, CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/auth/AuthShell';

export function ForgotPassword() {
  const site = useSiteName();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setPageTitle('Forgot Password');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await authService.forgotPassword({ email });
      if (res.data?.success) {
        setSuccessMsg(
          res.data.message ||
            'Password reset instructions have been dispatched to your email. Please check your inbox and spam folder.'
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to process reset request. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      title="Reset access to"
      highlightText={`${site}.`}
      subtitle={`Enter the email address linked to your ${site} account and we will send a secure recovery link right away.`}
      highlights={[
        { value: 'Instant', label: 'Reset Link Dispatch' },
        { value: 'Encrypted', label: 'Recovery Token' },
        { value: 'Safe', label: 'Wallet Balance Protected' },
        { value: '24/7', label: 'Support Available' },
      ]}
      formTitle="Forgot password?"
      formSubtitle="Enter your email and we'll send you instructions to reset your password."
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

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-3.5 text-[#71717A] dark:text-[#A1A1AA]">
              <Mail className="w-4 h-4" />
            </span>
            <input
              type="email"
              name="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              required
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white placeholder:text-[#71717A] border border-black/15 dark:border-white/15 focus:border-brand dark:focus:border-brand focus:outline-none transition-colors text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-sheen w-full h-12 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending Reset Link...</span>
            </>
          ) : (
            <>
              <span>Send Reset Link</span>
              <ArrowRight className="w-4 h-4 transition-transform" />
            </>
          )}
        </button>

        <p className="text-center text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] pt-1">
          Remembered your password?{' '}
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

export default ForgotPassword;
