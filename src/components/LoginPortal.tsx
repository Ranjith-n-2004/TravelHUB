import { useState } from 'react';
import { Briefcase, Compass, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { SEED_DESTINATIONS } from '../data/seedData';

export type PublicLoginRole = 'traveller' | 'operator';
export type AuthMode = 'login' | 'signup';

export interface EmailAuthPayload {
  mode: AuthMode;
  role: PublicLoginRole;
  fullName: string;
  email: string;
  password: string;
}

interface LoginPortalProps {
  authLoading: boolean;
  authError: string | null;
  onEmailAuth: (payload: EmailAuthPayload) => Promise<void>;
  onGoogleSignIn: (role: PublicLoginRole) => Promise<void>;
}

const FEATURED_PLACES = SEED_DESTINATIONS.slice(0, 5);

export function LoginPortal({
  authLoading,
  authError,
  onEmailAuth,
  onGoogleSignIn,
}: LoginPortalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<PublicLoginRole>('traveller');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'signup' && fullName.trim().length < 2) {
      setLocalError('Please enter your full name to create an account.');
      return;
    }

    await onEmailAuth({
      mode,
      role,
      fullName: fullName.trim(),
      email: cleanEmail,
      password,
    });
  };

  const visibleError = localError || authError;

  return (
    <section className="relative min-h-[calc(100vh-44px)] flex items-center px-4 sm:px-6 lg:px-8 py-10 sm:py-12 overflow-hidden bg-[#081510]">
      {/* Attached TravelHub Journey Beyond Limits Emblem Background */}
      <img
        src="/assets/aistudio/image_827d317e.png"
        alt="TravelHub Journey Beyond Limits emblem background"
        className="absolute inset-0 w-full h-full object-contain object-center opacity-55 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#081510]/88 via-[#0A1D15]/45 to-[#081510]/75"
      />

      <div className="relative z-10 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Tourist Showcase (below auth card on mobile, left column on desktop) */}
        <div className="order-2 lg:order-1 lg:col-span-6 space-y-5 sm:space-y-6 text-[#F6F0E4]">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#DFBE58]">
            TravelHub · Departing Bengaluru
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#F6F0E4] [text-wrap:balance]">
            Curated heritage &amp; wilderness escapes across South India
          </h1>
          <p className="text-sm sm:text-base text-[#DDD4C2] leading-relaxed max-w-xl">
            Explore verified multi-vendor journeys from Bengaluru to misty coffee estates, UNESCO stone temples, and Arabian Sea coves—complete with transparent coach schedules, agency helplines, and active-trip safety support.
          </p>

          {/* Featured Tourist Destinations Preview Strip */}
          <div className="pt-2 space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#DFBE58]">
              Signature Tourist Corridors
            </p>
            <div className="flex sm:grid sm:grid-cols-5 gap-2.5 overflow-x-auto pb-1 snap-x">
              {FEATURED_PLACES.map((place) => (
                <div
                  key={place.id}
                  className="min-w-[126px] sm:min-w-0 snap-start rounded-xl overflow-hidden border border-[#D4AF37]/30 bg-[#0F271D]/90 shrink-0 sm:shrink"
                >
                  <img
                    src={place.imageUrl}
                    alt={`${place.name}, ${place.region}`}
                    className="w-full h-16 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="px-2.5 py-1.5">
                    <p className="font-display text-xs font-semibold text-[#F6F0E4] truncate">
                      {place.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#DFBE58] tabular-nums">
                      {place.distanceFromBengaluruKm} km
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Heritage Cream Sign-Up & Login Card (first on mobile so signup/login is immediately visible) */}
        <div className="order-1 lg:order-2 lg:col-span-6">
          <div className="w-full max-w-md mx-auto bg-[#F7F2E6] text-[#0D251B] rounded-2xl border border-[#D4AF37]/50 shadow-2xl p-6 sm:p-8 space-y-6">
            {/* Mode Switcher: Login vs Sign Up */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Account authentication mode"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EAE2CF] border border-[#0D251B]/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setLocalError(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#0F2A1F] text-[#F7F2E6] shadow-sm'
                      : 'text-[#2D4739] hover:text-[#0D251B]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setLocalError(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#0F2A1F] text-[#F7F2E6] shadow-sm'
                      : 'text-[#2D4739] hover:text-[#0D251B]'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold text-[#0D251B]">
                  {mode === 'login' ? 'Welcome back to TravelHub' : 'Create your TravelHub account'}
                </h2>
                <p className="text-xs text-[#3C5849]">
                  {mode === 'login'
                    ? 'Sign in with your email and password to open your workspace.'
                    : 'Register with email and password as a Traveller or Tour Operator.'}
                </p>
              </div>
            </div>

            {/* Public Role Selection: Strictly Traveller Login or Operator Login */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#1B3A2C]">Select Workspace</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="role-select-traveller"
                  onClick={() => setRole('traveller')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'traveller'
                      ? 'bg-[#0F2A1F] text-[#F7F2E6] border-[#D4AF37]'
                      : 'bg-[#EFE8D7] text-[#1A382A] border-[#0D251B]/15 hover:border-[#0D251B]/35'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Compass
                      className={`w-4 h-4 ${role === 'traveller' ? 'text-[#DFBE58]' : 'text-[#2B5340]'}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold">Traveller</span>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      role === 'traveller' ? 'text-[#D6CFC0]' : 'text-[#446354]'
                    }`}
                  >
                    Explore &amp; book trips
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="role-select-operator"
                  onClick={() => setRole('operator')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'operator'
                      ? 'bg-[#0F2A1F] text-[#F7F2E6] border-[#D4AF37]'
                      : 'bg-[#EFE8D7] text-[#1A382A] border-[#0D251B]/15 hover:border-[#0D251B]/35'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Briefcase
                      className={`w-4 h-4 ${role === 'operator' ? 'text-[#DFBE58]' : 'text-[#2B5340]'}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold">Operator</span>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      role === 'operator' ? 'text-[#D6CFC0]' : 'text-[#446354]'
                    }`}
                  >
                    Agency &amp; fleet desk
                  </p>
                </button>
              </div>
            </div>

            {visibleError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-medium"
              >
                {visibleError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-semibold text-[#183528] mb-1">
                    {role === 'operator' ? 'Representative / Operator Name' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#476857] absolute left-3 top-2.5"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={role === 'operator' ? 'e.g., Arjun Kulkarni' : 'e.g., Ananya Rao'}
                      required
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white text-[#0D251B] placeholder:text-[#6B7F73] border border-[#0D251B]/20 rounded-xl focus:outline-2 focus:outline-[#B88F2A]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#183528] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#476857] absolute left-3 top-2.5"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white text-[#0D251B] placeholder:text-[#6B7F73] border border-[#0D251B]/20 rounded-xl focus:outline-2 focus:outline-[#B88F2A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#183528] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#476857] absolute left-3 top-2.5"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    className="w-full pl-9 pr-10 py-2 text-sm bg-white text-[#0D251B] placeholder:text-[#6B7F73] border border-[#0D251B]/20 rounded-xl focus:outline-2 focus:outline-[#B88F2A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2 p-0.5 text-[#476857] hover:text-[#0D251B] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] hover:brightness-105 text-[#0A1D15] text-xs font-bold tracking-wide shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                {authLoading
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? `Log In as ${role === 'operator' ? 'Operator' : 'Traveller'}`
                    : `Create ${role === 'operator' ? 'Operator' : 'Traveller'} Account`}
              </button>
            </form>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[#0D251B]/15" />
              <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#4F6B5D]">
                or
              </span>
              <div className="flex-grow border-t border-[#0D251B]/15" />
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void onGoogleSignIn(role)}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-[#EFE8D7] border border-[#0D251B]/20 text-[#0D251B] text-xs font-bold flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.22 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.02 14.03c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.21H1.01C.37 7.49 0 8.95 0 10.5s.37 3.01 1.01 4.29l4.01-3.14v2.38Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.78 1.01 6.21l4.01 3.14C6 6.94 8.75 4.75 12 4.75Z"
                />
              </svg>
              Continue with Google as {role === 'operator' ? 'Operator' : 'Traveller'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
