import { Briefcase, Compass } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedData';

export type PublicLoginRole = 'traveller' | 'operator';

interface LoginPortalProps {
  authLoading: boolean;
  authError: string | null;
  onGoogleLogin: (role: PublicLoginRole) => void;
  onDemoLogin: (role: PublicLoginRole) => void;
}

const PUBLIC_ROLE_CARDS: {
  role: PublicLoginRole;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof Compass;
  accentGradient: string;
  ringColor: string;
  iconBg: string;
  googleLabel: string;
  demoLabel: string;
}[] = [
  {
    role: 'traveller',
    title: 'Traveller Login',
    subtitle: 'Explore · Destinations · My Trips · Dashboard',
    description:
      'Discover Karnataka & South India getaways from Bengaluru, check bus schedules & agency contacts, book seats, and access active-trip SOS.',
    icon: Compass,
    accentGradient: 'from-teal-500 to-emerald-400 text-slate-950 hover:from-teal-400 hover:to-emerald-300',
    ringColor: 'border-teal-500/30 hover:border-teal-400/60',
    iconBg: 'bg-teal-500/15 text-teal-300 border border-teal-400/30',
    googleLabel: 'Sign in as Traveller (Google)',
    demoLabel: 'Continue as Demo Traveller',
  },
  {
    role: 'operator',
    title: 'Operator Login',
    subtitle: 'Agency & Fleet Workspace',
    description:
      'Register your travel agency, publish Bengaluru packages, manage seats, configure helpline numbers, and start active trips.',
    icon: Briefcase,
    accentGradient: 'from-amber-400 to-orange-400 text-slate-950 hover:from-amber-300 hover:to-orange-300',
    ringColor: 'border-amber-500/30 hover:border-amber-400/60',
    iconBg: 'bg-amber-500/15 text-amber-300 border border-amber-400/30',
    googleLabel: 'Sign in as Operator (Google)',
    demoLabel: 'Continue as Demo Operator',
  },
];

export function LoginPortal({
  authLoading,
  authError,
  onGoogleLogin,
  onDemoLogin,
}: LoginPortalProps) {
  return (
    <section className="relative min-h-[calc(100vh-44px)] flex items-center justify-center px-4 sm:px-6 py-12 overflow-hidden bg-[#090D16]">
      <img
        src={HERO_IMAGE_URL}
        alt="Western Ghats sunrise road departing Bengaluru"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#090D16]/80 via-[#090D16]/85 to-[#090D16]"
      />

      <div className="relative z-10 w-full max-w-4xl space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-semibold tracking-wide text-teal-300">
            TravelHub · Bengaluru Multi-Vendor Trip Marketplace
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
            Choose your workspace to continue
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Sign in with Google to save your account to Firestore, or preview immediately in demo mode.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="max-w-xl mx-auto p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs text-center"
          >
            {authError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PUBLIC_ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.role}
                data-testid={`login-card-${card.role}`}
                className={`bg-[#111827]/95 backdrop-blur-sm border rounded-2xl p-6 flex flex-col justify-between space-y-6 transition-transform duration-150 hover:-translate-y-0.5 ${card.ringColor}`}
              >
                <div className="space-y-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-400">{card.subtitle}</p>
                    <h2 className="font-display text-xl font-bold text-white">{card.title}</h2>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{card.description}</p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => onGoogleLogin(card.role)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap ${card.accentGradient}`}
                  >
                    {authLoading ? 'Signing in...' : card.googleLabel}
                  </button>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => onDemoLogin(card.role)}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-800 text-slate-100 border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {card.demoLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
