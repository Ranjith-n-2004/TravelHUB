import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AccountStatus,
  AdminActivityLog,
  Agency,
  AgencyPrivateCompliance,
  AgencyVerificationStatus,
  Booking,
  BookingStatus,
  EmergencyActionLog,
  PaymentStatus,
  PlatformConfig,
  RefundStatus,
  Review,
  SosRequest,
  SupportTicket,
  Trip,
  TripApprovalStatus,
  TripOperationalStatus,
  UserProfile,
} from '../types/marketplace';
import {
  DEFAULT_PLATFORM_CONFIG,
  SEED_AGENCIES,
  SEED_REVIEWS,
  SEED_TRIPS,
} from '../data/seedData';
import { sanitizeText } from '../utils/marketplaceLogic';

function normalizeTimestamp(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function isBootstrapAdminEmail(email: string): boolean {
  const configured = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
  return Boolean(configured && email.trim().toLowerCase() === configured);
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
  preferredRole?: 'traveller' | 'operator' | 'admin',
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const isBootstrapAdmin = isBootstrapAdminEmail(email);

    if (snap.exists()) {
      const data = snap.data();
      let resolvedRole = (data.role as UserProfile['role']) || 'traveller';
      if (preferredRole === 'admin' && isBootstrapAdmin) {
        resolvedRole = 'admin';
      } else if (preferredRole === 'traveller' || preferredRole === 'operator') {
        resolvedRole = preferredRole;
      }

      if (resolvedRole !== data.role) {
        await updateDoc(ref, {
          role: resolvedRole,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        uid: data.uid,
        displayName: data.displayName,
        email: data.email,
        phone: data.phone,
        role: resolvedRole,
        accountStatus: (data.accountStatus as AccountStatus) || 'Active',
        agencyId: data.agencyId,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        createdAt: normalizeTimestamp(data.createdAt),
        updatedAt: normalizeTimestamp(data.updatedAt),
      };
    }

    const initialRole: UserProfile['role'] =
      preferredRole === 'admin' && isBootstrapAdmin
        ? 'admin'
        : preferredRole === 'operator'
          ? 'operator'
          : 'traveller';

    const profilePayload = {
      uid,
      displayName: sanitizeText(displayName || email.split('@')[0], 120),
      email: sanitizeText(email, 200),
      role: initialRole,
      accountStatus: 'Active' as AccountStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);

    if (isBootstrapAdmin && initialRole === 'admin') {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: sanitizeText(email, 200),
        createdAt: serverTimestamp(),
      });
    }

    return {
      uid,
      displayName: profilePayload.displayName,
      email: profilePayload.email,
      role: initialRole,
      accountStatus: 'Active',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function verifyAdminSession(
  uid: string,
  displayName: string,
  email: string,
): Promise<{ authorized: boolean; profile: UserProfile | null }> {
  const isBootstrapAdmin = isBootstrapAdminEmail(email);
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (!isBootstrapAdmin && !adminSnap.exists()) {
      return { authorized: false, profile: null };
    }

    if (isBootstrapAdmin && !adminSnap.exists()) {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: sanitizeText(email, 200),
        createdAt: serverTimestamp(),
      });
    }

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      if (data.role !== 'admin') {
        await updateDoc(userRef, {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
      }
      return {
        authorized: true,
        profile: {
          uid: data.uid,
          displayName: data.displayName,
          email: data.email,
          phone: data.phone,
          role: 'admin',
          accountStatus: (data.accountStatus as AccountStatus) || 'Active',
        },
      };
    }

    const payload = {
      uid,
      displayName: sanitizeText(displayName || email.split('@')[0], 120),
      email: sanitizeText(email, 200),
      role: 'admin' as const,
      accountStatus: 'Active' as AccountStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    return {
      authorized: true,
      profile: {
        uid,
        displayName: payload.displayName,
        email: payload.email,
        role: 'admin',
        accountStatus: 'Active',
      },
    };
  } catch {
    return { authorized: false, profile: null };
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  updates: Pick<
    UserProfile,
    'displayName' | 'phone' | 'emergencyContactName' | 'emergencyContactPhone'
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitizeText(updates.displayName, 120),
      phone: sanitizeText(updates.phone || '', 30),
      emergencyContactName: sanitizeText(updates.emergencyContactName || '', 120),
      emergencyContactPhone: sanitizeText(updates.emergencyContactPhone || '', 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPublicCatalog(): Promise<{
  trips: Trip[];
  agencies: Agency[];
  reviews: Review[];
  config: PlatformConfig;
  fromFirestore: boolean;
}> {
  try {
    const tripsQuery = query(
      collection(db, 'trips'),
      where('approvalStatus', '==', 'Approved'),
      limit(50),
    );
    const agenciesQuery = query(
      collection(db, 'agencies'),
      where('verificationStatus', '==', 'Approved'),
      limit(30),
    );
    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('rating', '>=', 1),
      limit(40),
    );

    const [tripsSnap, agenciesSnap, reviewsSnap, configSnap] = await Promise.all([
      getDocs(tripsQuery).catch((e) => handleFirestoreError(e, OperationType.LIST, 'trips')),
      getDocs(agenciesQuery).catch((e) => handleFirestoreError(e, OperationType.LIST, 'agencies')),
      getDocs(reviewsQuery).catch((e) => handleFirestoreError(e, OperationType.LIST, 'reviews')),
      getDoc(doc(db, 'platform_config', 'global')).catch((e) =>
        handleFirestoreError(e, OperationType.GET, 'platform_config/global'),
      ),
    ]);

    const fsTrips: Trip[] = tripsSnap.docs.map((d) => d.data() as Trip);
    const fsAgencies: Agency[] = agenciesSnap.docs.map((d) => d.data() as Agency);
    const fsReviews: Review[] = reviewsSnap.docs.map((d) => ({
      ...(d.data() as Review),
      createdAt: normalizeTimestamp(d.data().createdAt),
    }));
    const fsConfig: PlatformConfig = configSnap.exists()
      ? {
          ...(configSnap.data() as PlatformConfig),
          updatedAt: normalizeTimestamp(configSnap.data().updatedAt),
        }
      : DEFAULT_PLATFORM_CONFIG;

    if (fsTrips.length === 0) {
      return {
        trips: SEED_TRIPS,
        agencies: SEED_AGENCIES,
        reviews: SEED_REVIEWS,
        config: fsConfig,
        fromFirestore: false,
      };
    }

    return {
      trips: fsTrips,
      agencies: fsAgencies,
      reviews: fsReviews.length ? fsReviews : SEED_REVIEWS,
      config: fsConfig,
      fromFirestore: true,
    };
  } catch (error) {
    console.warn('Catalog fallback to deterministic demo dataset:', error);
    return {
      trips: SEED_TRIPS,
      agencies: SEED_AGENCIES,
      reviews: SEED_REVIEWS,
      config: DEFAULT_PLATFORM_CONFIG,
      fromFirestore: false,
    };
  }
}

export async function seedDemoCatalogToFirestore(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as platform admin to seed Firestore.');
  try {
    const batch = writeBatch(db);
    for (const agency of SEED_AGENCIES) {
      batch.set(doc(db, 'agencies', agency.id), {
        ...agency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const trip of SEED_TRIPS) {
      batch.set(doc(db, 'trips', trip.id), {
        ...trip,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const review of SEED_REVIEWS) {
      batch.set(doc(db, 'reviews', review.id), {
        ...review,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'platform_config', 'global'), {
      ...DEFAULT_PLATFORM_CONFIG,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return SEED_TRIPS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'trips');
  }
}

export async function fetchUserBookings(uid: string, isAdminUser: boolean): Promise<Booking[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, 'bookings'), limit(60))
      : query(collection(db, 'bookings'), where('travellerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Booking),
      createdAt: normalizeTimestamp(d.data().createdAt),
      updatedAt: normalizeTimestamp(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function fetchOperatorBookings(uid: string): Promise<Booking[]> {
  try {
    const q = query(collection(db, 'bookings'), where('agencyOwnerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Booking),
      createdAt: normalizeTimestamp(d.data().createdAt),
      updatedAt: normalizeTimestamp(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function fetchOperatorCatalog(uid: string, isAdminUser: boolean): Promise<{
  agencies: Agency[];
  trips: Trip[];
}> {
  try {
    const agQ = isAdminUser
      ? query(collection(db, 'agencies'), limit(50))
      : query(collection(db, 'agencies'), where('ownerUid', '==', uid), limit(20));
    const trQ = isAdminUser
      ? query(collection(db, 'trips'), limit(60))
      : query(collection(db, 'trips'), where('ownerUid', '==', uid), limit(50));

    const [agSnap, trSnap] = await Promise.all([getDocs(agQ), getDocs(trQ)]);
    return {
      agencies: agSnap.docs.map((d) => d.data() as Agency),
      trips: trSnap.docs.map((d) => d.data() as Trip),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agencies');
  }
}

export async function createTransactionalBooking(booking: Booking): Promise<void> {
  const path = `bookings/${booking.id}`;
  try {
    await runTransaction(db, async (tx) => {
      const tripRef = doc(db, 'trips', booking.tripId);
      const tripSnap = await tx.get(tripRef);
      if (!tripSnap.exists()) {
        throw new Error('Selected trip does not exist in Firestore.');
      }
      const tripData = tripSnap.data() as Trip;
      if (tripData.availableSeats < booking.seatCount) {
        throw new Error(`Only ${tripData.availableSeats} seats remaining on this departure.`);
      }
      tx.update(tripRef, {
        availableSeats: tripData.availableSeats - booking.seatCount,
        bookingCount: (tripData.bookingCount || 0) + booking.seatCount,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'bookings', booking.id), {
        ...booking,
        travellerName: sanitizeText(booking.travellerName, 120),
        travellerPhone: sanitizeText(booking.travellerPhone, 30),
        travellerEmail: sanitizeText(booking.travellerEmail, 200),
        pickupPoint: sanitizeText(booking.pickupPoint, 140),
        couponCode: sanitizeText(booking.couponCode, 40),
        travellerNames: booking.travellerNames.slice(0, 20).map((n) => sanitizeText(n, 80)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cancelBookingInFirestore(bookingId: string, reason: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      bookingStatus: 'RefundRequested',
      refundStatus: 'Requested',
      cancellationReason: sanitizeText(reason || 'Traveller cancelled booking', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTripStatusInFirestore(
  tripId: string,
  tripStatus: TripOperationalStatus,
): Promise<void> {
  const path = `trips/${tripId}`;
  try {
    await updateDoc(doc(db, 'trips', tripId), {
      tripStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSosInFirestore(sos: SosRequest): Promise<void> {
  const path = `sos_requests/${sos.id}`;
  try {
    await setDoc(doc(db, 'sos_requests', sos.id), {
      ...sos,
      travellerName: sanitizeText(sos.travellerName, 120),
      travellerPhone: sanitizeText(sos.travellerPhone, 30),
      notificationStatusNote: sanitizeText(sos.notificationStatusNote, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSosRequests(uid: string, isAdminUser: boolean): Promise<SosRequest[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, 'sos_requests'), limit(50))
      : query(collection(db, 'sos_requests'), where('travellerUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as SosRequest),
      createdAt: normalizeTimestamp(d.data().createdAt),
      updatedAt: normalizeTimestamp(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sos_requests');
  }
}

export async function logEmergencyActionInFirestore(log: EmergencyActionLog): Promise<void> {
  const path = `emergency_audit_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'emergency_audit_logs', log.id), {
      ...log,
      action: sanitizeText(log.action, 120),
      note: sanitizeText(log.note, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAgencyInFirestore(
  agency: Agency,
  compliance: AgencyPrivateCompliance,
  isNew: boolean,
): Promise<void> {
  const path = `agencies/${agency.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'agencies', agency.id), {
        ...agency,
        businessName: sanitizeText(agency.businessName, 120),
        ownerName: sanitizeText(agency.ownerName, 120),
        officialPhone: sanitizeText(agency.officialPhone, 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'agencies', agency.id), {
        businessName: sanitizeText(agency.businessName, 120),
        ownerName: sanitizeText(agency.ownerName, 120),
        officialPhone: sanitizeText(agency.officialPhone, 30),
        whatsappNumber: sanitizeText(agency.whatsappNumber, 30),
        helplineNumber: sanitizeText(agency.helplineNumber, 30),
        emergencyPhone: sanitizeText(agency.emergencyPhone, 30),
        operatingHours: sanitizeText(agency.operatingHours, 100),
        contactAvailability: sanitizeText(agency.contactAvailability, 120),
        city: sanitizeText(agency.city, 80),
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'agencies', agency.id, 'private', 'compliance'), {
      ...compliance,
      businessEmail: sanitizeText(compliance.businessEmail, 200),
      businessAddress: sanitizeText(compliance.businessAddress, 400),
      registrationNumber: sanitizeText(compliance.registrationNumber, 100),
      documentSummary: sanitizeText(compliance.documentSummary, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createTripInFirestore(trip: Trip): Promise<void> {
  const path = `trips/${trip.id}`;
  try {
    await setDoc(doc(db, 'trips', trip.id), {
      ...trip,
      title: sanitizeText(trip.title, 140),
      departureLocation: sanitizeText(trip.departureLocation, 140),
      transportDetails: sanitizeText(trip.transportDetails, 300),
      busInfo: sanitizeText(trip.busInfo, 200),
      accommodationDetails: sanitizeText(trip.accommodationDetails, 300),
      foodInfo: sanitizeText(trip.foodInfo, 300),
      cancellationPolicy: sanitizeText(trip.cancellationPolicy, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateAgencyVerification(
  agencyId: string,
  verificationStatus: AgencyVerificationStatus,
  contactVerified: boolean,
): Promise<void> {
  const path = `agencies/${agencyId}`;
  try {
    await updateDoc(doc(db, 'agencies', agencyId), {
      verificationStatus,
      contactVerified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateTripApproval(
  tripId: string,
  approvalStatus: TripApprovalStatus,
): Promise<void> {
  const path = `trips/${tripId}`;
  try {
    await updateDoc(doc(db, 'trips', tripId), {
      approvalStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePlatformConfigInFirestore(config: PlatformConfig): Promise<void> {
  const path = 'platform_config/global';
  try {
    await setDoc(doc(db, 'platform_config', 'global'), {
      ...config,
      id: 'global',
      travelhubSupportNumber: sanitizeText(config.travelhubSupportNumber, 30),
      emergencyServicesNumber: sanitizeText(config.emergencyServicesNumber, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createSupportTicketInFirestore(ticket: SupportTicket): Promise<void> {
  const path = `support_tickets/${ticket.id}`;
  try {
    await setDoc(doc(db, 'support_tickets', ticket.id), {
      ...ticket,
      subject: sanitizeText(ticket.subject, 140),
      description: sanitizeText(ticket.description, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSupportTickets(uid: string, isAdminUser: boolean): Promise<SupportTicket[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, 'support_tickets'), limit(50))
      : query(collection(db, 'support_tickets'), where('travellerUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as SupportTicket),
      createdAt: normalizeTimestamp(d.data().createdAt),
      updatedAt: normalizeTimestamp(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'support_tickets');
  }
}

export async function toggleWishlistInFirestore(
  uid: string,
  tripId: string,
  currentlySaved: boolean,
): Promise<void> {
  const wishlistId = `${uid}_${tripId}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
  const path = `wishlists/${wishlistId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'wishlists', wishlistId));
    } else {
      await setDoc(doc(db, 'wishlists', wishlistId), {
        id: wishlistId,
        travellerUid: uid,
        tripId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchWishlistTripIds(uid: string): Promise<string[]> {
  try {
    const q = query(collection(db, 'wishlists'), where('travellerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().tripId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'wishlists');
  }
}

export async function createReviewInFirestore(review: Review): Promise<void> {
  const path = `reviews/${review.id}`;
  try {
    await setDoc(doc(db, 'reviews', review.id), {
      ...review,
      travellerName: sanitizeText(review.travellerName, 100),
      comment: sanitizeText(review.comment, 600),
      isDemoData: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'User'),
        email: String(data.email || ''),
        phone: data.phone ? String(data.phone) : undefined,
        role: (data.role as UserProfile['role']) || 'traveller',
        accountStatus: (data.accountStatus as AccountStatus) || 'Active',
        agencyId: data.agencyId ? String(data.agencyId) : undefined,
        emergencyContactName: data.emergencyContactName ? String(data.emergencyContactName) : undefined,
        emergencyContactPhone: data.emergencyContactPhone ? String(data.emergencyContactPhone) : undefined,
        createdAt: normalizeTimestamp(data.createdAt),
        updatedAt: normalizeTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchAgencyPrivateCompliance(
  agencyId: string,
): Promise<AgencyPrivateCompliance | null> {
  const path = `agencies/${agencyId}/private/compliance`;
  try {
    const snap = await getDoc(doc(db, 'agencies', agencyId, 'private', 'compliance'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...(data as AgencyPrivateCompliance),
      updatedAt: normalizeTimestamp(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminUpdateUserAccountStatus(
  uid: string,
  accountStatus: AccountStatus,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateTripOperationalStatus(
  tripId: string,
  tripStatus: TripOperationalStatus,
): Promise<void> {
  const path = `trips/${tripId}`;
  try {
    await updateDoc(doc(db, 'trips', tripId), {
      tripStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateBookingStatus(
  bookingId: string,
  bookingStatus: BookingStatus,
  refundStatus: RefundStatus,
  paymentStatus: PaymentStatus,
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      bookingStatus,
      refundStatus,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateSupportTicket(
  ticketId: string,
  status: SupportTicket['status'],
  resolutionNote: string,
): Promise<void> {
  const path = `support_tickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      status,
      resolutionNote: sanitizeText(resolutionNote, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminActivityLogs(): Promise<AdminActivityLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_activity_logs'), limit(100)));
    return snap.docs.map((d) => ({
      ...(d.data() as AdminActivityLog),
      createdAt: normalizeTimestamp(d.data().createdAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_activity_logs');
  }
}

export async function logAdminActivityInFirestore(log: AdminActivityLog): Promise<void> {
  const path = `admin_activity_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'admin_activity_logs', log.id), {
      ...log,
      adminEmail: sanitizeText(log.adminEmail, 200),
      action: sanitizeText(log.action, 120),
      targetId: sanitizeText(log.targetId, 128),
      details: sanitizeText(log.details, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchEmergencyAuditLogs(): Promise<EmergencyActionLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'emergency_audit_logs'), limit(100)));
    return snap.docs.map((d) => ({
      ...(d.data() as EmergencyActionLog),
      createdAt: normalizeTimestamp(d.data().createdAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'emergency_audit_logs');
  }
}

export async function fetchAdminAllCatalog(): Promise<{
  agencies: Agency[];
  trips: Trip[];
  bookings: Booking[];
  users: UserProfile[];
  sosRequests: SosRequest[];
  emergencyLogs: EmergencyActionLog[];
  supportTickets: SupportTicket[];
  adminLogs: AdminActivityLog[];
  config: PlatformConfig;
}> {
  const [agSnap, trSnap, bkSnap, users, sosSnap, emgLogs, tktSnap, adminLogs, cfgSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'agencies'), limit(100))),
      getDocs(query(collection(db, 'trips'), limit(100))),
      getDocs(query(collection(db, 'bookings'), limit(100))),
      fetchAllUsersForAdmin(),
      getDocs(query(collection(db, 'sos_requests'), limit(100))),
      fetchEmergencyAuditLogs(),
      getDocs(query(collection(db, 'support_tickets'), limit(100))),
      fetchAdminActivityLogs(),
      getDoc(doc(db, 'platform_config', 'global')),
    ]);

  const agencies: Agency[] = agSnap.docs.map((d) => ({
    ...(d.data() as Agency),
    createdAt: d.data().createdAt ? normalizeTimestamp(d.data().createdAt) : undefined,
    updatedAt: d.data().updatedAt ? normalizeTimestamp(d.data().updatedAt) : undefined,
  }));
  const trips: Trip[] = trSnap.docs.map((d) => ({
    ...(d.data() as Trip),
    createdAt: d.data().createdAt ? normalizeTimestamp(d.data().createdAt) : undefined,
  }));
  const bookings: Booking[] = bkSnap.docs.map((d) => ({
    ...(d.data() as Booking),
    createdAt: normalizeTimestamp(d.data().createdAt),
    updatedAt: normalizeTimestamp(d.data().updatedAt),
  }));
  const sosRequests: SosRequest[] = sosSnap.docs.map((d) => ({
    ...(d.data() as SosRequest),
    createdAt: normalizeTimestamp(d.data().createdAt),
    updatedAt: normalizeTimestamp(d.data().updatedAt),
  }));
  const supportTickets: SupportTicket[] = tktSnap.docs.map((d) => ({
    ...(d.data() as SupportTicket),
    createdAt: normalizeTimestamp(d.data().createdAt),
    updatedAt: normalizeTimestamp(d.data().updatedAt),
  }));
  const config: PlatformConfig = cfgSnap.exists()
    ? {
        ...(cfgSnap.data() as PlatformConfig),
        updatedAt: normalizeTimestamp(cfgSnap.data().updatedAt),
      }
    : DEFAULT_PLATFORM_CONFIG;

  return {
    agencies,
    trips,
    bookings,
    users,
    sosRequests,
    emergencyLogs: emgLogs,
    supportTickets,
    adminLogs,
    config,
  };
}
