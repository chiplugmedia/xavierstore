import React, { useEffect, useState } from 'react';
import { setPageTitle, useSiteName } from '../../components/brand/BrandLogo';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  User,
  Mail,
  Phone,
  Gift,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ArrowRight,
  Users,
} from 'lucide-react';
import { AuthShell } from '../../components/auth/AuthShell';

export const Register: React.FC = () => {
  const site = useSiteName();
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    username: '',
    email: '',
    phone: '',
    gender: '',
    password: '',
    confirmPassword: '',
  });

  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setPageTitle('Create Account');
  }, []);

  // invite code from ?ref=CODE — remembered for 30 days in case they come back later
  const [searchParams] = useSearchParams();
  const [refCode, setRefCode] = useState<string>(() => {
    const fromUrl = (searchParams.get('ref') || '').trim().toUpperCase();
    try {
      if (/^[A-Z0-9]{4,12}$/.test(fromUrl)) {
        localStorage.setItem('ref_code', JSON.stringify({ code: fromUrl, at: Date.now() }));
        return fromUrl;
      }
      const saved = JSON.parse(localStorage.getItem('ref_code') || 'null');
      if (saved?.code && Date.now() - Number(saved.at) < 30 * 86400000) return String(saved.code);
    } catch {
      /* storage blocked */
    }
    return '';
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.gender) {
      setError('Please select your gender.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!agreedTerms) {
      setError('Please agree to the Terms and Privacy Policy.');
      return;
    }

    setLoading(true);

    try {
      const result = await register({
        username: formData.username.trim(),
        firstname: formData.firstname.trim(),
        lastname: formData.lastname.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        phonenumber: formData.phone.trim(),
        gender: (formData.gender || 'male').toLowerCase(),
        password: formData.password,
        confirm_password: formData.confirmPassword,
        confirmPassword: formData.confirmPassword,
        ref: refCode.trim().toUpperCase() || undefined,
      });

      // Email verification can be switched off in Admin → Settings
      if (result?.requiresVerification === false) {
        navigate('/login', { state: { registered: true, message: result?.message || 'Account created! You can log in now.' } });
      } else {
        navigate(`/verify?email=${encodeURIComponent(formData.email.trim())}`);
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white placeholder:text-[#71717A] border border-black/15 dark:border-white/15 focus:border-brand dark:focus:border-brand focus:outline-none transition-colors text-sm';

  return (
    <AuthShell
      eyebrow="CREATE ACCOUNT"
      title="Start growing on"
      highlightText={`${site}.`}
      subtitle="Join thousands of creators, agencies, and resellers using one wallet for boosts, accounts, OTP numbers, and bill payments."
      formTitle="Create your account"
      formSubtitle="Sign up in seconds — no complicated verification needed."
    >
      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* First & Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              First Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <input
                type="text"
                value={formData.firstname}
                onChange={(e) => setFormData({ ...formData, firstname: e.target.value })}
                placeholder="First name"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              Last Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <input
                type="text"
                value={formData.lastname}
                onChange={(e) => setFormData({ ...formData, lastname: e.target.value })}
                placeholder="Last name"
                required
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Username & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="Username"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              Gender
            </label>
            <div className="relative">
              <Users className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                required
                className={inputClass}
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="you@example.com"
              required
              className={inputClass}
            />
          </div>
        </div>

        {/* Phone */}
        <div>
          <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
            Phone Number
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+234 800 000 0000"
              required
              className={inputClass}
            />
          </div>
        </div>

        {/* Password & Confirm Password */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Min 8 chars"
                required
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-3 text-[#71717A] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Repeat password"
                required
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                className="absolute right-3 top-3 text-[#71717A] cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Referral code (optional) */}
        <div>
          <label className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] block mb-1">
            Referral Code <span className="font-normal text-[#A1A1AA]">(optional)</span>
          </label>
          <div className="relative">
            <Gift className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase())}
              placeholder="Enter a friend's code"
              autoCapitalize="characters"
              autoComplete="off"
              className={`${inputClass} uppercase tracking-widest`}
            />
          </div>
        </div>

        {/* Terms */}
        <label className="flex items-start gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA] cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={agreedTerms}
            onChange={(e) => setAgreedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-black/20 dark:border-white/20 accent-brand dark:accent-brand"
          />
          <span>
            I agree to the{' '}
            <Link to="/terms" className="font-semibold underline text-[#09090B] dark:text-white">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="font-semibold underline text-[#09090B] dark:text-white">
              Privacy Policy
            </Link>
            .
          </span>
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
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4 transition-transform" />
            </>
          )}
        </button>

        <p className="text-center text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] pt-1">
          Already have an account?{' '}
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
};

export default Register;
