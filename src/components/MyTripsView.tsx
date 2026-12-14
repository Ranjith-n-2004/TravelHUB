import { useState } from 'react';
import {
  AlertCircle,
  Heart,
  LifeBuoy,
  Phone,
  ShieldAlert,
  User,
} from 'lucide-react';
import type {
  Agency,
  Booking,
  PlatformConfig,
  SosRequest,
  SupportTicket,
  Trip,
  UserProfile,
} from '../types/marketplace';
import {
  canActivateSos,
  formatInr,
  generateReadableCode,
  generateSafeId,
  resolveActiveTripContacts,
} from '../utils/marketplaceLogic';
import { SosEmergencyModal } from './SosEmergencyModal';

interface MyTripsViewProps {
  user: UserProfile | null;
  bookings: Booking[];
  trips: Trip[];
  agencies: Agency[];
  wishlistIds: string[];
  sosRequests: SosRequest[];
  supportTickets: SupportTicket[];
  config: PlatformConfig;
  onSelectTrip: (trip: Trip) => void;
  onCancelBooking: (bookingId: string, reason: string) => Promise<void>;
  onRecordSos: (sos: SosRequest) => Promise<void>;
  onLogSosContactAction: (sosId: string, actionLabel: string) => Promise<void>;
  onCreateSupportTicket: (ticket: SupportTicket) => Promise<void>;
  onToggleWishlist: (tripId: string) => void;
}

export function MyTripsView({
  user,
  bookings,
  trips,
  agencies,
  wishlistIds,
  sosRequests,
  supportTickets,
  config,
  onSelectTrip,
  onCancelBooking,
  onRecordSos,
  onLogSosContactAction,
  onCreateSupportTicket,
  onToggleWishlist,
}: MyTripsViewProps) {
  const [subTab, setSubTab] = useState<'upcoming' | 'history' | 'wishlist' | 'support'>('upcoming');
  const [activeSosContext, setActiveSosContext] = useState<{
    booking: Booking;
    trip: Trip;
    agency: Agency | undefined;
  } | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Support ticket form
  const [ticketCategory, setTicketCategory] = useState<SupportTicket['category']>('Booking');
  const [ticketBookingId, setTicketBookingId] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketStatusMsg, setTicketStatusMsg] = useState('');

  const getTrip = (tripId: string) => trips.find((t) => t.id === tripId);
  const getAgency = (agencyId: string) => agencies.find((a) => a.id === agencyId);

  const upcomingAndActiveBookings = bookings.filter((b) => {
    const t = getTrip(b.tripId);
    return (
      b.bookingStatus === 'Confirmed' &&
      (!t || t.tripStatus === 'Upcoming' || t.tripStatus === 'Started')
    );
  });

  const historyBookings = bookings.filter((b) => !upcomingAndActiveBookings.some((u) => u.id === b.id));
  const wishlistTrips = trips.filter((t) => wishlistIds.includes(t.id));

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketDesc.trim().length < 5) {
      setTicketStatusMsg('Please provide a subject and brief description.');
      return;
    }
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: generateSafeId('tkt'),
      ticketCode: generateReadableCode('SUP'),
      travellerUid: user?.uid || 'traveller',
      travellerEmail: user?.email || '',
      bookingId: ticketBookingId || undefined,
      category: ticketCategory,
      subject: ticketSubject.trim(),
      description: ticketDesc.trim(),
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };
    await onCreateSupportTicket(ticket);
    setTicketSubject('');
    setTicketDesc('');
    setTicketStatusMsg(`Support request ${ticket.ticketCode} submitted.`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F6F0E4]">My Trips &amp; Safety</h1>
          <p className="text-sm text-[#B8BFA9]">
            Manage departures, agency helplines, TravelHub support, and active-trip SOS.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#10291F] border border-[#D4AF37]/25 p-1 rounded-xl" role="tablist">
          {(
            [
              { id: 'upcoming', label: `Active & Upcoming (${upcomingAndActiveBookings.length})` },
              { id: 'history', label: `History (${historyBookings.length})` },
              { id: 'wishlist', label: `Wishlist (${wishlistTrips.length})` },
              { id: 'support', label: 'Support & Profile' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={subTab === tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === tab.id
                  ? 'bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] font-bold'
                  : 'text-[#D6CFC0] hover:text-[#F6F0E4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active & Upcoming Trips */}
      {subTab === 'upcoming' && (
        <div className="space-y-6">
          {upcomingAndActiveBookings.length === 0 ? (
            <div className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-10 text-center space-y-2">
              <p className="font-display text-base font-semibold text-[#F6F0E4]">
                No active or upcoming trips yet
              </p>
              <p className="text-sm text-[#B8BFA9]">
                Explore Bengaluru weekend packages and book a trip to view pickup details and active-trip safety controls here.
              </p>
            </div>
          ) : (
            upcomingAndActiveBookings.map((booking) => {
              const trip = getTrip(booking.tripId);
              const agency = getAgency(booking.agencyId);
              const tripStatus = trip?.tripStatus || 'Upcoming';
              const sosEnabled = canActivateSos(tripStatus, booking.bookingStatus);
              const contacts = resolveActiveTripContacts(agency, config);

              return (
                <article
                  key={booking.id}
                  className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#DFBE58] font-mono tabular-nums">
                        Booking {booking.bookingCode} · {booking.destinationName} · Trip Status: {tripStatus}
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
                        {booking.tripTitle}
                      </h2>
                      <p className="text-xs text-[#D6CFC0] tabular-nums">
                        Departs {booking.departureDate} · Pickup: {booking.pickupPoint} · {booking.seatCount} traveller(s) · Paid{' '}
                        <span className="text-[#8FE3B6] font-semibold">{formatInr(booking.grossAmount)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {trip && (
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip)}
                          className="px-3.5 py-2 text-xs font-semibold bg-[#081711] border border-[#D4AF37]/30 text-[#F6F0E4] rounded-lg hover:bg-[#153528] cursor-pointer"
                        >
                          Itinerary
                        </button>
                      )}
                      {tripStatus === 'Upcoming' && (
                        <button
                          type="button"
                          onClick={() => setCancellingId(cancellingId === booking.id ? null : booking.id)}
                          className="px-3.5 py-2 text-xs font-semibold border border-rose-500/40 text-rose-300 rounded-lg hover:bg-rose-950/50 cursor-pointer"
                        >
                          Request Cancellation
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cancellation inline drawer */}
                  {cancellingId === booking.id && (
                    <div className="p-4 bg-[#0D231A] border border-[#D4AF37]/20 rounded-xl space-y-3">
                      <label htmlFor={`cancel-${booking.id}`} className="block text-xs font-semibold text-[#D6CFC0]">
                        Cancellation Reason (Refund evaluated per agency policy)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id={`cancel-${booking.id}`}
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Reason for cancellation..."
                          className="flex-1 px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onCancelBooking(booking.id, cancelReason || 'Schedule conflict');
                            setCancellingId(null);
                            setCancelReason('');
                          }}
                          className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-500 cursor-pointer"
                        >
                          Confirm Cancellation
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Trip Contacts & Backend-Controlled SOS Gate */}
                  {sosEnabled && trip ? (
                    <div
                      data-testid="active-trip-safety-panel"
                      className="p-5 bg-[#0D231A] border border-[#D4AF37]/35 rounded-xl space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-sm font-bold text-[#F6F0E4]">
                            Active Trip Assistance &amp; Emergency SOS
                          </h3>
                          <p className="text-xs text-[#D6CFC0]">
                            Trip has officially started. Keep agency helpline, TravelHub support, and emergency SOS one tap away.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <a
                          href={`tel:${contacts.agencyHelplinePhone}`}
                          className="p-3.5 bg-[#081711] border border-[#D4AF37]/25 rounded-xl hover:border-[#D4AF37]/60 transition-colors flex flex-col justify-between gap-1"
                        >
                          <span className="text-xs font-semibold text-[#F6F0E4] flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
                            Call Agency Help Line
                          </span>
                          <span className="font-mono text-xs text-[#DFBE58] tabular-nums">
                            {contacts.agencyHelplinePhone}
                          </span>
                          <span className="text-[11px] text-[#B8BFA9]">
                            {contacts.agencyName}
                            {contacts.helplineFallbackUsed ? ' (Official number fallback)' : ''}
                          </span>
                        </a>

                        <a
                          href={`tel:${contacts.travelhubSupportNumber}`}
                          className="p-3.5 bg-[#081711] border border-[#D4AF37]/25 rounded-xl hover:border-[#8FE3B6]/60 transition-colors flex flex-col justify-between gap-1"
                        >
                          <span className="text-xs font-semibold text-[#F6F0E4] flex items-center gap-1.5">
                            <LifeBuoy className="w-3.5 h-3.5 text-[#8FE3B6]" aria-hidden="true" />
                            Call TravelHub Support
                          </span>
                          <span className="font-mono text-xs text-[#8FE3B6] tabular-nums">
                            {contacts.travelhubSupportNumber}
                          </span>
                          <span className="text-[11px] text-[#B8BFA9]">
                            Platform support · Separate from agency
                          </span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setActiveSosContext({ booking, trip, agency })}
                          className="p-3.5 bg-rose-600 text-white rounded-xl hover:bg-rose-500 transition-colors flex flex-col justify-between gap-1 text-left cursor-pointer"
                        >
                          <span className="text-xs font-bold flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                            SOS / Emergency Help
                          </span>
                          <span className="text-xs text-rose-100">
                            Dial {contacts.emergencyServicesNumber}, share GPS &amp; alert desk
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#0D231A] border border-[#D4AF37]/20 rounded-xl flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#D6CFC0] flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-[#DFBE58] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Pre-trip status ({tripStatus}): Emergency SOS activates only after your operator officially starts the trip. Need pre-departure help? Call{' '}
                          <a href={`tel:${contacts.agencyPrimaryPhone}`} className="font-semibold text-[#F6F0E4] underline">
                            {contacts.agencyName} ({contacts.agencyPrimaryPhone})
                          </a>{' '}
                          or{' '}
                          <a href={`tel:${contacts.travelhubSupportNumber}`} className="font-semibold text-[#DFBE58] underline">
                            TravelHub Support ({contacts.travelhubSupportNumber})
                          </a>.
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}

          {/* Recorded SOS History */}
          {sosRequests.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-[#D4AF37]/20">
              <h2 className="font-display text-base font-bold text-[#F6F0E4]">
                Your Recorded SOS Events ({sosRequests.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sosRequests.map((sos) => (
                  <div key={sos.id} className="p-4 bg-[#10291F] border border-rose-500/40 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-rose-300">{sos.sosCode}</span>
                      <span className="font-semibold text-[#F6F0E4]">Status: {sos.status}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#F6F0E4]">{sos.tripTitle}</p>
                    <p className="text-xs text-[#B8BFA9] tabular-nums">
                      GPS: {sos.gpsStatus}
                      {sos.latitude !== undefined && sos.longitude !== undefined
                        ? ` (${sos.latitude}, ${sos.longitude})`
                        : ''}{' '}
                      · Actions: {sos.actionsTaken.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* History Tab */}
      {subTab === 'history' && (
        <div className="space-y-4">
          {historyBookings.length === 0 ? (
            <p className="text-sm text-[#B8BFA9] bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-8 text-center">
              No completed, cancelled, or refunded trips yet.
            </p>
          ) : (
            historyBookings.map((b) => {
              const t = getTrip(b.tripId);
              return (
                <div key={b.id} className="p-5 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#DFBE58]">
                      {b.bookingCode} · Booking: {b.bookingStatus} · Refund: {b.refundStatus}
                      {t ? ` · Trip: ${t.tripStatus}` : ''}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#F6F0E4]">{b.tripTitle}</h3>
                    <p className="text-xs text-[#B8BFA9] tabular-nums">
                      {b.departureDate} · {b.seatCount} seat(s) · {formatInr(b.grossAmount)}
                    </p>
                  </div>
                  {b.cancellationReason && (
                    <p className="text-xs text-[#D6CFC0]">Reason: {b.cancellationReason}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {subTab === 'wishlist' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {wishlistTrips.length === 0 ? (
            <p className="md:col-span-3 text-sm text-[#B8BFA9] bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-8 text-center">
              Tap the heart icon on any trip card to save packages to your wishlist.
            </p>
          ) : (
            wishlistTrips.map((trip) => (
              <div key={trip.id} className="p-5 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#DFBE58]">{trip.destinationName} · {trip.durationLabel}</p>
                    <h3 className="font-display text-base font-bold text-[#F6F0E4]">{trip.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(trip.id)}
                    aria-label={`Remove ${trip.title} from wishlist`}
                    className="p-1.5 text-rose-400 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-rose-500" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#D4AF37]/15">
                  <span className="font-display font-bold text-[#8FE3B6] tabular-nums">
                    {formatInr(trip.pricePerPerson)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTrip(trip)}
                    className="text-xs font-semibold text-[#DFBE58] underline cursor-pointer"
                  >
                    View Trip
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Support & Profile Tab */}
      {subTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#D4AF37]/15 text-[#DFBE58] border border-[#D4AF37]/35 flex items-center justify-center">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#F6F0E4]">
                  {user?.displayName || 'Traveller Account'}
                </h2>
                <p className="text-xs text-[#B8BFA9]">{user?.email || 'Synced account'}</p>
              </div>
            </div>

            <div className="border-t border-[#D4AF37]/15 pt-4 space-y-2 text-sm">
              <p className="text-xs font-semibold text-[#D6CFC0]">TravelHub Customer Support</p>
              <p className="font-mono text-sm font-bold text-[#DFBE58] tabular-nums">
                {config.travelhubSupportNumber}
              </p>
              <p className="text-xs text-[#B8BFA9]">
                Contact TravelHub support for payment disputes, agency complaints, refunds, or emergency coordination.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-[#F6F0E4]">Raise a Customer Support Ticket</h2>
            <form onSubmit={handleSubmitTicket} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sup-cat" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Issue Category
                  </label>
                  <select
                    id="sup-cat"
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as SupportTicket['category'])}
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
                  >
                    <option value="Booking">Booking problem</option>
                    <option value="Payment">Payment issue</option>
                    <option value="Agency Complaint">Agency complaint</option>
                    <option value="Cancellation">Trip cancellation</option>
                    <option value="Refund">Refund problem</option>
                    <option value="Emergency Coordination">Emergency coordination</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="sup-bk" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Related Booking (optional)
                  </label>
                  <select
                    id="sup-bk"
                    value={ticketBookingId}
                    onChange={(e) => setTicketBookingId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
                  >
                    <option value="">None</option>
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bookingCode} — {b.tripTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="sup-subj" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Subject
                </label>
                <input
                  id="sup-subj"
                  type="text"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  required
                  className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="sup-desc" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Details
                </label>
                <textarea
                  id="sup-desc"
                  rows={3}
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Describe your booking, refund, or operator issue..."
                  required
                  className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                />
              </div>

              {ticketStatusMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{ticketStatusMsg}</p>}

              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 cursor-pointer"
              >
                Submit Support Request
              </button>
            </form>

            {supportTickets.length > 0 && (
              <div className="border-t border-[#D4AF37]/15 pt-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#D6CFC0]">Your Support Requests</h3>
                {supportTickets.map((t) => (
                  <div key={t.id} className="p-3.5 bg-[#0D231A] border border-[#D4AF37]/20 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-[#F6F0E4]">
                      <span>{t.ticketCode} · {t.subject}</span>
                      <span className="text-[#DFBE58]">{t.status}</span>
                    </div>
                    <p className="text-[#D6CFC0]">{t.description}</p>
                    {t.resolutionNote && (
                      <p className="text-[#8FE3B6] font-medium">Admin Note: {t.resolutionNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSosContext && (
        <SosEmergencyModal
          booking={activeSosContext.booking}
          trip={activeSosContext.trip}
          agency={activeSosContext.agency}
          config={config}
          onClose={() => setActiveSosContext(null)}
          onRecordSos={onRecordSos}
          onLogContactAction={onLogSosContactAction}
        />
      )}
    </div>
  );
}
