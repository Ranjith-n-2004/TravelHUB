export type UserRole = 'traveller' | 'operator' | 'admin';

export type AccountStatus = 'Active' | 'Suspended' | 'Deactivated';

export type TripCategory =
  | 'Trekking'
  | 'Camping'
  | 'Adventure'
  | 'Sightseeing'
  | 'Group Tours'
  | 'Weekend Trips';

export type DurationType = 'One-day' | 'Weekend' | 'Multi-day';

export type BudgetFilter = 'all' | 'under-1000' | '1000-3000' | '3000-5000' | 'above-5000';

export type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'rating-desc' | 'date-asc';

export type TripApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Removed';

export type TripOperationalStatus = 'Upcoming' | 'Started' | 'Completed' | 'Cancelled';

export type AgencyVerificationStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Suspended'
  | 'DocsRequested';

export type BookingStatus = 'Confirmed' | 'Cancelled' | 'RefundRequested' | 'Refunded';

export type PaymentStatus = 'Paid' | 'Pending' | 'Refunded';

export type RefundStatus = 'None' | 'Requested' | 'Processed';

export type SosStatus = 'Active' | 'Acknowledged' | 'Resolved';

export type GpsStatus = 'Captured' | 'Denied' | 'Unavailable';

export interface Destination {
  id: string;
  name: string;
  region: string;
  distanceFromBengaluruKm: number;
  bestTimeToVisit: string;
  shortDescription: string;
  popularAttractions: string[];
  imageUrl?: string;
  accentTone: string;
}

export interface Agency {
  id: string;
  ownerUid: string;
  businessName: string;
  ownerName: string;
  officialPhone: string;
  whatsappNumber: string;
  helplineNumber: string;
  emergencyPhone: string;
  operatingHours: string;
  contactAvailability: string;
  city: string;
  verificationStatus: AgencyVerificationStatus;
  contactVerified: boolean;
  isDemoData: boolean;
  subscriptionTier: 'Standard' | 'Premium';
  rating: number;
  reviewCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AgencyPrivateCompliance {
  agencyId: string;
  ownerUid: string;
  businessEmail: string;
  businessAddress: string;
  registrationNumber: string;
  documentSummary: string;
  adminReviewNote?: string;
  updatedAt?: string;
}

export interface Trip {
  id: string;
  agencyId: string;
  ownerUid: string;
  agencyName: string;
  title: string;
  destinationId: string;
  destinationName: string;
  category: TripCategory;
  durationType: DurationType;
  durationLabel: string;
  pricePerPerson: number;
  departureCity: string;
  departureLocation: string;
  departureDate: string;
  returnDate: string;
  departureTime: string;
  returnTime: string;
  totalSeats: number;
  availableSeats: number;
  transportDetails: string;
  busInfo: string;
  accommodationDetails: string;
  foodInfo: string;
  cancellationPolicy: string;
  imageUrl?: string;
  pickupPoints: string[];
  itinerary: string[];
  activities: string[];
  inclusions: string[];
  exclusions: string[];
  isFeatured: boolean;
  isDemoData: boolean;
  approvalStatus: TripApprovalStatus;
  tripStatus: TripOperationalStatus;
  rating: number;
  reviewCount: number;
  bookingCount: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  tripId: string;
  agencyId: string;
  agencyOwnerUid: string;
  travellerUid: string;
  travellerName: string;
  travellerPhone: string;
  travellerEmail: string;
  tripTitle: string;
  destinationName: string;
  departureDate: string;
  pickupPoint: string;
  seatCount: number;
  travellerNames: string[];
  couponCode: string;
  grossAmount: number;
  discountAmount: number;
  platformCommission: number;
  paymentFee: number;
  netAgencyRevenue: number;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  bookingStatus: BookingStatus;
  refundStatus: RefundStatus;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SosRequest {
  id: string;
  sosCode: string;
  bookingId: string;
  tripId: string;
  agencyId: string;
  agencyOwnerUid: string;
  travellerUid: string;
  travellerName: string;
  travellerPhone: string;
  tripTitle: string;
  destinationName: string;
  gpsStatus: GpsStatus;
  latitude?: number;
  longitude?: number;
  actionsTaken: string[];
  status: SosStatus;
  agencyNotified: boolean;
  supportNotified: boolean;
  notificationStatusNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyActionLog {
  id: string;
  sosId: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  note: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  travellerUid: string;
  travellerEmail: string;
  reporterRole?: 'traveller' | 'operator';
  agencyName?: string;
  bookingId?: string;
  category:
    | 'Booking'
    | 'Payment'
    | 'Agency Complaint'
    | 'Cancellation'
    | 'Refund'
    | 'Emergency Coordination';
  subject: string;
  description: string;
  status: 'Open' | 'InProgress' | 'Resolved';
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type AdminActivityTargetType =
  | 'traveller'
  | 'operator'
  | 'trip'
  | 'booking'
  | 'complaint'
  | 'config'
  | 'sos';

export interface AdminActivityLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: AdminActivityTargetType;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface PlatformActivityItem {
  id: string;
  kind:
    | 'traveller_signup'
    | 'operator_signup'
    | 'trip_listing'
    | 'booking'
    | 'cancellation'
    | 'sos'
    | 'admin_action';
  title: string;
  subtitle: string;
  actor: string;
  timestamp: string;
}

export interface BusFleetEntry {
  key: string;
  busInfo: string;
  agencyId: string;
  agencyName: string;
  tripId: string;
  tripTitle: string;
  route: string;
  departureDate: string;
  departureTime: string;
  returnTime: string;
  totalSeats: number;
  availableSeats: number;
  tripStatus: TripOperationalStatus;
}

export interface Review {
  id: string;
  tripId: string;
  agencyId: string;
  travellerUid: string;
  travellerName: string;
  rating: number;
  comment: string;
  isDemoData: boolean;
  createdAt: string;
}

export interface PlatformConfig {
  id: string;
  travelhubSupportNumber: string;
  emergencyServicesNumber: string;
  commissionPercent: number;
  paymentFeePercent: number;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  accountStatus?: AccountStatus;
  agencyId?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TripFilterCriteria {
  query: string;
  destinationId: string;
  departureDate: string;
  budget: BudgetFilter;
  category: TripCategory | 'all';
  durationType: DurationType | 'all';
  departureLocation: string;
  minSeats: number;
  sortBy: SortOption;
}
