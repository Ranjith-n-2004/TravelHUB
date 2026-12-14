import type {
  AdminActivityLog,
  Agency,
  Booking,
  BookingStatus,
  BusFleetEntry,
  PlatformActivityItem,
  PlatformConfig,
  SosRequest,
  SupportTicket,
  Trip,
  TripFilterCriteria,
  TripOperationalStatus,
  UserProfile,
} from '../types/marketplace';

export interface PriceBreakdown {
  subtotal: number;
  discountAmount: number;
  grossAmount: number;
  platformCommission: number;
  paymentFee: number;
  netAgencyRevenue: number;
  appliedCoupon: string;
  couponMessage: string;
}

export interface ResolvedTripContacts {
  agencyName: string;
  agencyPrimaryPhone: string;
  agencyHelplinePhone: string;
  agencyEmergencyPhone: string;
  agencyWhatsapp: string;
  operatingHours: string;
  helplineFallbackUsed: boolean;
  travelhubSupportNumber: string;
  emergencyServicesNumber: string;
  isDemoAgency: boolean;
  contactVerified: boolean;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function filterAndSortTrips(trips: Trip[], criteria: TripFilterCriteria): Trip[] {
  const q = criteria.query.trim().toLowerCase();
  const depLoc = criteria.departureLocation.trim().toLowerCase();

  const filtered = trips.filter((trip) => {
    if (trip.approvalStatus !== 'Approved') return false;
    if (trip.availableSeats < criteria.minSeats) return false;

    if (criteria.destinationId !== 'all' && trip.destinationId !== criteria.destinationId) {
      return false;
    }
    if (criteria.category !== 'all' && trip.category !== criteria.category) {
      return false;
    }
    if (criteria.durationType !== 'all' && trip.durationType !== criteria.durationType) {
      return false;
    }
    if (criteria.departureDate && trip.departureDate < criteria.departureDate) {
      return false;
    }
    if (depLoc && depLoc !== 'all') {
      const matchesPickup =
        trip.departureLocation.toLowerCase().includes(depLoc) ||
        trip.pickupPoints.some((p) => p.toLowerCase().includes(depLoc));
      if (!matchesPickup) return false;
    }

    if (criteria.budget === 'under-1000' && trip.pricePerPerson >= 1000) return false;
    if (
      criteria.budget === '1000-3000' &&
      (trip.pricePerPerson < 1000 || trip.pricePerPerson > 3000)
    ) {
      return false;
    }
    if (
      criteria.budget === '3000-5000' &&
      (trip.pricePerPerson <= 3000 || trip.pricePerPerson > 5000)
    ) {
      return false;
    }
    if (criteria.budget === 'above-5000' && trip.pricePerPerson <= 5000) return false;

    if (q) {
      const haystack = [
        trip.title,
        trip.destinationName,
        trip.agencyName,
        trip.category,
        trip.departureLocation,
        ...trip.activities,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (criteria.sortBy) {
      case 'price-asc':
        return a.pricePerPerson - b.pricePerPerson;
      case 'price-desc':
        return b.pricePerPerson - a.pricePerPerson;
      case 'rating-desc':
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case 'date-asc':
        return a.departureDate.localeCompare(b.departureDate);
      case 'popular':
      default:
        return b.bookingCount - a.bookingCount || b.rating - a.rating;
    }
  });
}

export function calculateBookingPricing(
  pricePerPerson: number,
  seatCount: number,
  couponCode: string,
  commissionPercent: number,
  paymentFeePercent: number,
): PriceBreakdown {
  const safeSeats = Math.max(1, Math.min(20, Math.floor(seatCount)));
  const subtotal = Math.round(pricePerPerson * safeSeats);
  const normalizedCode = couponCode.trim().toUpperCase();

  let discountAmount = 0;
  let appliedCoupon = '';
  let couponMessage = '';

  if (normalizedCode === 'WELCOME10') {
    discountAmount = Math.min(Math.round(subtotal * 0.1), 800);
    appliedCoupon = 'WELCOME10';
    couponMessage = '10% off (up to ₹800) applied';
  } else if (normalizedCode === 'BLRWEEKEND') {
    if (subtotal >= 2500) {
      discountAmount = 350;
      appliedCoupon = 'BLRWEEKEND';
      couponMessage = 'Flat ₹350 weekend savings applied';
    } else {
      couponMessage = 'BLRWEEKEND requires minimum subtotal of ₹2,500';
    }
  } else if (normalizedCode === 'GROUP500') {
    if (safeSeats >= 3) {
      discountAmount = 500;
      appliedCoupon = 'GROUP500';
      couponMessage = 'Flat ₹500 group discount applied';
    } else {
      couponMessage = 'GROUP500 requires 3 or more travellers';
    }
  } else if (normalizedCode.length > 0) {
    couponMessage = 'Invalid coupon code. Try WELCOME10, BLRWEEKEND, or GROUP500';
  }

  const grossAmount = Math.max(0, subtotal - discountAmount);
  const platformCommission = Math.round((grossAmount * commissionPercent) / 100);
  const paymentFee = Math.round((grossAmount * paymentFeePercent) / 100);
  const netAgencyRevenue = Math.max(0, grossAmount - platformCommission - paymentFee);

  return {
    subtotal,
    discountAmount,
    grossAmount,
    platformCommission,
    paymentFee,
    netAgencyRevenue,
    appliedCoupon,
    couponMessage,
  };
}

/**
 * Authoritative SOS visibility & activation gate.
 * SOS is strictly permitted ONLY when the trip is officially Started
 * AND the traveller's booking is Confirmed.
 */
export function canActivateSos(
  tripStatus: TripOperationalStatus | undefined,
  bookingStatus: BookingStatus | undefined,
): boolean {
  return tripStatus === 'Started' && bookingStatus === 'Confirmed';
}

export function resolveActiveTripContacts(
  agency: Agency | undefined,
  config: PlatformConfig,
): ResolvedTripContacts {
  const official = agency?.officialPhone?.trim() || 'Not configured';
  const helpline = agency?.helplineNumber?.trim();
  const emergency = agency?.emergencyPhone?.trim();

  const helplineFallbackUsed = !helpline;
  const resolvedHelpline = helpline || official;
  const resolvedEmergency = emergency || resolvedHelpline;

  return {
    agencyName: agency?.businessName || 'Trip Operator',
    agencyPrimaryPhone: official,
    agencyHelplinePhone: resolvedHelpline,
    agencyEmergencyPhone: resolvedEmergency,
    agencyWhatsapp: agency?.whatsappNumber?.trim() || official,
    operatingHours: agency?.operatingHours || '08:00 AM – 09:00 PM IST',
    helplineFallbackUsed,
    travelhubSupportNumber: config.travelhubSupportNumber,
    emergencyServicesNumber: config.emergencyServicesNumber,
    isDemoAgency: agency?.isDemoData ?? true,
    contactVerified: agency?.contactVerified ?? false,
  };
}

export function computeAgencyRevenueSummary(bookings: Booking[], agencyId?: string) {
  const scoped = agencyId ? bookings.filter((b) => b.agencyId === agencyId) : bookings;
  const active = scoped.filter((b) => b.bookingStatus !== 'Refunded' && b.bookingStatus !== 'Cancelled');
  const refunded = scoped.filter((b) => b.bookingStatus === 'Refunded' || b.refundStatus === 'Processed');

  return {
    totalBookings: scoped.length,
    confirmedBookings: active.length,
    grossBookingValue: active.reduce((sum, b) => sum + b.grossAmount, 0),
    platformCommission: active.reduce((sum, b) => sum + b.platformCommission, 0),
    paymentFees: active.reduce((sum, b) => sum + b.paymentFee, 0),
    netAgencyRevenue: active.reduce((sum, b) => sum + b.netAgencyRevenue, 0),
    refundedAmount: refunded.reduce((sum, b) => sum + b.grossAmount, 0),
  };
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function generateReadableCode(prefix: string): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}

export function isManagementPortalPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/management-portal';
}

export function computeAdminOverviewMetrics(params: {
  users: UserProfile[];
  agencies: Agency[];
  trips: Trip[];
  bookings: Booking[];
  supportTickets: SupportTicket[];
  sosRequests: SosRequest[];
}) {
  const { users, agencies, trips, bookings, supportTickets, sosRequests } = params;
  const travellers = users.filter((u) => u.role === 'traveller');
  const busFleet = deriveBusFleet(trips);
  const ongoingTrips = trips.filter((t) => t.tripStatus === 'Started').length;
  const upcomingApprovedTrips = trips.filter(
    (t) => t.tripStatus === 'Upcoming' && t.approvalStatus === 'Approved',
  ).length;
  const completedTrips = trips.filter((t) => t.tripStatus === 'Completed').length;
  const cancelledBookings = bookings.filter(
    (b) =>
      b.bookingStatus === 'Cancelled' ||
      b.bookingStatus === 'RefundRequested' ||
      b.bookingStatus === 'Refunded',
  ).length;
  const rev = computeAgencyRevenueSummary(bookings);

  return {
    totalTravellers: travellers.length,
    totalOperators: agencies.length,
    totalRegisteredBuses: busFleet.length,
    totalBookings: bookings.length,
    activeTrips: ongoingTrips + upcomingApprovedTrips,
    ongoingTrips,
    completedTrips,
    cancelledBookings,
    grossRevenue: rev.grossBookingValue,
    platformCommission: rev.platformCommission,
    netAgencyPayouts: rev.netAgencyRevenue,
    refundedAmount: rev.refundedAmount,
    openComplaints: supportTickets.filter((t) => t.status !== 'Resolved').length,
    activeSos: sosRequests.filter((s) => s.status !== 'Resolved').length,
  };
}

export function deriveBusFleet(trips: Trip[]): BusFleetEntry[] {
  return trips.map((t) => ({
    key: `${t.agencyId}_${t.id}`,
    busInfo: t.busInfo || t.transportDetails || 'Coach Pending Assignment',
    agencyId: t.agencyId,
    agencyName: t.agencyName,
    tripId: t.id,
    tripTitle: t.title,
    route: `${t.departureCity || 'Bengaluru'} → ${t.destinationName}`,
    departureDate: t.departureDate,
    departureTime: t.departureTime,
    returnTime: t.returnTime,
    totalSeats: t.totalSeats,
    availableSeats: t.availableSeats,
    tripStatus: t.tripStatus,
  }));
}

export function buildPlatformActivityFeed(params: {
  users: UserProfile[];
  agencies: Agency[];
  trips: Trip[];
  bookings: Booking[];
  sosRequests: SosRequest[];
  adminLogs: AdminActivityLog[];
}): PlatformActivityItem[] {
  const items: PlatformActivityItem[] = [];

  for (const u of params.users) {
    if (u.createdAt && u.role !== 'admin') {
      items.push({
        id: `act_usr_${u.uid}`,
        kind: u.role === 'operator' ? 'operator_signup' : 'traveller_signup',
        title:
          u.role === 'operator'
            ? `Operator registered: ${u.displayName}`
            : `Traveller registered: ${u.displayName}`,
        subtitle: `${u.email} · Status: ${u.accountStatus || 'Active'}`,
        actor: u.email,
        timestamp: u.createdAt,
      });
    }
  }

  for (const ag of params.agencies) {
    if (ag.createdAt) {
      items.push({
        id: `act_ag_${ag.id}`,
        kind: 'operator_signup',
        title: `Agency listing: ${ag.businessName}`,
        subtitle: `${ag.city} · Verification: ${ag.verificationStatus}`,
        actor: ag.ownerName,
        timestamp: ag.createdAt,
      });
    }
  }

  for (const t of params.trips) {
    const tripCreated = (t as Trip & { createdAt?: string }).createdAt;
    if (tripCreated) {
      items.push({
        id: `act_tr_${t.id}`,
        kind: 'trip_listing',
        title: `Trip listed: ${t.title}`,
        subtitle: `${t.agencyName} · ${t.destinationName} · ${t.approvalStatus}`,
        actor: t.agencyName,
        timestamp: tripCreated,
      });
    }
  }

  for (const b of params.bookings) {
    const isCancel =
      b.bookingStatus === 'Cancelled' ||
      b.bookingStatus === 'RefundRequested' ||
      b.bookingStatus === 'Refunded';
    items.push({
      id: `act_bk_${b.id}`,
      kind: isCancel ? 'cancellation' : 'booking',
      title: isCancel
        ? `Cancellation/Refund (${b.bookingCode})`
        : `Booking confirmed (${b.bookingCode})`,
      subtitle: `${b.tripTitle} · ${b.seatCount} seat(s) · ${formatInr(b.grossAmount)}`,
      actor: b.travellerEmail || b.travellerName,
      timestamp: isCancel ? b.updatedAt : b.createdAt,
    });
  }

  for (const s of params.sosRequests) {
    items.push({
      id: `act_sos_${s.id}`,
      kind: 'sos',
      title: `SOS Alert ${s.sosCode} (${s.status})`,
      subtitle: `${s.tripTitle} · GPS: ${s.gpsStatus}`,
      actor: s.travellerName,
      timestamp: s.createdAt,
    });
  }

  for (const log of params.adminLogs) {
    items.push({
      id: `act_adm_${log.id}`,
      kind: 'admin_action',
      title: `Admin: ${log.action}`,
      subtitle: log.details,
      actor: log.adminEmail,
      timestamp: log.createdAt,
    });
  }

  return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

const KARNATAKA_CORRIDOR_HUBS: { name: string; lat: number; lng: number }[] = [
  { name: 'Bengaluru, Karnataka', lat: 12.9716, lng: 77.5946 },
  { name: 'Nandi Hills, Karnataka', lat: 13.3702, lng: 77.6835 },
  { name: 'Ramanagara, Karnataka', lat: 12.7209, lng: 77.2816 },
  { name: 'Mandya, Karnataka', lat: 12.5218, lng: 76.8951 },
  { name: 'Mysore, Karnataka', lat: 12.2958, lng: 76.6394 },
  { name: 'Hassan, Karnataka', lat: 13.0033, lng: 76.1004 },
  { name: 'Sakleshpur, Karnataka', lat: 12.9442, lng: 75.7866 },
  { name: 'Coorg (Madikeri), Karnataka', lat: 12.4244, lng: 75.7382 },
  { name: 'Chikmagalur, Karnataka', lat: 13.3161, lng: 75.7720 },
  { name: 'Kudremukh, Karnataka', lat: 13.1280, lng: 75.2528 },
  { name: 'Wayanad, Kerala', lat: 11.6854, lng: 76.1320 },
  { name: 'Ooty, Tamil Nadu', lat: 11.4102, lng: 76.6950 },
  { name: 'Hampi, Karnataka', lat: 15.3350, lng: 76.4600 },
  { name: 'Dandeli, Karnataka', lat: 15.2361, lng: 74.6173 },
  { name: 'Gokarna, Karnataka', lat: 14.5479, lng: 74.3188 },
];

export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function resolveNearestHubName(lat: number, lng: number): string {
  let closestName = 'Active Travel Route';
  let closestDist = Infinity;
  for (const hub of KARNATAKA_CORRIDOR_HUBS) {
    const dist = calculateDistanceMeters(lat, lng, hub.lat, hub.lng);
    if (dist < closestDist) {
      closestDist = dist;
      closestName = hub.name;
    }
  }
  if (closestDist <= 25000) return closestName;
  if (closestDist <= 120000) return `Near ${closestName}`;
  return `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
}

export function formatReverseGeocodedName(
  address:
    | {
        suburb?: string;
        neighbourhood?: string;
        village?: string;
        town?: string;
        city?: string;
        county?: string;
        state_district?: string;
        state?: string;
      }
    | undefined,
  lat: number,
  lng: number,
): string {
  if (!address) return resolveNearestHubName(lat, lng);
  const locality =
    address.neighbourhood ||
    address.suburb ||
    address.village ||
    address.town ||
    address.city ||
    address.county;
  const region = address.city && locality !== address.city
    ? address.city
    : address.state_district || address.state;
  const parts = [locality, region].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return resolveNearestHubName(lat, lng);
}

