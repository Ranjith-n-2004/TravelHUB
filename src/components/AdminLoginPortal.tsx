import { useState } from 'react';
import { Ban, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';

interface AdminLoginPortalProps {
  status: 'unauthenticated' | 'verifying' | 'forbidden';
  authLoading: boolean;
  authError: string | null;
  currentEmail?: string | null;
  onAdminEmailLogin: (email: string, password: string) => Promise<void>;
  onAdminGoogleLogin: () => Promise<void>;
  onSignOut: () => void;
  onReturnHome: () => void;
}

export function AdminLoginPortal({
  status,
  authLoading,
  authError,
  currentEmail,
  onAdminEmailLogin,
  onAdminGoogleLogin,
  onSignOut,
  onReturnHome,
}: AdminLoginPortalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAdminEmailLogin(email.trim(), password);
  };

  return (
    <div className="min-h-screen bg-[#0A1D15] text-[#F6F0E4] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#10291F] border border-[#D4AF37]/30 rounded-2xl p-8 space-y-6 shadow-2xl">
        {status === 'forbidden' ? (
          <>
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center">
              <Ban className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-rose-400 tabular-nums">
                HTTP 403 · Access Forbidden
              </p>
              <h1 className="font-display text-2xl font-bold text-[#F6F0E4]">
                Administrator Authorization Required
              </h1>
              <p className="text-sm text-[#D6CFC0] leading-relaxed">
                {currentEmail
                  ? `The account "${currentEmail}" does not have verified platform administrator permissions.`
                  : 'Your current session does not hold verified administrator permissions.'}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignOut}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Sign Out &amp; Use Authorized Admin Account
              </button>
              <button
                type="button"
                onClick={onReturnHome}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A1D15] hover:bg-[#153528] border border-[#D4AF37]/25 text-[#F6F0E4] text-xs font-semibold transition-colors cursor-pointer"
              >
                Return to Public Website
              </button>
            </div>
          </>
        ) : status === 'verifying' ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#DFBE58] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#F6F0E4]">
              Verifying Administrator Credentials
            </h1>
            <p className="text-xs text-[#C8C0AF]">
              Checking Firebase authentication token and administrator registry...
            </p>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#DFBE58] flex items-center justify-center">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#DFBE58]">
                TravelHub · Restricted Governance Console
              </p>
              <h1 className="font-display text-2xl font-bold text-[#F6F0E4]">
                Management Portal Sign-In
              </h1>
              <p className="text-sm text-[#D6CFC0] leading-relaxed">
                Access is restricted to verified platform administrators. Sign in with your administrator email and password.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="adm-email" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#DFBE58] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="adm-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@domain.com"
                    required
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#0A1D15] text-[#F6F0E4] placeholder:text-[#84958A] border border-[#D4AF37]/25 rounded-xl focus:outline-2 focus:outline-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#DFBE58] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="adm-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    className="w-full pl-9 pr-10 py-2 text-sm bg-[#0A1D15] text-[#F6F0E4] placeholder:text-[#84958A] border border-[#D4AF37]/25 rounded-xl focus:outline-2 focus:outline-[#D4AF37]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2 p-0.5 text-[#C8C0AF] hover:text-[#F6F0E4] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] hover:brightness-105 text-[#0A1D15] text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
                >
                  {authLoading ? 'Authenticating...' : 'Sign in to Management Portal'}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#D4AF37]/20" />
                  <span className="px-3 text-[11px] uppercase tracking-wider text-[#9FB0A5]">or</span>
                  <div className="flex-grow border-t border-[#D4AF37]/20" />
                </div>

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onAdminGoogleLogin()}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#F7F2E6] hover:bg-white text-[#0A1D15] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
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
                  Continue with Google (Admin)
                </button>

                <button
                  type="button"
                  onClick={onReturnHome}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0A1D15] hover:bg-[#153528] border border-[#D4AF37]/25 text-[#D6CFC0] text-xs font-medium transition-colors cursor-pointer"
                >
                  Return to Public Marketplace
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
