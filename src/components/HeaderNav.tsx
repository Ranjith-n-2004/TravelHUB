import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { UserProfile } from '../types/marketplace';

export type ActiveWorkspace =
  | 'explore'
  | 'destinations'
  | 'mytrips'
  | 'dashboard'
  | 'operator';

interface HeaderNavProps {
  activeView: ActiveWorkspace;
  onNavigate: (view: ActiveWorkspace) => void;
  user: UserProfile;
  authLoading: boolean;
  onSignOut: () => void;
}

const PUBLIC_NAV_BY_ROLE: Record<'traveller' | 'operator', { id: ActiveWorkspace; label: string }[]> = {
  traveller: [
    { id: 'explore', label: 'Explore' },
    { id: 'destinations', label: 'Destinations' },
    { id: 'mytrips', label: 'My Trips' },
    { id: 'dashboard', label: 'Dashboard' },
  ],
  operator: [{ id: 'operator', label: 'Operator Dashboard' }],
};

export function HeaderNav({
  activeView,
  onNavigate,
  user,
  authLoading,
  onSignOut,
}: HeaderNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const effectiveRole = user.role === 'operator' ? 'operator' : 'traveller';
  const navItems = PUBLIC_NAV_BY_ROLE[effectiveRole];
  const defaultWorkspace = navItems[0].id;

  return (
    <header className="sticky top-0 z-40 bg-[#090D16]/95 backdrop-blur border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href={`#${defaultWorkspace}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(defaultWorkspace);
            setMobileOpen(false);
          }}
          className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-white via-teal-200 to-emerald-300 bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400"
        >
          TravelHub
        </a>

        {/* Zone 2: Strict public role-scoped single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 ${
                  isActive
                    ? 'border-teal-400 text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-white hover:border-white/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onSignOut}
            disabled={authLoading}
            aria-label={`Signed in as ${user.displayName}. Click to sign out`}
            className="px-4 py-2 text-xs font-semibold text-slate-100 bg-slate-800/90 border border-white/15 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[200px] truncate"
          >
            {user.displayName} · Sign out
          </button>

          {navItems.length > 1 && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 text-slate-300 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {mobileOpen && navItems.length > 1 && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-white/10 bg-[#0F172A] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-500/15 text-teal-300 font-semibold'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
