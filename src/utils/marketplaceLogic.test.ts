import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlatformActivityFeed,
  calculateBookingPricing,
  calculateDistanceMeters,
  canActivateSos,
  computeAdminOverviewMetrics,
  computeAgencyRevenueSummary,
  deriveBusFleet,
  filterAndSortTrips,
  formatReverseGeocodedName,
  isManagementPortalPath,
  resolveActiveTripContacts,
  resolveNearestHubName,
} from './marketplaceLogic';
import type {
  AdminActivityLog,
  Agency,
  Booking,
  PlatformConfig,
  SupportTicket,
  Trip,
  UserProfile,
} from '../types/marketplace';

const sampleTrip: Trip = {
  id: 'trip_1',
  agencyId: 'ag_1',
  ownerUid: 'op_1',
  agencyName: 'Sahyadri Trails (Demo)',
  title: 'Coorg Misty Estates Weekend Trek',
  destinationId: 'coorg',
  destinationName: 'Coorg',
  category: 'Trekking',
  durationType: 'Weekend',
  durationLabel: '2D / 1N',
  pricePerPerson: 2899,
  departureCity: 'Bengaluru',
  departureLocation: 'Majestic & Indiranagar',
  departureDate: '2026-12-19',
  returnDate: '2026-12-20',
  departureTime: '22:00',
  returnTime: '21:30',
  totalSeats: 20,
  availableSeats: 12,
  transportDetails: 'AC Pushback Tempo Traveller',
  busInfo: '17-Seater AC Force Traveller',
  accommodationDetails: 'Tented homestay',
  foodInfo: '2 Breakfasts, 1 Dinner included',
  cancellationPolicy: 'Full refund up to 48h prior',
  pickupPoints: ['Indiranagar Metro', 'Majestic'],
  itinerary: ['Day 1: Arrival & Trek', 'Day 2: Waterfall & Return'],
  activities: ['Trekking', 'Campfire'],
  inclusions: ['Transport', 'Meals'],
  exclusions: ['Lunch'],
  isFeatured: true,
  isDemoData: true,
  approvalStatus: 'Approved',
  tripStatus: 'Upcoming',
  rating: 4.7,
  reviewCount: 42,
  bookingCount: 118,
};

const sampleAgency: Agency = {
  id: 'ag_1',
  ownerUid: 'op_1',
  businessName: 'Sahyadri Trails (Demo)',
  ownerName: 'Karthik Rao',
  officialPhone: '+91-80-4000-1101',
  whatsappNumber: '+918040001101',
  helplineNumber: '',
  emergencyPhone: '',
  operatingHours: '07:00 AM - 10:00 PM IST',
  contactAvailability: 'Daily',
  city: 'Bengaluru',
  verificationStatus: 'Approved',
  contactVerified: false,
  isDemoData: true,
  subscriptionTier: 'Standard',
  rating: 4.7,
  reviewCount: 42,
};

const sampleConfig: PlatformConfig = {
  id: 'global',
  travelhubSupportNumber: '+91-80-4890-9900',
  emergencyServicesNumber: '112',
  commissionPercent: 12,
  paymentFeePercent: 2,
  updatedAt: '2026-12-01T00:00:00.000Z',
};

test('SOS is strictly gated on Started tripStatus and Confirmed bookingStatus', () => {
  assert.equal(canActivateSos('Upcoming', 'Confirmed'), false);
  assert.equal(canActivateSos('Completed', 'Confirmed'), false);
  assert.equal(canActivateSos('Cancelled', 'Confirmed'), false);
  assert.equal(canActivateSos('Started', 'Cancelled'), false);
  assert.equal(canActivateSos('Started', 'RefundRequested'), false);
  assert.equal(canActivateSos('Started', 'Confirmed'), true);
});

test('filterAndSortTrips respects budget brackets, category, and approval status', () => {
  const unapproved: Trip = { ...sampleTrip, id: 'trip_2', approvalStatus: 'Pending' };
  const expensive: Trip = { ...sampleTrip, id: 'trip_3', pricePerPerson: 6200, category: 'Adventure' };

  const res = filterAndSortTrips([sampleTrip, unapproved, expensive], {
    query: 'Coorg',
    destinationId: 'all',
    departureDate: '',
    budget: '1000-3000',
    category: 'Trekking',
    durationType: 'all',
    departureLocation: 'all',
    minSeats: 1,
    sortBy: 'popular',
  });

  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'trip_1');
});

test('calculateBookingPricing applies coupons and splits commission accurately', () => {
  const pricing = calculateBookingPricing(2500, 2, 'WELCOME10', 12, 2);
  assert.equal(pricing.subtotal, 5000);
  assert.equal(pricing.discountAmount, 500);
  assert.equal(pricing.grossAmount, 4500);
  assert.equal(pricing.platformCommission, 540);
  assert.equal(pricing.paymentFee, 90);
  assert.equal(pricing.netAgencyRevenue, 3870);
});

test('resolveActiveTripContacts falls back to official phone when helpline is empty and keeps 112/support separate', () => {
  const contacts = resolveActiveTripContacts(sampleAgency, sampleConfig);
  assert.equal(contacts.helplineFallbackUsed, true);
  assert.equal(contacts.agencyHelplinePhone, '+91-80-4000-1101');
  assert.equal(contacts.travelhubSupportNumber, '+91-80-4890-9900');
  assert.equal(contacts.emergencyServicesNumber, '112');

  const withHelpline = resolveActiveTripContacts(
    { ...sampleAgency, helplineNumber: '+91-80-4000-9999', emergencyPhone: '+91-80-4000-8888' },
    sampleConfig,
  );
  assert.equal(withHelpline.helplineFallbackUsed, false);
  assert.equal(withHelpline.agencyHelplinePhone, '+91-80-4000-9999');
  assert.equal(withHelpline.agencyEmergencyPhone, '+91-80-4000-8888');
});

test('computeAgencyRevenueSummary excludes cancelled/refunded from net agency revenue', () => {
  const bookings: Booking[] = [
    {
      id: 'b1',
      bookingCode: 'TH-100001',
      tripId: 'trip_1',
      agencyId: 'ag_1',
      agencyOwnerUid: 'op_1',
      travellerUid: 'u1',
      travellerName: 'Asha',
      travellerPhone: '9999999999',
      travellerEmail: 'asha@example.com',
      tripTitle: 'Coorg',
      destinationName: 'Coorg',
      departureDate: '2026-12-19',
      pickupPoint: 'Majestic',
      seatCount: 2,
      travellerNames: ['Asha', 'Ravi'],
      couponCode: '',
      grossAmount: 5000,
      discountAmount: 0,
      platformCommission: 600,
      paymentFee: 100,
      netAgencyRevenue: 4300,
      paymentStatus: 'Paid',
      paymentRef: 'pay_1',
      bookingStatus: 'Confirmed',
      refundStatus: 'None',
      createdAt: '2026-12-10T00:00:00.000Z',
      updatedAt: '2026-12-10T00:00:00.000Z',
    },
    {
      id: 'b2',
      bookingCode: 'TH-100002',
      tripId: 'trip_1',
      agencyId: 'ag_1',
      agencyOwnerUid: 'op_1',
      travellerUid: 'u2',
      travellerName: 'Vikram',
      travellerPhone: '8888888888',
      travellerEmail: 'vikram@example.com',
      tripTitle: 'Coorg',
      destinationName: 'Coorg',
      departureDate: '2026-12-19',
      pickupPoint: 'Majestic',
      seatCount: 1,
      travellerNames: ['Vikram'],
      couponCode: '',
      grossAmount: 2500,
      discountAmount: 0,
      platformCommission: 300,
      paymentFee: 50,
      netAgencyRevenue: 2150,
      paymentStatus: 'Refunded',
      paymentRef: 'pay_2',
      bookingStatus: 'Refunded',
      refundStatus: 'Processed',
      createdAt: '2026-12-10T00:00:00.000Z',
      updatedAt: '2026-12-10T00:00:00.000Z',
    },
  ];

  const summary = computeAgencyRevenueSummary(bookings, 'ag_1');
  assert.equal(summary.totalBookings, 2);
  assert.equal(summary.confirmedBookings, 1);
  assert.equal(summary.grossBookingValue, 5000);
  assert.equal(summary.netAgencyRevenue, 4300);
  assert.equal(summary.refundedAmount, 2500);
});

test('isManagementPortalPath matches only the private /management-portal route', () => {
  assert.equal(isManagementPortalPath('/management-portal'), true);
  assert.equal(isManagementPortalPath('/management-portal/'), true);
  assert.equal(isManagementPortalPath('/'), false);
  assert.equal(isManagementPortalPath('/explore'), false);
  assert.equal(isManagementPortalPath('/management-portal/other'), false);
});

test('computeAdminOverviewMetrics and deriveBusFleet aggregate real records accurately', () => {
  const users: UserProfile[] = [
    { uid: 't1', displayName: 'Trav 1', email: 't1@example.com', role: 'traveller', accountStatus: 'Active' },
    { uid: 't2', displayName: 'Trav 2', email: 't2@example.com', role: 'traveller', accountStatus: 'Suspended' },
    { uid: 'o1', displayName: 'Op 1', email: 'o1@example.com', role: 'operator', accountStatus: 'Active' },
  ];
  const trips: Trip[] = [
    { ...sampleTrip, id: 'tr1', tripStatus: 'Started', approvalStatus: 'Approved' },
    { ...sampleTrip, id: 'tr2', tripStatus: 'Completed', approvalStatus: 'Approved' },
  ];
  const tickets: SupportTicket[] = [
    {
      id: 'sup1',
      ticketCode: 'SUP-101',
      travellerUid: 't1',
      travellerEmail: 't1@example.com',
      reporterRole: 'traveller',
      category: 'Booking',
      subject: 'Seat change',
      description: 'Need window seat',
      status: 'Open',
      createdAt: '2026-12-12T00:00:00.000Z',
      updatedAt: '2026-12-12T00:00:00.000Z',
    },
  ];
  const metrics = computeAdminOverviewMetrics({
    users,
    agencies: [sampleAgency],
    trips,
    bookings: [],
    supportTickets: tickets,
    sosRequests: [],
  });
  assert.equal(metrics.totalTravellers, 2);
  assert.equal(metrics.totalOperators, 1);
  assert.equal(metrics.totalRegisteredBuses, 2);
  assert.equal(metrics.ongoingTrips, 1);
  assert.equal(metrics.completedTrips, 1);
  assert.equal(metrics.openComplaints, 1);

  const fleet = deriveBusFleet(trips);
  assert.equal(fleet.length, 2);
  assert.equal(fleet[0].route, 'Bengaluru → Coorg');
});

test('buildPlatformActivityFeed sorts admin logs and events newest-first', () => {
  const adminLogs: AdminActivityLog[] = [
    {
      id: 'alog_1',
      adminUid: 'adm_1',
      adminEmail: 'admin@example.com',
      action: 'Suspended traveller',
      targetType: 'traveller',
      targetId: 't2',
      details: 'Account suspended for policy violation',
      createdAt: '2026-12-14T10:00:00.000Z',
    },
  ];
  const feed = buildPlatformActivityFeed({
    users: [
      {
        uid: 't1',
        displayName: 'Trav 1',
        email: 't1@example.com',
        role: 'traveller',
        createdAt: '2026-12-13T10:00:00.000Z',
      },
    ],
    agencies: [],
    trips: [],
    bookings: [],
    sosRequests: [],
    adminLogs,
  });
  assert.equal(feed.length, 2);
  assert.equal(feed[0].id, 'act_adm_alog_1');
  assert.equal(feed[1].kind, 'traveller_signup');
});

test('location naming and travel distance helpers resolve readable place names', () => {
  assert.equal(resolveNearestHubName(12.9716, 77.5946), 'Bengaluru, Karnataka');
  assert.equal(resolveNearestHubName(12.4244, 75.7382), 'Coorg (Madikeri), Karnataka');
  assert.equal(
    formatReverseGeocodedName(
      { suburb: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka' },
      12.9784,
      77.6408,
    ),
    'Indiranagar, Bengaluru',
  );
  assert.equal(formatReverseGeocodedName(undefined, 12.2958, 76.6394), 'Mysore, Karnataka');
  const meters = calculateDistanceMeters(12.9716, 77.5946, 12.9816, 77.5946);
  assert.ok(meters > 900 && meters < 1300);
});

