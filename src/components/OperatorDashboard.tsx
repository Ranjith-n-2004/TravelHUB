import { useEffect, useState } from 'react';
import type {
  Agency,
  AgencyPrivateCompliance,
  Booking,
  Destination,
  DurationType,
  SupportTicket,
  Trip,
  TripCategory,
  TripOperationalStatus,
  UserProfile,
} from '../types/marketplace';
import {
  computeAgencyRevenueSummary,
  formatInr,
  generateReadableCode,
  generateSafeId,
} from '../utils/marketplaceLogic';

interface OperatorDashboardProps {
  user: UserProfile | null;
  agencies: Agency[];
  trips: Trip[];
  bookings: Booking[];
  destinations: Destination[];
  supportTickets?: SupportTicket[];
  onSaveAgency: (agency: Agency, compliance: AgencyPrivateCompliance, isNew: boolean) => Promise<void>;
  onCreateTrip: (trip: Trip) => Promise<void>;
  onUpdateTripStatus: (tripId: string, status: TripOperationalStatus) => Promise<void>;
  onUpdateTripPricingSeats: (tripId: string, price: number, availableSeats: number) => Promise<void>;
  onCreateSupportTicket?: (ticket: SupportTicket) => Promise<void>;
}

export function OperatorDashboard({
  user,
  agencies,
  trips,
  bookings,
  destinations,
  supportTickets = [],
  onSaveAgency,
  onCreateTrip,
  onUpdateTripStatus,
  onUpdateTripPricingSeats,
  onCreateSupportTicket,
}: OperatorDashboardProps) {
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>(agencies[0]?.id || '');
  const activeAgency = agencies.find((a) => a.id === selectedAgencyId) || agencies[0];
  const [opTab, setOpTab] = useState<'trips' | 'create' | 'bookings' | 'contacts' | 'support' | 'register'>('trips');
  const [ticketCategory, setTicketCategory] = useState<SupportTicket['category']>('Payment');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  // Contact settings state
  const [officialPhone, setOfficialPhone] = useState(activeAgency?.officialPhone || '');
  const [whatsappNumber, setWhatsappNumber] = useState(activeAgency?.whatsappNumber || '');
  const [helplineNumber, setHelplineNumber] = useState(activeAgency?.helplineNumber || '');
  const [emergencyPhone, setEmergencyPhone] = useState(activeAgency?.emergencyPhone || '');
  const [operatingHours, setOperatingHours] = useState(activeAgency?.operatingHours || '');
  const [contactSavedMsg, setContactSavedMsg] = useState('');

  useEffect(() => {
    if (activeAgency) {
      setOfficialPhone(activeAgency.officialPhone);
      setWhatsappNumber(activeAgency.whatsappNumber);
      setHelplineNumber(activeAgency.helplineNumber);
      setEmergencyPhone(activeAgency.emergencyPhone);
      setOperatingHours(activeAgency.operatingHours);
    }
  }, [activeAgency?.id]);

  // New Agency registration state
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regOwnerName, setRegOwnerName] = useState(user?.displayName || '');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState(user?.email || '');
  const [regAddress, setRegAddress] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [regDocSummary, setRegDocSummary] = useState('');
  const [regMsg, setRegMsg] = useState('');

  // Create Trip form state
  const [tripTitle, setTripTitle] = useState('');
  const [tripDestId, setTripDestId] = useState(destinations[0]?.id || 'coorg');
  const [tripCategory, setTripCategory] = useState<TripCategory>('Weekend Trips');
  const [tripDuration, setTripDuration] = useState<DurationType>('Weekend');
  const [tripPrice, setTripPrice] = useState(2999);
  const [tripDate, setTripDate] = useState('2026-12-26');
  const [tripReturnDate, setTripReturnDate] = useState('2026-12-27');
  const [tripSeats, setTripSeats] = useState(20);
  const [tripPickup, setTripPickup] = useState('Indiranagar & Majestic');
  const [tripBus, setTripBus] = useState('20-Seater AC Force Traveller');
  const [tripStay, setTripStay] = useState('Twin/Triple shared estate cottages');
  const [tripFood, setTripFood] = useState('2 Breakfasts, 1 Dinner included');
  const [tripCancel, setTripCancel] = useState('Full refund up to 48 hours before departure.');
  const [tripCreateMsg, setTripCreateMsg] = useState('');

  const agencyTrips = activeAgency ? trips.filter((t) => t.agencyId === activeAgency.id) : [];
  const agencyBookings = activeAgency ? bookings.filter((b) => b.agencyId === activeAgency.id) : [];
  const operatorTickets = supportTickets.filter(
    (t) => t.reporterRole === 'operator' || (user?.uid && t.travellerUid === user.uid),
  );
  const isAgencySuspended =
    activeAgency?.verificationStatus === 'Suspended' || user?.accountStatus === 'Suspended';
  const revenue = computeAgencyRevenueSummary(bookings, activeAgency?.id);

  const handleOperatorTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateSupportTicket || ticketSubject.trim().length < 3 || ticketDesc.trim().length < 5) {
      setTicketMsg('Please provide a clear subject and issue description.');
      return;
    }
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: generateSafeId('tkt'),
      ticketCode: generateReadableCode('OPS'),
      travellerUid: user?.uid || 'operator',
      travellerEmail: user?.email || '',
      reporterRole: 'operator',
      agencyName: activeAgency?.businessName || 'Operator Agency',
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
    setTicketMsg(`Complaint ${ticket.ticketCode} submitted to Platform Support.`);
  };

  const handleSelectAgency = (id: string) => {
    setSelectedAgencyId(id);
    const ag = agencies.find((a) => a.id === id);
    if (ag) {
      setOfficialPhone(ag.officialPhone);
      setWhatsappNumber(ag.whatsappNumber);
      setHelplineNumber(ag.helplineNumber);
      setEmergencyPhone(ag.emergencyPhone);
      setOperatingHours(ag.operatingHours);
      setContactSavedMsg('');
    }
  };

  const handleSaveContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgency) return;
    const updated: Agency = {
      ...activeAgency,
      officialPhone: officialPhone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      helplineNumber: helplineNumber.trim(),
      emergencyPhone: emergencyPhone.trim(),
      operatingHours: operatingHours.trim(),
    };
    await onSaveAgency(
      updated,
      {
        agencyId: updated.id,
        ownerUid: updated.ownerUid,
        businessEmail: user?.email || '',
        businessAddress: 'Bengaluru, Karnataka',
        registrationNumber: 'REG-VERIFIED',
        documentSummary: 'Contact update pending verification',
      },
      false,
    );
    setContactSavedMsg('Contact & helpline numbers saved.');
  };

  const handleRegisterAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regBusinessName.trim().length < 2 || regPhone.trim().length < 6) {
      setRegMsg('Please fill business name, phone, and address.');
      return;
    }
    const newId = generateSafeId('ag');
    const ownerUid = user?.uid || 'operator';
    const newAgency: Agency = {
      id: newId,
      ownerUid,
      businessName: regBusinessName.trim(),
      ownerName: regOwnerName.trim() || 'Agency Representative',
      officialPhone: regPhone.trim(),
      whatsappNumber: regPhone.trim(),
      helplineNumber: regPhone.trim(),
      emergencyPhone: regPhone.trim(),
      operatingHours: '08:00 AM – 09:00 PM IST',
      contactAvailability: 'Daily',
      city: 'Bengaluru',
      verificationStatus: 'Pending',
      contactVerified: false,
      isDemoData: false,
      subscriptionTier: 'Standard',
      rating: 5,
      reviewCount: 0,
    };
    const compliance: AgencyPrivateCompliance = {
      agencyId: newId,
      ownerUid,
      businessEmail: regEmail.trim() || 'ops@agency.example.com',
      businessAddress: regAddress.trim() || 'Bengaluru',
      registrationNumber: regNumber.trim() || 'Pending',
      documentSummary: regDocSummary.trim() || 'GST / Shop & Establishment certificate submitted',
    };
    await onSaveAgency(newAgency, compliance, true);
    setSelectedAgencyId(newId);
    setRegMsg(`Agency "${newAgency.businessName}" submitted for Admin verification.`);
    setRegBusinessName('');
  };

  const handleCreateTripSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgency) return;
    if (tripTitle.trim().length < 3) {
      setTripCreateMsg('Please enter a descriptive trip title.');
      return;
    }
    const dest = destinations.find((d) => d.id === tripDestId) || destinations[0];
    const newTrip: Trip = {
      id: generateSafeId('trip'),
      agencyId: activeAgency.id,
      ownerUid: user?.uid || activeAgency.ownerUid,
      agencyName: activeAgency.businessName,
      title: tripTitle.trim(),
      destinationId: dest.id,
      destinationName: dest.name,
      category: tripCategory,
      durationType: tripDuration,
      durationLabel: tripDuration === 'One-day' ? '1 Day' : tripDuration === 'Weekend' ? '2D / 1N' : '3D / 2N',
      pricePerPerson: Number(tripPrice),
      departureCity: 'Bengaluru',
      departureLocation: tripPickup.trim(),
      departureDate: tripDate,
      returnDate: tripReturnDate,
      departureTime: '22:00 IST',
      returnTime: '21:30 IST',
      totalSeats: Number(tripSeats),
      availableSeats: Number(tripSeats),
      transportDetails: tripBus.trim(),
      busInfo: tripBus.trim(),
      accommodationDetails: tripStay.trim(),
      foodInfo: tripFood.trim(),
      cancellationPolicy: tripCancel.trim(),
      imageUrl: dest.imageUrl,
      pickupPoints: tripPickup.split('&').map((p) => p.trim()).filter(Boolean),
      itinerary: [
        `Day 1: Overnight departure from ${tripPickup.trim()} and arrival in ${dest.name}`,
        `Day 2: Guided ${tripCategory.toLowerCase()} activities and return to Bengaluru`,
      ],
      activities: [tripCategory, 'Guided Group Experience'],
      inclusions: ['Round-trip AC transport', 'Accommodation', 'Meals as listed'],
      exclusions: ['Personal expenses'],
      isFeatured: false,
      isDemoData: false,
      approvalStatus: activeAgency.verificationStatus === 'Approved' ? 'Approved' : 'Pending',
      tripStatus: 'Upcoming',
      rating: 5,
      reviewCount: 0,
      bookingCount: 0,
    };
    await onCreateTrip(newTrip);
    setTripTitle('');
    setTripCreateMsg(`Trip "${newTrip.title}" created (${newTrip.approvalStatus}).`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Operator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#DFBE58]">Operator Workspace</p>
          <h1 className="font-display text-2xl font-bold text-[#F6F0E4]">Operator Dashboard</h1>
          <p className="text-sm text-[#B8BFA9]">
            Manage agency verification, trips, live departure status, seats, helplines, and payouts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="op-agency-select" className="text-xs font-semibold text-[#D6CFC0]">
            Active Agency
          </label>
          <select
            id="op-agency-select"
            value={activeAgency?.id || ''}
            onChange={(e) => handleSelectAgency(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#10291F] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-xl"
          >
            {agencies.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.businessName} ({ag.verificationStatus})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isAgencySuspended && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            <strong>Agency Account Suspended:</strong> New trip listings are paused while under compliance review. Please raise an appeal under Complaints &amp; Support.
          </span>
        </div>
      )}

      {/* Revenue KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1">
          <p className="text-xs text-[#B8BFA9]">Total Bookings</p>
          <p className="font-display text-2xl font-bold text-[#F6F0E4] tabular-nums">{revenue.totalBookings}</p>
        </div>
        <div className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1">
          <p className="text-xs text-[#B8BFA9]">Gross Booking Value</p>
          <p className="font-display text-2xl font-bold text-[#DFBE58] tabular-nums">
            {formatInr(revenue.grossBookingValue)}
          </p>
        </div>
        <div className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1">
          <p className="text-xs text-[#B8BFA9]">Platform Commission &amp; Fees</p>
          <p className="font-display text-2xl font-bold text-[#DFBE58] tabular-nums">
            {formatInr(revenue.platformCommission + revenue.paymentFees)}
          </p>
        </div>
        <div className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1">
          <p className="text-xs text-[#B8BFA9]">Net Agency Revenue</p>
          <p className="font-display text-2xl font-bold text-[#8FE3B6] tabular-nums">
            {formatInr(revenue.netAgencyRevenue)}
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 bg-[#10291F] border border-[#D4AF37]/25 p-1 rounded-xl w-fit" role="tablist">
        {(
          [
            { id: 'trips', label: `Trip Operations (${agencyTrips.length})` },
            { id: 'create', label: 'Create Trip' },
            { id: 'bookings', label: `Bookings (${agencyBookings.length})` },
            { id: 'contacts', label: 'Contact & Helpline' },
            { id: 'support', label: `Complaints & Support (${operatorTickets.length})` },
            { id: 'register', label: 'Register New Agency' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={opTab === tab.id}
            onClick={() => setOpTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
              opTab === tab.id
                ? 'bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] font-bold'
                : 'text-[#D6CFC0] hover:text-[#F6F0E4]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Trip Operations & Status Control */}
      {opTab === 'trips' && (
        <div className="space-y-4">
          <p className="text-xs text-[#B8BFA9]">
            Authoritative Trip Status controls when Emergency SOS is unlocked for booked travellers (strictly only when status is <strong className="text-[#F6F0E4]">Started</strong>).
          </p>
          <div className="space-y-3">
            {agencyTrips.map((trip) => (
              <div
                key={trip.id}
                className="p-5 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[#DFBE58] font-mono tabular-nums">
                    {trip.destinationName} · {trip.departureDate} · Approval: {trip.approvalStatus} · Operational Status:{' '}
                    <strong className="text-[#8FE3B6]">{trip.tripStatus}</strong>
                  </p>
                  <h2 className="font-display text-base font-bold text-[#F6F0E4]">{trip.title}</h2>
                  <p className="text-xs text-[#B8BFA9] tabular-nums">
                    Fare: {formatInr(trip.pricePerPerson)} · Available Seats: {trip.availableSeats} / {trip.totalSeats}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateTripPricingSeats(
                        trip.id,
                        trip.pricePerPerson,
                        Math.min(trip.totalSeats, trip.availableSeats + 1),
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold bg-[#081711] border border-[#D4AF37]/25 text-[#F6F0E4] rounded-lg hover:bg-[#153528] cursor-pointer"
                  >
                    +1 Seat
                  </button>
                  <button
                    type="button"
                    disabled={trip.tripStatus === 'Started'}
                    onClick={() => void onUpdateTripStatus(trip.id, 'Started')}
                    className="px-3 py-1.5 text-xs font-bold bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] rounded-lg hover:brightness-105 disabled:opacity-35 cursor-pointer"
                  >
                    Mark Trip Started
                  </button>
                  <button
                    type="button"
                    disabled={trip.tripStatus === 'Completed'}
                    onClick={() => void onUpdateTripStatus(trip.id, 'Completed')}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg hover:bg-[#153528] disabled:opacity-35 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    disabled={trip.tripStatus === 'Cancelled'}
                    onClick={() => void onUpdateTripStatus(trip.id, 'Cancelled')}
                    className="px-3 py-1.5 text-xs font-semibold border border-rose-500/40 text-rose-300 rounded-lg hover:bg-rose-950/50 disabled:opacity-35 cursor-pointer"
                  >
                    Cancel Trip
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create New Trip */}
      {opTab === 'create' && (
        <form onSubmit={handleCreateTripSubmit} className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-bold text-[#F6F0E4]">Publish a New Trip</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="op-trip-title" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Trip Title
              </label>
              <input
                id="op-trip-title"
                type="text"
                value={tripTitle}
                onChange={(e) => setTripTitle(e.target.value)}
                placeholder="e.g., Kudremukh Misty Forest Weekend Trek"
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="op-trip-dest" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Destination
              </label>
              <select
                id="op-trip-dest"
                value={tripDestId}
                onChange={(e) => setTripDestId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="op-trip-cat" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Category
              </label>
              <select
                id="op-trip-cat"
                value={tripCategory}
                onChange={(e) => setTripCategory(e.target.value as TripCategory)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="Weekend Trips">Weekend Trips</option>
                <option value="Trekking">Trekking</option>
                <option value="Camping">Camping</option>
                <option value="Adventure">Adventure</option>
                <option value="Sightseeing">Sightseeing</option>
                <option value="Group Tours">Group Tours</option>
              </select>
            </div>

            <div>
              <label htmlFor="op-trip-dur" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Duration
              </label>
              <select
                id="op-trip-dur"
                value={tripDuration}
                onChange={(e) => setTripDuration(e.target.value as DurationType)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="One-day">One-day</option>
                <option value="Weekend">Weekend</option>
                <option value="Multi-day">Multi-day</option>
              </select>
            </div>

            <div>
              <label htmlFor="op-trip-price" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Price per Person (INR)
              </label>
              <input
                id="op-trip-price"
                type="number"
                min={300}
                value={tripPrice}
                onChange={(e) => setTripPrice(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="op-trip-date" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Departure Date
              </label>
              <input
                id="op-trip-date"
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="op-trip-ret" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Return Date
              </label>
              <input
                id="op-trip-ret"
                type="date"
                value={tripReturnDate}
                onChange={(e) => setTripReturnDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="op-trip-seats" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Total Seats
              </label>
              <input
                id="op-trip-seats"
                type="number"
                min={1}
                max={100}
                value={tripSeats}
                onChange={(e) => setTripSeats(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="op-trip-pickup" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Bengaluru Pickups
              </label>
              <input
                id="op-trip-pickup"
                type="text"
                value={tripPickup}
                onChange={(e) => setTripPickup(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="op-trip-bus" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Bus &amp; Transportation Details
              </label>
              <input
                id="op-trip-bus"
                type="text"
                value={tripBus}
                onChange={(e) => setTripBus(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="op-trip-stay" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Accommodation
              </label>
              <input
                id="op-trip-stay"
                type="text"
                value={tripStay}
                onChange={(e) => setTripStay(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="op-trip-food" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Food Info
              </label>
              <input
                id="op-trip-food"
                type="text"
                value={tripFood}
                onChange={(e) => setTripFood(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="op-trip-cancel" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Cancellation Policy
              </label>
              <input
                id="op-trip-cancel"
                type="text"
                value={tripCancel}
                onChange={(e) => setTripCancel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
          </div>

          {tripCreateMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{tripCreateMsg}</p>}

          <button
            type="submit"
            disabled={isAgencySuspended}
            className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 disabled:opacity-40 cursor-pointer"
          >
            Publish Trip Package
          </button>
        </form>
      )}

      {/* Bookings Table */}
      {opTab === 'bookings' && (
        <div className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#D4AF37]/20 text-xs font-semibold text-[#B8BFA9]">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Trip</th>
                <th className="py-3 px-4">Traveller</th>
                <th className="py-3 px-4 text-right">Seats</th>
                <th className="py-3 px-4 text-right">Gross</th>
                <th className="py-3 px-4 text-right">Net Payout</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/15 text-sm">
              {agencyBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#B8BFA9] text-sm">
                    No bookings recorded yet for {activeAgency?.businessName}.
                  </td>
                </tr>
              ) : (
                agencyBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#153528]/60">
                    <td className="py-3 px-4 font-mono text-xs text-[#DFBE58]">{b.bookingCode}</td>
                    <td className="py-3 px-4 text-[#F6F0E4]">{b.tripTitle}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#F6F0E4]">{b.travellerName}</div>
                      <div className="text-xs text-[#B8BFA9]">{b.pickupPoint}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#D6CFC0]">{b.seatCount}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#D6CFC0]">{formatInr(b.grossAmount)}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#8FE3B6]">
                      {formatInr(b.netAgencyRevenue)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#DFBE58]">{b.bookingStatus}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Contact & Helpline Settings */}
      {opTab === 'contacts' && activeAgency && (
        <form onSubmit={handleSaveContacts} className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-4 max-w-2xl">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
              Agency Contact &amp; Trip Helpline Settings
            </h2>
            <p className="text-xs text-[#B8BFA9]">
              If no separate Trip Help Line is configured, active trips fall back to the Official Agency Phone.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cnt-off" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Official Agency Phone
              </label>
              <input
                id="cnt-off"
                type="text"
                value={officialPhone}
                onChange={(e) => setOfficialPhone(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg font-mono"
              />
            </div>
            <div>
              <label htmlFor="cnt-wa" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                WhatsApp Number
              </label>
              <input
                id="cnt-wa"
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg font-mono"
              />
            </div>
            <div>
              <label htmlFor="cnt-help" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Dedicated Trip Help Line
              </label>
              <input
                id="cnt-help"
                type="text"
                value={helplineNumber}
                onChange={(e) => setHelplineNumber(e.target.value)}
                placeholder="Optional separate helpline"
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg font-mono"
              />
            </div>
            <div>
              <label htmlFor="cnt-emg" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Trip Emergency Contact
              </label>
              <input
                id="cnt-emg"
                type="text"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="24x7 escalation phone"
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cnt-hrs" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Operating Hours
              </label>
              <input
                id="cnt-hrs"
                type="text"
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
          </div>

          {contactSavedMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{contactSavedMsg}</p>}

          <button
            type="submit"
            className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 cursor-pointer"
          >
            Save Contact Configuration
          </button>
        </form>
      )}

      {/* Operator Complaints & Support */}
      {opTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleOperatorTicketSubmit}
            className="lg:col-span-6 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
                Operator Complaints &amp; Payout Support
              </h2>
              <p className="text-xs text-[#B8BFA9]">
                Report settlement discrepancies, verification queries, or traveller incidents directly to platform administration.
              </p>
            </div>
            <div>
              <label htmlFor="op-tkt-cat" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Issue Category
              </label>
              <select
                id="op-tkt-cat"
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value as SupportTicket['category'])}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="Payment">Payment / Settlement</option>
                <option value="Booking">Booking Dispute</option>
                <option value="Cancellation">Cancellation Policy</option>
                <option value="Refund">Refund Coordination</option>
                <option value="Emergency Coordination">Emergency Coordination</option>
              </select>
            </div>
            <div>
              <label htmlFor="op-tkt-sub" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Subject
              </label>
              <input
                id="op-tkt-sub"
                type="text"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="op-tkt-desc" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Detailed Description
              </label>
              <textarea
                id="op-tkt-desc"
                rows={4}
                value={ticketDesc}
                onChange={(e) => setTicketDesc(e.target.value)}
                placeholder="Include booking ID or trip reference..."
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            {ticketMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{ticketMsg}</p>}
            <button
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 cursor-pointer"
            >
              Submit Operator Complaint
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-base font-bold text-[#F6F0E4]">
              Submitted Operator Tickets ({operatorTickets.length})
            </h3>
            {operatorTickets.length === 0 ? (
              <div className="p-6 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl text-sm text-[#B8BFA9]">
                No operator tickets submitted yet.
              </div>
            ) : (
              operatorTickets.map((t) => (
                <div key={t.id} className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1.5">
                  <p className="text-xs font-mono text-[#DFBE58]">
                    {t.ticketCode} · {t.category} · Status: {t.status}
                  </p>
                  <p className="font-display text-sm font-bold text-[#F6F0E4]">{t.subject}</p>
                  <p className="text-xs text-[#D6CFC0]">{t.description}</p>
                  {t.resolutionNote && (
                    <p className="text-xs text-[#8FE3B6] pt-1">
                      Admin Resolution: {t.resolutionNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Register New Agency */}
      {opTab === 'register' && (
        <form onSubmit={handleRegisterAgency} className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-4 max-w-2xl">
          <h2 className="font-display text-lg font-bold text-[#F6F0E4]">Register a Travel Agency</h2>
          <p className="text-xs text-[#B8BFA9]">
            New agencies enter Pending status until verified by a TravelHub administrator.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-biz" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Business Name
              </label>
              <input
                id="reg-biz"
                type="text"
                value={regBusinessName}
                onChange={(e) => setRegBusinessName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-own" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Authorised Representative
              </label>
              <input
                id="reg-own"
                type="text"
                value={regOwnerName}
                onChange={(e) => setRegOwnerName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-ph" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Official Phone Number
              </label>
              <input
                id="reg-ph"
                type="tel"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-em" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Business Email
              </label>
              <input
                id="reg-em"
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="reg-addr" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Registered Bengaluru Office Address
              </label>
              <input
                id="reg-addr"
                type="text"
                value={regAddress}
                onChange={(e) => setRegAddress(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-gst" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                GST / Business Reg. Number
              </label>
              <input
                id="reg-gst"
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-docs" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                Verification Document Reference
              </label>
              <input
                id="reg-docs"
                type="text"
                value={regDocSummary}
                onChange={(e) => setRegDocSummary(e.target.value)}
                placeholder="Trade license / KSTDC ID / PAN"
                className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              />
            </div>
          </div>

          {regMsg && <p className="text-xs font-semibold text-[#8FE3B6]">{regMsg}</p>}

          <button
            type="submit"
            className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 cursor-pointer"
          >
            Submit Agency Verification
          </button>
        </form>
      )}
    </div>
  );
}
