import { useEffect, useState } from 'react';
import { Calendar, Heart, LifeBuoy, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import type {
  Booking,
  SupportTicket,
  Trip,
  UserProfile,
} from '../types/marketplace';
import { formatInr } from '../utils/marketplaceLogic';
import type { ActiveWorkspace } from './HeaderNav';

interface UserDashboardProps {
  user: UserProfile;
  bookings: Booking[];
  trips: Trip[];
  wishlistIds: string[];
  supportTickets: SupportTicket[];
  onNavigate: (view: ActiveWorkspace) => void;
  onSelectTrip: (trip: Trip) => void;
  onSaveProfile: (
    updates: Pick<
      UserProfile,
      'displayName' | 'phone' | 'emergencyContactName' | 'emergencyContactPhone'
    >,
  ) => Promise<void>;
}

export function UserDashboard({
  user,
  bookings,
  trips,
  wishlistIds,
  supportTickets,
  onNavigate,
  onSelectTrip,
  onSaveProfile,
}: UserDashboardProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone || '');
  const [emgName, setEmgName] = useState(user.emergencyContactName || '');
  const [emgPhone, setEmgPhone] = useState(user.emergencyContactPhone || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setDisplayName(user.displayName);
    setPhone(user.phone || '');
    setEmgName(user.emergencyContactName || '');
    setEmgPhone(user.emergencyContactPhone || '');
  }, [user.uid, user.displayName, user.phone, user.emergencyContactName, user.emergencyContactPhone]);

  const activeBookings = bookings.filter((b) => b.bookingStatus === 'Confirmed');
  const totalSpend = activeBookings.reduce((sum, b) => sum + b.grossAmount, 0);
  const wishlistTrips = trips.filter((t) => wishlistIds.includes(t.id));
  const openTickets = supportTickets.filter((t) => t.status !== 'Resolved').length;

  const nextBooking = activeBookings[0];
  const nextTrip = nextBooking ? trips.find((t) => t.id === nextBooking.tripId) : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveProfile({
        displayName: displayName.trim() || user.displayName,
        phone: phone.trim(),
        emergencyContactName: emgName.trim(),
        emergencyContactPhone: emgPhone.trim(),
      });
      setSavedMsg('Traveller & emergency contact profile updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#DFBE58]">Traveller Workspace</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F0E4]">
            Welcome back, {user.displayName}
          </h1>
          <p className="text-sm text-[#B8BFA9]">
            Track upcoming departures, saved destinations, personal emergency contacts, and support activity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold hover:brightness-105 cursor-pointer whitespace-nowrap"
        >
          Browse New Trips
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-1.5">
          <p className="text-xs text-[#B8BFA9] flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
            Confirmed Bookings
          </p>
          <p className="font-display text-2xl font-bold text-[#F6F0E4] tabular-nums">
            {activeBookings.length}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-1.5">
          <p className="text-xs text-[#B8BFA9] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
            Total Trip Spend
          </p>
          <p className="font-display text-2xl font-bold text-[#8FE3B6] tabular-nums">
            {formatInr(totalSpend)}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-1.5">
          <p className="text-xs text-[#B8BFA9] flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            Saved Wishlist
          </p>
          <p className="font-display text-2xl font-bold text-[#F6F0E4] tabular-nums">
            {wishlistTrips.length}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-1.5">
          <p className="text-xs text-[#B8BFA9] flex items-center gap-1.5">
            <LifeBuoy className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
            Open Support Tickets
          </p>
          <p className="font-display text-2xl font-bold text-[#DFBE58] tabular-nums">
            {openTickets}
          </p>
        </div>
      </div>

      {/* Main Split: Next Departure + Profile/SOS Contact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Next Trip Card */}
          <section className="p-6 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F6F0E4]">Next Scheduled Departure</h2>
              <button
                type="button"
                onClick={() => onNavigate('mytrips')}
                className="text-xs font-semibold text-[#DFBE58] hover:text-[#F2D980] underline cursor-pointer"
              >
                Open My Trips &amp; Safety
              </button>
            </div>

            {nextBooking ? (
              <div className="space-y-4 pt-2 border-t border-[#D4AF37]/15">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#DFBE58] tabular-nums">
                      {nextBooking.bookingCode} · {nextBooking.destinationName} · Status:{' '}
                      {nextTrip?.tripStatus || 'Upcoming'}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#F6F0E4]">
                      {nextBooking.tripTitle}
                    </h3>
                    <p className="text-xs text-[#D6CFC0] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#DFBE58] shrink-0" aria-hidden="true" />
                      Pickup: {nextBooking.pickupPoint} · Departs {nextBooking.departureDate}
                    </p>
                  </div>
                  <p className="font-display text-lg font-bold text-[#8FE3B6] tabular-nums">
                    {formatInr(nextBooking.grossAmount)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {nextTrip && (
                    <button
                      type="button"
                      onClick={() => onSelectTrip(nextTrip)}
                      className="px-4 py-2 rounded-xl bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/25 text-xs font-semibold text-[#F6F0E4] cursor-pointer"
                    >
                      View Itinerary &amp; Agency Info
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('mytrips')}
                    className="px-4 py-2 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-xs font-semibold text-[#DFBE58] cursor-pointer"
                  >
                    Manage Booking &amp; SOS
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-6 text-sm text-[#B8BFA9] space-y-3 border-t border-[#D4AF37]/15">
                <p>You have no upcoming trips booked yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="px-4 py-2 rounded-xl bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/25 text-xs font-semibold text-[#F6F0E4] cursor-pointer"
                >
                  Explore Bengaluru Trips
                </button>
              </div>
            )}
          </section>

          {/* Wishlist Quick Grid */}
          <section className="p-6 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
                Saved Trips ({wishlistTrips.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('destinations')}
                className="text-xs font-semibold text-[#DFBE58] hover:text-[#F2D980] underline cursor-pointer"
              >
                Explore Destinations
              </button>
            </div>
            {wishlistTrips.length === 0 ? (
              <p className="text-sm text-[#B8BFA9]">
                Tap the heart icon on any trip card to keep shortlist options handy here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {wishlistTrips.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTrip(t)}
                    className="text-left p-4 rounded-xl bg-[#0D231A] border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 transition-colors cursor-pointer space-y-1"
                  >
                    <p className="text-xs text-[#B8BFA9]">
                      {t.destinationName} · {t.durationLabel}
                    </p>
                    <p className="font-display text-sm font-bold text-[#F6F0E4] truncate">{t.title}</p>
                    <p className="text-xs font-mono font-semibold text-[#8FE3B6] tabular-nums">
                      {formatInr(t.pricePerPerson)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Traveller Profile & Personal Emergency Contact */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="p-6 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#DFBE58]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
                  Traveller &amp; Safety Profile
                </h2>
                <p className="text-xs text-[#B8BFA9]">{user.email}</p>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#D4AF37]/15">
              <div>
                <label htmlFor="ud-name" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Full Name
                </label>
                <input
                  id="ud-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-[#081711] border border-[#D4AF37]/25 rounded-lg text-[#F6F0E4] focus:outline-2 focus:outline-[#D4AF37]"
                />
              </div>

              <div>
                <label htmlFor="ud-phone" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Mobile Number
                </label>
                <input
                  id="ud-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3 py-2 text-sm bg-[#081711] border border-[#D4AF37]/25 rounded-lg text-[#F6F0E4] font-mono focus:outline-2 focus:outline-[#D4AF37]"
                />
              </div>

              <div>
                <label htmlFor="ud-emg-name" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Personal Emergency Contact Name
                </label>
                <input
                  id="ud-emg-name"
                  type="text"
                  value={emgName}
                  onChange={(e) => setEmgName(e.target.value)}
                  placeholder="Family member or trusted friend"
                  className="w-full px-3 py-2 text-sm bg-[#081711] border border-[#D4AF37]/25 rounded-lg text-[#F6F0E4] focus:outline-2 focus:outline-[#D4AF37]"
                />
              </div>

              <div>
                <label htmlFor="ud-emg-phone" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Personal Emergency Contact Phone
                </label>
                <input
                  id="ud-emg-phone"
                  type="tel"
                  value={emgPhone}
                  onChange={(e) => setEmgPhone(e.target.value)}
                  placeholder="+91 98450 11111"
                  className="w-full px-3 py-2 text-sm bg-[#081711] border border-[#D4AF37]/25 rounded-lg text-[#F6F0E4] font-mono focus:outline-2 focus:outline-[#D4AF37]"
                />
              </div>
            </div>

            {savedMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{savedMsg}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold hover:brightness-105 cursor-pointer"
            >
              {saving ? 'Saving Profile...' : 'Save Traveller Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
