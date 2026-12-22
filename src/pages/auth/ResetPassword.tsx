import React, { useState } from 'react';
import { useSiteName, BrandIcon } from '../../components/brand/BrandLogo';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../services/api';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export function ResetPassword() {
  const site = useSiteName();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Support both ?token= and ?tkn= (from legacy PHP links)
  const tokenParam = searchParams.get('token') || searchParams.get('tkn') || '';
  const emailParam = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await authService.resetPassword({ token: tokenParam, password });
      if (res.data?.success) {
        setSuccessMsg(
          res.data.message || 'Your password has been successfully updated! Redirecting to login...'
        );
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid or expired password reset token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-white dark:bg-[#0b1220] transition-colors duration-300 relative py-12">
      
      <div className="w-full max-w-md">
        {/* Logo + Header (Matches PHP reset-password.php) */}
        <div className="flex flex-col items-center text-center space-y-4">
          <Link to="/" className="transition-transform">
            <div className="w-16 h-16 flex items-center justify-center">
              <BrandIcon className="w-full h-full" />
            </div>
          </Link>

          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-brand dark:text-white">
              Reset Password 🔒
            </h2>
            {emailParam ? (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                For{' '}
                <span className="font-semibold text-brand dark:text-brand">
                  {emailParam}
                </span>
              </p>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Enter your new secure password below
              </p>
            )}
          </div>
        </div>

        {/* Card */}
        <div className="p-6 sm:p-8 rounded-3xl mt-4 bg-white dark:bg-[#111827] transition-colors duration-300">
          {successMsg && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* New Password */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 ml-1 block">
                New Password
              </label>
              <div className="relative mt-1">
                <span className="absolute left-4 top-3.5 text-brand dark:text-brand">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="new-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-12 pr-12 py-3 rounded-xl bg-white dark:bg-[#0B1220] text-gray-800 dark:text-white border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand focus:border-brand focus:outline-none transition-all duration-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-gray-400 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 ml-1 block">
                Confirm Password
              </label>
              <div className="relative mt-1">
                <span className="absolute left-4 top-3.5 text-brand dark:text-brand">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirm-password"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-12 pr-12 py-3 rounded-xl bg-white dark:bg-[#0B1220] text-gray-800 dark:text-white border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-brand focus:border-brand focus:outline-none transition-all duration-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-3.5 text-gray-400 transition-colors"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full items-center justify-center rounded-xl bg-brand py-3.5 font-semibold text-white transition-all duration-300 active:scale-95 disabled:opacity-60 text-sm"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Updating Password...
                </span>
              ) : (
                <span className="transition-all duration-300">
                  Set New Password
                </span>
              )}
            </button>

            {/* Bottom link */}
            <p className="text-center text-sm text-gray-600 dark:text-gray-400 mt-6">
              Don&apos;t worry.{' '}
              <Link to="/login" className="font-semibold text-brand dark:text-brand">
                Back to Login
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
