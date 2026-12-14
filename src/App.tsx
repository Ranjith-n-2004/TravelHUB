import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  logOut,
  mapAuthErrorMessage,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from './lib/firebase';
import {
  adminUpdateAgencyVerification,
  adminUpdateBookingStatus,
  adminUpdateSupportTicket,
  adminUpdateTripApproval,
  adminUpdateTripOperationalStatus,
  adminUpdateUserAccountStatus,
  cancelBookingInFirestore,
  createReviewInFirestore,
  createSosInFirestore,
  createSupportTicketInFirestore,
  createTransactionalBooking,
  createTripInFirestore,
  ensureUserProfile,
  fetchAdminAllCatalog,
  fetchAgencyPrivateCompliance,
  fetchOperatorBookings,
  fetchOperatorCatalog,
  fetchPublicCatalog,
  fetchSosRequests,
  fetchSupportTickets,
  fetchUserBookings,
  fetchWishlistTripIds,
  logAdminActivityInFirestore,
  logEmergencyActionInFirestore,
  saveAgencyInFirestore,
  savePlatformConfigInFirestore,
  seedDemoCatalogToFirestore,
  toggleWishlistInFirestore,
  updateTripStatusInFirestore,
  updateUserProfileInFirestore,
  verifyAdminSession,
} from './services/firestoreService';
import {
  DEFAULT_PLATFORM_CONFIG,
  SEED_AGENCIES,
  SEED_DESTINATIONS,
  SEED_REVIEWS,
  SEED_SAMPLE_BOOKINGS,
  SEED_TRIPS,
} from './data/seedData';
import type {
  AccountStatus,
  AdminActivityLog,
  AdminActivityTargetType,
  Agency,
  AgencyPrivateCompliance,
  AgencyVerificationStatus,
  Booking,
  BookingStatus,
  Destination,
  EmergencyActionLog,
  PaymentStatus,
  PlatformConfig,
  RefundStatus,
  Review,
  SosRequest,
  SosStatus,
  SupportTicket,
  Trip,
  TripApprovalStatus,
  TripFilterCriteria,
  TripOperationalStatus,
  UserProfile,
} from './types/marketplace';
import {
  formatReverseGeocodedName,
  generateSafeId,
  isManagementPortalPath,
  resolveNearestHubName,
} from './utils/marketplaceLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveLocationBar, type LiveLocationState } from './components/LiveLocationBar';
import {
  LoginPortal,
  type EmailAuthPayload,
  type PublicLoginRole,
} from './components/LoginPortal';
import { HeaderNav, type ActiveWorkspace } from './components/HeaderNav';
import { ExploreView } from './components/ExploreView';
import { DestinationDetailModal } from './components/DestinationDetailModal';
import { TripDetailsModal } from './components/TripDetailsModal';
import { BookingModal } from './components/BookingModal';
import { MyTripsView } from './components/MyTripsView';
import { UserDashboard } from './components/UserDashboard';
import { OperatorDashboard } from './components/OperatorDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginPortal } from './components/AdminLoginPortal';

const INITIAL_FILTERS: TripFilterCriteria = {
  query: '',
  destinationId: 'all',
  departureDate: '',
  budget: 'all',
  category: 'all',
  durationType: 'all',
  departureLocation: 'all',
  minSeats: 1,
  sortBy: 'popular',
};

function defaultWorkspaceForPublicRole(role: PublicLoginRole): ActiveWorkspace {
  return role === 'operator' ? 'operator' : 'explore';
}

function TravelHubApp() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const isPortalRoute = isManagementPortalPath(pathname);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<ActiveWorkspace>('explore');
  const [fbSession, setFbSession] = useState<{
    uid: string;
    displayName: string;
    email: string;
  } | null>(null);
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [adminPortalStatus, setAdminPortalStatus] = useState<
    'unauthenticated' | 'verifying' | 'authorized' | 'forbidden'
  >('unauthenticated');
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingPublicRoleRef = useRef<PublicLoginRole | null>(null);
  const pendingDisplayNameRef = useRef<string | null>(null);

  // Live location state pinned at the top of the website (place name only, no lat/lng or auto-refresh)
  const [liveLocation, setLiveLocation] = useState<LiveLocationState>({
    status: 'idle',
  });

  // Marketplace & Admin data state
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>(SEED_AGENCIES);
  const [trips, setTrips] = useState<Trip[]>(SEED_TRIPS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [bookings, setBookings] = useState<Booking[]>(SEED_SAMPLE_BOOKINGS);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [sosRequests, setSosRequests] = useState<SosRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<EmergencyActionLog[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminActivityLog[]>([]);
  const [config, setConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [isFirestoreSynced, setIsFirestoreSynced] = useState(false);
  const [adminRefreshing, setAdminRefreshing] = useState(false);

  // UI Modal / Filter state
  const [filters, setFilters] = useState<TripFilterCriteria>(INITIAL_FILTERS);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [bookingTrip, setBookingTrip] = useState<Trip | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 4500);
  }, []);

  const navigateToPath = (nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
  };

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const canWriteFirestore = Boolean(user && isFirestoreSynced);
  const canWriteAdminFirestore = Boolean(adminUser && adminPortalStatus === 'authorized');

  const handleRefreshLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLiveLocation({ status: 'unavailable' });
      return;
    }

    setLiveLocation((prev) =>
      prev.status === 'granted' ? prev : { ...prev, status: 'locating' },
    );

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const fallbackPlace = resolveNearestHubName(lat, lng);
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        setLiveLocation((prev) => ({
          status: 'granted',
          latitude: lat,
          longitude: lng,
          locationName: prev.locationName || fallbackPlace,
          accuracyMeters: pos.coords.accuracy,
          updatedAt: timeStr,
        }));

        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 4000);
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
              lat,
            )}&lon=${encodeURIComponent(lng)}&zoom=14`,
            {
              signal: controller.signal,
              headers: { Accept: 'application/json' },
            },
          );
          window.clearTimeout(timer);
          if (response.ok) {
            const payload = (await response.json()) as {
              address?: Record<string, string | undefined>;
            };
            const resolvedName = formatReverseGeocodedName(payload.address, lat, lng);
            setLiveLocation((prev) =>
              prev.status === 'granted' ? { ...prev, locationName: resolvedName } : prev,
            );
          }
        } catch {
          // Offline or throttled geocoder cleanly falls back to Karnataka corridor hub name
          setLiveLocation((prev) =>
            prev.status === 'granted'
              ? { ...prev, locationName: prev.locationName || fallbackPlace }
              : prev,
          );
        }
      },
      () => {
        setLiveLocation({ status: 'denied' });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 },
    );
  }, []);

  const hydrateAdminData = useCallback(async () => {
    setAdminRefreshing(true);
    try {
      const data = await fetchAdminAllCatalog();
      setAllUsers(data.users);
      if (data.agencies.length > 0) setAgencies(data.agencies);
      if (data.trips.length > 0) setTrips(data.trips);
      setBookings(data.bookings);
      setSosRequests(data.sosRequests);
      setAuditLogs(data.emergencyLogs);
      setSupportTickets(data.supportTickets);
      setAdminLogs(data.adminLogs);
      setConfig(data.config);
      setIsFirestoreSynced(data.trips.length > 0);
    } catch (err) {
      console.error('Admin catalog load failed:', err);
      notify('Unable to load all admin collections from Firestore.');
    } finally {
      setAdminRefreshing(false);
    }
  }, [notify]);

  // Load initial public catalog once on mount
  useEffect(() => {
    let active = true;
    fetchPublicCatalog().then((res) => {
      if (!active) return;
      setTrips(res.trips);
      setAgencies(res.agencies);
      setReviews(res.reviews);
      setConfig(res.config);
      setIsFirestoreSynced(res.fromFirestore);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener for Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        setFbSession(null);
        setUser(null);
        setAdminUser(null);
        setAuthReady(true);
        return;
      }
      const resolvedName =
        pendingDisplayNameRef.current || fbUser.displayName || fbUser.email?.split('@')[0] || 'Traveller';
      pendingDisplayNameRef.current = null;
      setFbSession({
        uid: fbUser.uid,
        displayName: resolvedName,
        email: fbUser.email || '',
      });
    });
    return unsub;
  }, []);

  // Route-scoped authorization & hydration when fbSession or route changes
  useEffect(() => {
    let active = true;

    if (isPortalRoute) {
      if (!fbSession) {
        setAdminUser(null);
        setAdminPortalStatus('unauthenticated');
        setAuthReady(true);
        return;
      }

      setAdminPortalStatus('verifying');
      verifyAdminSession(fbSession.uid, fbSession.displayName, fbSession.email)
        .then(async (res) => {
          if (!active) return;
          if (!res.authorized || !res.profile) {
            setAdminUser(null);
            setAdminPortalStatus('forbidden');
            setAuthReady(true);
            return;
          }
          setAdminUser(res.profile);
          setAdminPortalStatus('authorized');
          setAuthReady(true);
          await hydrateAdminData();
        })
        .catch(() => {
          if (!active) return;
          setAdminUser(null);
          setAdminPortalStatus('forbidden');
          setAuthReady(true);
        });

      return () => {
        active = false;
      };
    }

    // Public route hydration (strictly Traveller or Operator — never Admin)
    if (!fbSession) {
      setAuthReady(true);
      return;
    }

    const desiredRole = pendingPublicRoleRef.current ?? undefined;
    pendingPublicRoleRef.current = null;

    ensureUserProfile(fbSession.uid, fbSession.displayName, fbSession.email, desiredRole)
      .then(async (profile) => {
        if (!active) return;
        if (profile.accountStatus === 'Suspended' || profile.accountStatus === 'Deactivated') {
          await logOut();
          if (!active) return;
          setUser(null);
          setAuthError(
            `Your account is currently ${profile.accountStatus.toLowerCase()}. Please contact TravelHub Support.`,
          );
          setAuthReady(true);
          return;
        }

        const publicRole: PublicLoginRole = profile.role === 'operator' ? 'operator' : 'traveller';
        const publicProfile: UserProfile = { ...profile, role: publicRole };
        setAuthError(null);
        setUser(publicProfile);
        setActiveView(defaultWorkspaceForPublicRole(publicRole));
        setAuthReady(true);

        const [userBookings, opBookings, opCatalog, sosList, tickets, savedIds] =
          await Promise.all([
            fetchUserBookings(publicProfile.uid, false),
            publicRole === 'operator'
              ? fetchOperatorBookings(publicProfile.uid)
              : Promise.resolve([]),
            fetchOperatorCatalog(publicProfile.uid, false),
            fetchSosRequests(publicProfile.uid, false),
            fetchSupportTickets(publicProfile.uid, false),
            fetchWishlistTripIds(publicProfile.uid),
          ]);

        if (!active) return;
        const mergedBookings = new Map<string, Booking>();
        for (const b of [...userBookings, ...opBookings]) {
          mergedBookings.set(b.id, b);
        }
        if (mergedBookings.size > 0) {
          setBookings(Array.from(mergedBookings.values()));
        }
        if (opCatalog.agencies.length > 0) {
          setAgencies((prev) => {
            const map = new Map(prev.map((a) => [a.id, a]));
            for (const a of opCatalog.agencies) map.set(a.id, a);
            return Array.from(map.values());
          });
        }
        if (opCatalog.trips.length > 0) {
          setTrips((prev) => {
            const map = new Map(prev.map((t) => [t.id, t]));
            for (const t of opCatalog.trips) map.set(t.id, t);
            return Array.from(map.values());
          });
        }
        setSosRequests(sosList);
        setSupportTickets(tickets);
        setWishlistIds(savedIds);
      })
      .catch((err) => {
        console.error('Public auth hydration failed:', err);
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
    };
  }, [fbSession, isPortalRoute, hydrateAdminData]);

  const handlePublicEmailAuth = async (payload: EmailAuthPayload) => {
    setAuthError(null);
    pendingPublicRoleRef.current = payload.role;
    pendingDisplayNameRef.current = payload.mode === 'signup' ? payload.fullName : null;
    setAuthLoading(true);
    try {
      if (payload.mode === 'signup') {
        await signUpWithEmail(payload.fullName, payload.email, payload.password);
        notify(`Welcome to TravelHub, ${payload.fullName}.`);
      } else {
        await signInWithEmail(payload.email, payload.password);
      }
    } catch (err) {
      pendingPublicRoleRef.current = null;
      pendingDisplayNameRef.current = null;
      const msg = mapAuthErrorMessage(err);
      setAuthError(msg);
      notify(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePublicGoogleLogin = async (role: PublicLoginRole) => {
    setAuthError(null);
    pendingPublicRoleRef.current = role;
    pendingDisplayNameRef.current = null;
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      pendingPublicRoleRef.current = null;
      const msg = mapAuthErrorMessage(err);
      setAuthError(msg);
      notify(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminEmailLogin = async (email: string, password: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      const msg = mapAuthErrorMessage(err);
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = mapAuthErrorMessage(err);
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      if (auth.currentUser) {
        await logOut();
      }
      setFbSession(null);
      setUser(null);
      setAdminUser(null);
      setAdminPortalStatus('unauthenticated');
      setAuthError(null);
      setSelectedDestination(null);
      setSelectedTrip(null);
      setBookingTrip(null);
      setBookings(SEED_SAMPLE_BOOKINGS);
      setWishlistIds([]);
      setSosRequests([]);
      setSupportTickets([]);
      setAdminLogs([]);
      setActiveView('explore');
      notify('Signed out cleanly.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleNavigate = (view: ActiveWorkspace) => {
    if (!user) return;
    if (user.role === 'operator' && view !== 'operator') return;
    if (user.role === 'traveller' && view === 'operator') return;
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setSelectedDestination(null);
    setSelectedTrip(null);
    setBookingTrip(null);
    setAuthError(null);
    if (isPortalRoute) {
      navigateToPath('/');
    }
    if (user) {
      if (user.role === 'operator') {
        setActiveView('operator');
      } else {
        setFilters(INITIAL_FILTERS);
        setActiveView('explore');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const appendAdminLog = async (
    action: string,
    targetType: AdminActivityTargetType,
    targetId: string,
    details: string,
  ) => {
    if (!adminUser) return;
    const log: AdminActivityLog = {
      id: generateSafeId('admlog'),
      adminUid: adminUser.uid,
      adminEmail: adminUser.email,
      action,
      targetType,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    };
    setAdminLogs((prev) => [log, ...prev]);
    if (canWriteAdminFirestore) {
      await logAdminActivityInFirestore(log);
    }
  };

  const handleSaveUserProfile = async (
    updates: Pick<
      UserProfile,
      'displayName' | 'phone' | 'emergencyContactName' | 'emergencyContactPhone'
    >,
  ) => {
    if (!user) return;
    if (authReady) {
      await updateUserProfileInFirestore(user.uid, updates);
    }
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
    notify('Traveller profile updated.');
  };

  const handleToggleWishlist = async (tripId: string) => {
    const currentlySaved = wishlistIds.includes(tripId);
    setWishlistIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== tripId) : [...prev, tripId],
    );
    if (user && authReady) {
      await toggleWishlistInFirestore(user.uid, tripId, currentlySaved);
    }
  };

  const handleConfirmBooking = async (booking: Booking) => {
    if (canWriteFirestore) {
      await createTransactionalBooking(booking);
    }
    setBookings((prev) => [booking, ...prev]);
    setTrips((prev) =>
      prev.map((t) =>
        t.id === booking.tripId
          ? {
              ...t,
              availableSeats: Math.max(0, t.availableSeats - booking.seatCount),
              bookingCount: t.bookingCount + booking.seatCount,
            }
          : t,
      ),
    );
    notify(`Booking ${booking.bookingCode} confirmed.`);
  };

  const handleCancelBooking = async (bookingId: string, reason: string) => {
    if (canWriteFirestore) {
      await cancelBookingInFirestore(bookingId, reason);
    }
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              bookingStatus: 'RefundRequested',
              refundStatus: 'Requested',
              cancellationReason: reason,
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    notify('Cancellation & refund request submitted.');
  };

  const handleUpdateTripStatus = async (tripId: string, status: TripOperationalStatus) => {
    if (canWriteFirestore) {
      await updateTripStatusInFirestore(tripId, status);
    }
    setTrips((prev) => prev.map((t) => (t.id === tripId ? { ...t, tripStatus: status } : t)));
    notify(`Trip status updated to ${status}.`);
  };

  const handleUpdateTripPricingSeats = async (
    tripId: string,
    pricePerPerson: number,
    availableSeats: number,
  ) => {
    if (canWriteFirestore) {
      await updateDoc(doc(db, 'trips', tripId), {
        pricePerPerson,
        availableSeats,
        updatedAt: serverTimestamp(),
      });
    }
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, pricePerPerson, availableSeats } : t)),
    );
    notify('Seat availability updated.');
  };

  const handleRecordSos = async (sos: SosRequest) => {
    if (canWriteFirestore) {
      await createSosInFirestore(sos);
    }
    setSosRequests((prev) => [sos, ...prev]);
    const log: EmergencyActionLog = {
      id: generateSafeId('elog'),
      sosId: sos.id,
      actorUid: user?.uid || 'traveller',
      actorEmail: user?.email || '',
      action: 'SOS Activated',
      note: `GPS: ${sos.gpsStatus}. ${sos.notificationStatusNote}`,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [log, ...prev]);
    if (canWriteFirestore) {
      await logEmergencyActionInFirestore(log);
    }
  };

  const handleLogSosContactAction = async (sosId: string, actionLabel: string) => {
    setSosRequests((prev) =>
      prev.map((s) =>
        s.id === sosId ? { ...s, actionsTaken: [...s.actionsTaken, actionLabel] } : s,
      ),
    );
    const log: EmergencyActionLog = {
      id: generateSafeId('elog'),
      sosId,
      actorUid: user?.uid || 'traveller',
      actorEmail: user?.email || '',
      action: actionLabel,
      note: 'Direct call link tapped by traveller',
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [log, ...prev]);
    if (canWriteFirestore) {
      await logEmergencyActionInFirestore(log);
    }
  };

  const handleSaveAgency = async (
    agency: Agency,
    compliance: AgencyPrivateCompliance,
    isNew: boolean,
  ) => {
    if (canWriteFirestore) {
      await saveAgencyInFirestore(agency, compliance, isNew);
    }
    setAgencies((prev) => {
      if (isNew) return [agency, ...prev];
      return prev.map((a) => (a.id === agency.id ? agency : a));
    });
    notify(isNew ? 'Agency submitted for verification.' : 'Agency contact details saved.');
  };

  const handleCreateTrip = async (trip: Trip) => {
    if (canWriteFirestore) {
      await createTripInFirestore(trip);
    }
    setTrips((prev) => [trip, ...prev]);
    notify(`Trip "${trip.title}" added.`);
  };

  const handleCreateSupportTicket = async (ticket: SupportTicket) => {
    if (canWriteFirestore) {
      await createSupportTicketInFirestore(ticket);
    }
    setSupportTickets((prev) => [ticket, ...prev]);
    notify(`Support ticket ${ticket.ticketCode} created.`);
  };

  const handleAddReview = async (
    tripId: string,
    agencyId: string,
    rating: number,
    comment: string,
  ) => {
    const newReview: Review = {
      id: generateSafeId('rev'),
      tripId,
      agencyId,
      travellerUid: user?.uid || 'traveller',
      travellerName: user?.displayName || 'Verified Traveller',
      rating,
      comment,
      isDemoData: false,
      createdAt: new Date().toISOString(),
    };
    if (canWriteFirestore) {
      await createReviewInFirestore(newReview);
    }
    setReviews((prev) => [newReview, ...prev]);
    notify('Review posted.');
  };

  // --- ADMIN PORTAL HANDLERS ---
  const handleSeedFirestore = async () => {
    if (!canWriteAdminFirestore) return;
    await seedDemoCatalogToFirestore();
    setIsFirestoreSynced(true);
    await appendAdminLog('Seeded Catalog', 'config', 'global', 'Seeded initial Bengaluru catalog');
    await hydrateAdminData();
    notify('Catalog seeded to Firestore.');
  };

  const handleAdminUpdateUserStatus = async (uid: string, accountStatus: AccountStatus) => {
    if (canWriteAdminFirestore) {
      await adminUpdateUserAccountStatus(uid, accountStatus);
    }
    setAllUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, accountStatus } : u)));
    await appendAdminLog(
      `Account ${accountStatus}`,
      'traveller',
      uid,
      `Set traveller account status to ${accountStatus}`,
    );
    notify(`Account status set to ${accountStatus}.`);
  };

  const handleAdminUpdateAgencyVerification = async (
    agencyId: string,
    status: AgencyVerificationStatus,
    contactVerified: boolean,
  ) => {
    if (canWriteAdminFirestore) {
      await adminUpdateAgencyVerification(agencyId, status, contactVerified);
    }
    setAgencies((prev) =>
      prev.map((a) =>
        a.id === agencyId ? { ...a, verificationStatus: status, contactVerified } : a,
      ),
    );
    await appendAdminLog(
      `Operator ${status}`,
      'operator',
      agencyId,
      `Set agency verification status to ${status} (contactVerified=${contactVerified})`,
    );
    notify(`Operator verification updated to ${status}.`);
  };

  const handleAdminUpdateTripApproval = async (
    tripId: string,
    approvalStatus: TripApprovalStatus,
  ) => {
    if (canWriteAdminFirestore) {
      await adminUpdateTripApproval(tripId, approvalStatus);
    }
    setTrips((prev) => prev.map((t) => (t.id === tripId ? { ...t, approvalStatus } : t)));
    await appendAdminLog(
      `Trip ${approvalStatus}`,
      'trip',
      tripId,
      `Set trip moderation status to ${approvalStatus}`,
    );
    notify(`Trip moderation updated to ${approvalStatus}.`);
  };

  const handleAdminUpdateTripOpStatus = async (
    tripId: string,
    tripStatus: TripOperationalStatus,
  ) => {
    if (canWriteAdminFirestore) {
      await adminUpdateTripOperationalStatus(tripId, tripStatus);
    }
    setTrips((prev) => prev.map((t) => (t.id === tripId ? { ...t, tripStatus } : t)));
    await appendAdminLog(
      `Trip Status ${tripStatus}`,
      'trip',
      tripId,
      `Updated trip operational status to ${tripStatus}`,
    );
    notify(`Trip status updated to ${tripStatus}.`);
  };

  const handleAdminUpdateBookingStatus = async (
    bookingId: string,
    bookingStatus: BookingStatus,
    refundStatus: RefundStatus,
    paymentStatus: PaymentStatus,
  ) => {
    if (canWriteAdminFirestore) {
      await adminUpdateBookingStatus(bookingId, bookingStatus, refundStatus, paymentStatus);
    }
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              bookingStatus,
              refundStatus,
              paymentStatus,
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    await appendAdminLog(
      `Booking ${bookingStatus}`,
      'booking',
      bookingId,
      `Updated booking=${bookingStatus}, refund=${refundStatus}, payment=${paymentStatus}`,
    );
    notify(`Booking updated to ${bookingStatus}.`);
  };

  const handleAdminSavePlatformConfig = async (nextConfig: PlatformConfig) => {
    if (canWriteAdminFirestore) {
      await savePlatformConfigInFirestore(nextConfig);
    }
    setConfig(nextConfig);
    await appendAdminLog(
      'Platform Config Updated',
      'config',
      'global',
      `Commission ${nextConfig.commissionPercent}%, Fee ${nextConfig.paymentFeePercent}%`,
    );
    notify('Platform settings saved.');
  };

  const handleAdminUpdateSosStatus = async (sosId: string, status: SosStatus, note: string) => {
    if (canWriteAdminFirestore) {
      await updateDoc(doc(db, 'sos_requests', sosId), {
        status,
        updatedAt: serverTimestamp(),
      });
    }
    setSosRequests((prev) => prev.map((s) => (s.id === sosId ? { ...s, status } : s)));
    const elog: EmergencyActionLog = {
      id: generateSafeId('elog'),
      sosId,
      actorUid: adminUser?.uid || 'admin',
      actorEmail: adminUser?.email || 'admin',
      action: `SOS marked ${status}`,
      note,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [elog, ...prev]);
    if (canWriteAdminFirestore) {
      await logEmergencyActionInFirestore(elog);
    }
    await appendAdminLog(`SOS ${status}`, 'sos', sosId, note);
    notify(`SOS updated to ${status}.`);
  };

  const handleAdminUpdateSupportTicket = async (
    ticketId: string,
    status: SupportTicket['status'],
    resolutionNote: string,
  ) => {
    if (canWriteAdminFirestore) {
      await adminUpdateSupportTicket(ticketId, status, resolutionNote);
    }
    setSupportTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status, resolutionNote, updatedAt: new Date().toISOString() }
          : t,
      ),
    );
    await appendAdminLog(
      `Ticket ${status}`,
      'complaint',
      ticketId,
      resolutionNote || `Updated complaint status to ${status}`,
    );
    notify(`Support ticket updated to ${status}.`);
  };

  // --- PRIVATE /management-portal/ ROUTE ---
  if (isPortalRoute) {
    if (adminPortalStatus === 'authorized' && adminUser) {
      return (
        <>
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-5 right-5 z-50 bg-[#10291F] text-[#F6F0E4] text-xs font-medium px-4 py-3 rounded-xl shadow-2xl border border-[#D4AF37]/40 max-w-sm"
            >
              {toastMessage}
            </div>
          )}
          <AdminDashboard
            user={adminUser}
            users={allUsers}
            agencies={agencies}
            trips={trips}
            bookings={bookings}
            sosRequests={sosRequests}
            auditLogs={auditLogs}
            supportTickets={supportTickets}
            adminLogs={adminLogs}
            config={config}
            isFirestoreSynced={isFirestoreSynced}
            refreshingData={adminRefreshing}
            onRefreshData={hydrateAdminData}
            onSeedFirestore={handleSeedFirestore}
            onUpdateUserAccountStatus={handleAdminUpdateUserStatus}
            onFetchAgencyCompliance={fetchAgencyPrivateCompliance}
            onUpdateAgencyVerification={handleAdminUpdateAgencyVerification}
            onUpdateTripApproval={handleAdminUpdateTripApproval}
            onUpdateTripOperationalStatus={handleAdminUpdateTripOpStatus}
            onUpdateBookingStatus={handleAdminUpdateBookingStatus}
            onSavePlatformConfig={handleAdminSavePlatformConfig}
            onUpdateSosStatus={handleAdminUpdateSosStatus}
            onUpdateSupportTicket={handleAdminUpdateSupportTicket}
            onLogout={() => void handleSignOut()}
          />
        </>
      );
    }

    return (
      <AdminLoginPortal
        status={adminPortalStatus === 'authorized' ? 'verifying' : adminPortalStatus}
        authLoading={authLoading}
        authError={authError}
        currentEmail={fbSession?.email || user?.email || null}
        onAdminEmailLogin={handleAdminEmailLogin}
        onAdminGoogleLogin={handleAdminGoogleLogin}
        onSignOut={() => void handleSignOut()}
        onReturnHome={() => navigateToPath('/')}
      />
    );
  }

  // --- PUBLIC WEBSITE (STRICTLY TRAVELLER & OPERATOR ONLY) ---
  const publicUser = user && user.role !== 'admin' ? user : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0A1D15] text-[#F6F0E4]">
      {/* Top Bar with TravelHub Homepage Action & Live Location Place Name */}
      <LiveLocationBar
        location={liveLocation}
        showBrand={!publicUser}
        onGoHome={handleGoHome}
        onRefreshLocation={handleRefreshLocation}
      />

      {publicUser && (
        <HeaderNav
          activeView={activeView}
          onNavigate={handleNavigate}
          onGoHome={handleGoHome}
          user={publicUser}
          authLoading={authLoading}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#10291F] text-[#F6F0E4] text-xs font-medium px-4 py-3 rounded-xl shadow-2xl border border-[#D4AF37]/40 max-w-sm"
        >
          {toastMessage}
        </div>
      )}

      <main className="flex-1">
        {!publicUser ? (
          <LoginPortal
            authLoading={authLoading}
            authError={authError}
            onEmailAuth={handlePublicEmailAuth}
            onGoogleSignIn={handlePublicGoogleLogin}
          />
        ) : (
          <>
            {publicUser.role === 'traveller' &&
              (activeView === 'explore' || activeView === 'destinations') && (
                <ExploreView
                  mode={activeView}
                  trips={trips}
                  destinations={SEED_DESTINATIONS}
                  agencies={agencies}
                  filters={filters}
                  wishlistIds={wishlistIds}
                  onChangeFilters={(next) => setFilters((prev) => ({ ...prev, ...next }))}
                  onResetFilters={() => setFilters(INITIAL_FILTERS)}
                  onSelectDestination={(dest) => setSelectedDestination(dest)}
                  onSelectTrip={(t) => setSelectedTrip(t)}
                  onBookTrip={(t) => setBookingTrip(t)}
                  onToggleWishlist={handleToggleWishlist}
                />
              )}

            {publicUser.role === 'traveller' && activeView === 'mytrips' && (
              <MyTripsView
                user={publicUser}
                bookings={bookings}
                trips={trips}
                agencies={agencies}
                wishlistIds={wishlistIds}
                sosRequests={sosRequests}
                supportTickets={supportTickets}
                config={config}
                onSelectTrip={(t) => setSelectedTrip(t)}
                onCancelBooking={handleCancelBooking}
                onRecordSos={handleRecordSos}
                onLogSosContactAction={handleLogSosContactAction}
                onCreateSupportTicket={handleCreateSupportTicket}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {publicUser.role === 'traveller' && activeView === 'dashboard' && (
              <UserDashboard
                user={publicUser}
                bookings={bookings}
                trips={trips}
                wishlistIds={wishlistIds}
                supportTickets={supportTickets}
                onNavigate={handleNavigate}
                onSelectTrip={(t) => setSelectedTrip(t)}
                onSaveProfile={handleSaveUserProfile}
              />
            )}

            {publicUser.role === 'operator' && (
              <OperatorDashboard
                user={publicUser}
                agencies={agencies}
                trips={trips}
                bookings={bookings}
                destinations={SEED_DESTINATIONS}
                supportTickets={supportTickets}
                onSaveAgency={handleSaveAgency}
                onCreateTrip={handleCreateTrip}
                onUpdateTripStatus={handleUpdateTripStatus}
                onUpdateTripPricingSeats={handleUpdateTripPricingSeats}
                onCreateSupportTicket={handleCreateSupportTicket}
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-[#081610] border-t border-[#D4AF37]/20 py-8 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#C8C0AF]">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#F6F0E4] text-sm">TravelHub</p>
            <p>
              Departing Bengaluru · Multi-vendor travel discovery &amp; trip booking across Karnataka and South India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>TravelHub Support: {config.travelhubSupportNumber}</span>
            <span>Emergency Services: {config.emergencyServicesNumber}</span>
            {publicUser?.role === 'traveller' && (
              <button
                type="button"
                onClick={() => handleNavigate('mytrips')}
                className="underline text-[#DFBE58] hover:text-[#F2D980] cursor-pointer"
              >
                My Trips &amp; Support
              </button>
            )}
          </div>
        </div>
      </footer>

      {publicUser?.role === 'traveller' && selectedDestination && (
        <DestinationDetailModal
          destination={selectedDestination}
          trips={trips}
          agencies={agencies}
          onClose={() => setSelectedDestination(null)}
          onSelectTrip={(t) => setSelectedTrip(t)}
          onBookTrip={(t) => setBookingTrip(t)}
        />
      )}

      {publicUser?.role === 'traveller' && selectedTrip && (
        <TripDetailsModal
          trip={selectedTrip}
          agency={agencies.find((a) => a.id === selectedTrip.agencyId)}
          reviews={reviews}
          isWishlisted={wishlistIds.includes(selectedTrip.id)}
          onClose={() => setSelectedTrip(null)}
          onBook={(t) => {
            setSelectedTrip(null);
            setBookingTrip(t);
          }}
          onToggleWishlist={handleToggleWishlist}
          onAddReview={handleAddReview}
        />
      )}

      {publicUser?.role === 'traveller' && bookingTrip && (
        <BookingModal
          trip={bookingTrip}
          config={config}
          user={publicUser}
          onClose={() => setBookingTrip(null)}
          onDone={() => {
            setBookingTrip(null);
            handleNavigate('mytrips');
          }}
          onConfirmBooking={handleConfirmBooking}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TravelHubApp />
    </ErrorBoundary>
  );
}
