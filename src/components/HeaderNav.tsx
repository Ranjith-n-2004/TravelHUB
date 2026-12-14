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
  onGoHome: () => void;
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
  onGoHome,
  user,
  authLoading,
  onSignOut,
}: HeaderNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const effectiveRole = user.role === 'operator' ? 'operator' : 'traveller';
  const navItems = PUBLIC_NAV_BY_ROLE[effectiveRole];

  return (
    <header className="sticky top-0 z-40 bg-[#0A1D15]/95 backdrop-blur border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark & Emblem — clicking takes directly to homepage */}
        <button
          type="button"
          onClick={() => {
            onGoHome();
            setMobileOpen(false);
          }}
          aria-label="TravelHub Home"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] rounded-md"
        >
          <img
            src="/assets/aistudio/image_827d317e.png"
            alt=""
            className="w-8 h-8 rounded-lg object-cover border border-[#D4AF37]/40"
          />
          <span className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-[#F6F0E4] via-[#E5C466] to-[#D4AF37] bg-clip-text text-transparent group-hover:brightness-110">
            TravelHub
          </span>
        </button>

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
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] ${
                  isActive
                    ? 'border-[#D4AF37] text-[#F6F0E4] font-semibold'
                    : 'border-transparent text-[#B8BFA9] hover:text-[#F6F0E4] hover:border-[#D4AF37]/40'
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
            className="px-4 py-2 text-xs font-semibold text-[#F6F0E4] bg-[#10291F] border border-[#D4AF37]/30 rounded-lg hover:bg-[#16372A] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[200px] truncate"
          >
            {user.displayName} · Sign out
          </button>

          {navItems.length > 1 && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 text-[#D6CFC0] rounded-lg hover:bg-[#10291F] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {mobileOpen && navItems.length > 1 && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#D4AF37]/20 bg-[#0D231A] px-4 py-3 flex flex-col gap-1"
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
                    ? 'bg-[#D4AF37]/15 text-[#DFBE58] font-semibold'
                    : 'text-[#D6CFC0] hover:bg-[#143326]'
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
