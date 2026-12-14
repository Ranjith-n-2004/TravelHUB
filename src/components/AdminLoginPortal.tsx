import { Ban, Lock, ShieldCheck } from 'lucide-react';

interface AdminLoginPortalProps {
  status: 'unauthenticated' | 'verifying' | 'forbidden';
  authLoading: boolean;
  authError: string | null;
  currentEmail?: string | null;
  onAdminGoogleLogin: () => void;
  onSignOut: () => void;
  onReturnHome: () => void;
}

export function AdminLoginPortal({
  status,
  authLoading,
  authError,
  currentEmail,
  onAdminGoogleLogin,
  onSignOut,
  onReturnHome,
}: AdminLoginPortalProps) {
  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#111827] border border-white/10 rounded-2xl p-8 space-y-6">
        {status === 'forbidden' ? (
          <>
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center">
              <Ban className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-rose-400 tabular-nums">
                HTTP 403 · Access Forbidden
              </p>
              <h1 className="font-display text-2xl font-bold text-white">
                Administrator Authorization Required
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentEmail
                  ? `The account "${currentEmail}" does not have platform administrator permissions.`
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
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Return to Public Website
              </button>
            </div>
          </>
        ) : status === 'verifying' ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-lg font-bold text-white">
              Verifying Administrator Credentials
            </h1>
            <p className="text-xs text-slate-400">
              Checking Firebase authentication token and server-side administrator registry...
            </p>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-cyan-300">
                TravelHub · Restricted Governance Console
              </p>
              <h1 className="font-display text-2xl font-bold text-white">
                Management Portal Sign-In
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Access is enforced by Firebase Authentication and Firestore administrator rules. Sign in with an authorized administrator Google account.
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

            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={authLoading}
                onClick={onAdminGoogleLogin}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {authLoading ? 'Authenticating...' : 'Sign in with Authorized Google Account'}
              </button>

              <button
                type="button"
                onClick={onReturnHome}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-white/10 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                Return to Public Marketplace
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
