import React, { useState, useEffect } from 'react';
import { setPageTitle, useSiteName } from '../../components/brand/BrandLogo';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../../context/AuthContext';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Fingerprint,
  ScanFace,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { getBiometricSupport, BiometricSupportInfo } from '../../utils/webauthn';
import { AuthShell } from '../../components/auth/AuthShell';

export const Login: React.FC = () => {
  const site = useSiteName();
  const [username, setUsername] = useState(() => {
    if (typeof window !== 'undefined') {
      const isRemembered = localStorage.getItem('logtek_remember_me') === '1';
      if (isRemembered) {
        return localStorage.getItem('logtek_remember_username') || '';
      }
      return (
        localStorage.getItem('logtek_remember_username') ||
        localStorage.getItem('logtek_biometric_username') ||
        ''
      );
    }
    return '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('logtek_remember_me') === '1';
    }
    return false;
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [expiredNotice, setExpiredNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricInfo, setBiometricInfo] = useState<BiometricSupportInfo | null>(null);

  const { user, isAuthenticated, isLoading, login, biometricLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setPageTitle('Log In');
    if (typeof window !== 'undefined') {
      const isRemembered = localStorage.getItem('logtek_remember_me') === '1';
      if (isRemembered) {
        setRememberMe(true);
        const savedUser = localStorage.getItem('logtek_remember_username');
        if (savedUser && !username) {
          setUsername(savedUser);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !loading && !biometricLoading && !success) {
      const targetRole = (user.role || 'user').toLowerCase().trim();
      const targetPath = getRoleHomePath(targetRole);
      navigate(targetPath, { replace: true });
    }
  }, [isLoading, isAuthenticated, user, loading, biometricLoading, success, navigate]);

  useEffect(() => {
    getBiometricSupport().then(setBiometricInfo).catch(() => {});

    const params = new URLSearchParams(location.search);
    if (params.get('expired') === '1' || (location.state as any)?.sessionExpired) {
      const msg =
        (location.state as any)?.message ||
        'Your session expired due to inactivity. Please log in again to continue.';
      setExpiredNotice(msg);
    } else if ((location.state as any)?.registered) {
      setSuccess((location.state as any)?.message || 'Account created! You can log in now.');
    }
  }, [location]);

  const handleBiometricLogin = async () => {
    setError('');
    setSuccess('');

    if (biometricInfo && !biometricInfo.supported) {
      setError('Biometric authentication / Passkeys are not supported by your current browser.');
      return;
    }

    const currentIdent =
      username.trim() ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('logtek_remember_username') ||
          localStorage.getItem('logtek_biometric_username') ||
          ''
        : '') ||
      undefined;

    setBiometricLoading(true);
    try {
      const loggedInUser = await biometricLogin(currentIdent);
      setSuccess('Login successfully');

      const targetRole = (loggedInUser?.role || 'user').toLowerCase().trim();
      const targetPath = getRoleHomePath(targetRole);

      setTimeout(() => {
        try {
          navigate(targetPath, { replace: true });
        } catch (_) {}
        setTimeout(() => {
          if (window.location.pathname === '/login' || window.location.pathname.endsWith('/login')) {
            window.location.href = targetPath;
          }
        }, 300);
      }, 600);
    } catch (err: any) {
      setError(err.message || 'Biometric authentication was cancelled or failed.');
    } finally {
      setBiometricLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const cleanUsername = username.trim();
      const loggedInUser = await login({ username: cleanUsername, password });
      setSuccess('Login successfully');

      if (typeof window !== 'undefined') {
        if (rememberMe) {
          localStorage.setItem('logtek_remember_me', '1');
          localStorage.setItem('logtek_remember_username', cleanUsername);
        } else {
          localStorage.removeItem('logtek_remember_me');
          localStorage.removeItem('logtek_remember_username');
        }

        const currentToken = localStorage.getItem('logtek_token');
        if (currentToken) {
          localStorage.setItem('logtek_biometric_token', currentToken);
        }
        if (loggedInUser) {
          localStorage.setItem('logtek_biometric_user', JSON.stringify(loggedInUser));
          localStorage.setItem('logtek_biometric_username', cleanUsername);
          localStorage.setItem('logtek_native_biometric_enabled', 'true');
        }
      }

      const targetRole = (loggedInUser?.role || 'user').toLowerCase().trim();
      const targetPath = getRoleHomePath(targetRole);

      setTimeout(() => {
        try {
          navigate(targetPath, { replace: true });
        } catch (_) {}
        setTimeout(() => {
          if (window.location.pathname === '/login' || window.location.pathname.endsWith('/login')) {
            window.location.href = targetPath;
          }
        }, 300);
      }, 600);
    } catch (err: any) {
      // Email not verified: the server has just emailed a new code, so go straight to the code page
      const v = err?.data?.details;
      if (v?.requiresVerification && v.email) {
        navigate(`/verify?email=${encodeURIComponent(v.email)}&sent=${v.codeSent === false ? '0' : '1'}`, { replace: true });
        return;
      }
      setError(err.message || 'Invalid username or password. Please try again.');
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white placeholder:text-[#71717A] dark:placeholder:text-[#71717A] border border-black/15 dark:border-white/15 focus:border-brand dark:focus:border-brand focus:outline-none transition-colors text-sm';

  return (
    <AuthShell
      eyebrow="XAVIERSTORE ACCESS"
      title="Welcome back to"
      highlightText={`${site}.`}
      subtitle="Access your wallet, manage social boosts, virtual numbers, VTU & bill payments in one seamless dashboard."
      formTitle="Sign in to your account"
      formSubtitle="Enter your credentials below to continue."
    >
      {expiredNotice && (
        <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2.5">
          <Clock className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{expiredNotice}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Username */}
        <div>
          <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1.5">
            Username or Email
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-3.5 text-[#71717A] dark:text-[#A1A1AA]">
              <User className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username or email"
              required
              autoComplete="username"
              className={inputClass}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#09090B] dark:text-[#D4D4D8]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <span className="absolute left-3.5 top-3.5 text-[#71717A] dark:text-[#A1A1AA]">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-3.5 text-[#71717A] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Remember Me */}
        <label className="flex items-center gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-black/20 dark:border-white/20 accent-brand dark:accent-brand"
          />
          <span>Remember my username</span>
        </label>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="btn-sheen w-full h-12 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4 transition-transform" />
            </>
          )}
        </button>

        {/* Biometric / Passkey Login */}
        {biometricInfo?.supported && (
          <button
            type="button"
            onClick={handleBiometricLogin}
            disabled={biometricLoading}
            className="w-full h-11 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#09090B] text-[#09090B] dark:text-[#E4E4E7] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {biometricLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : biometricInfo.biometryType === 'face' ? (
              <ScanFace className="w-4 h-4" />
            ) : (
              <Fingerprint className="w-4 h-4" />
            )}
            <span>Sign in with Biometrics / Passkey</span>
          </button>
        )}

        {/* Footer Link */}
        <p className="text-center text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] pt-2">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-bold text-[#09090B] dark:text-white underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default Login;
