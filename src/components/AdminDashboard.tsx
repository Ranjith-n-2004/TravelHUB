import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Bus,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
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
  SosRequest,
  SosStatus,
  SupportTicket,
  Trip,
  TripApprovalStatus,
  TripOperationalStatus,
  UserProfile,
} from '../types/marketplace';
import {
  buildPlatformActivityFeed,
  computeAdminOverviewMetrics,
  computeAgencyRevenueSummary,
  deriveBusFleet,
  formatInr,
} from '../utils/marketplaceLogic';

type AdminSection =
  | 'overview'
  | 'travellers'
  | 'operators'
  | 'trips'
  | 'bookings'
  | 'activity'
  | 'support'
  | 'emergency';

interface AdminDashboardProps {
  user: UserProfile;
  users: UserProfile[];
  agencies: Agency[];
  trips: Trip[];
  bookings: Booking[];
  sosRequests: SosRequest[];
  auditLogs: EmergencyActionLog[];
  supportTickets: SupportTicket[];
  adminLogs: AdminActivityLog[];
  config: PlatformConfig;
  isFirestoreSynced: boolean;
  refreshingData?: boolean;
  onRefreshData: () => Promise<void>;
  onSeedFirestore: () => Promise<void>;
  onUpdateUserAccountStatus: (uid: string, status: AccountStatus) => Promise<void>;
  onFetchAgencyCompliance: (agencyId: string) => Promise<AgencyPrivateCompliance | null>;
  onUpdateAgencyVerification: (
    agencyId: string,
    status: AgencyVerificationStatus,
    contactVerified: boolean,
  ) => Promise<void>;
  onUpdateTripApproval: (tripId: string, status: TripApprovalStatus) => Promise<void>;
  onUpdateTripOperationalStatus: (tripId: string, status: TripOperationalStatus) => Promise<void>;
  onUpdateBookingStatus: (
    bookingId: string,
    bookingStatus: BookingStatus,
    refundStatus: RefundStatus,
    paymentStatus: PaymentStatus,
  ) => Promise<void>;
  onSavePlatformConfig: (config: PlatformConfig) => Promise<void>;
  onUpdateSosStatus: (sosId: string, status: SosStatus, note: string) => Promise<void>;
  onUpdateSupportTicket: (
    ticketId: string,
    status: SupportTicket['status'],
    resolutionNote: string,
  ) => Promise<void>;
  onLogout: () => void;
}

const SECTION_META: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'travellers', label: 'Traveller Management', icon: Users },
  { id: 'operators', label: 'Operator Management', icon: Briefcase },
  { id: 'trips', label: 'Bus & Trip Management', icon: Bus },
  { id: 'bookings', label: 'Booking Management', icon: CreditCard },
  { id: 'activity', label: 'Activity Monitoring', icon: Activity },
  { id: 'support', label: 'Support & Complaints', icon: MessageSquareWarning },
  { id: 'emergency', label: 'SOS & Safety Desk', icon: AlertTriangle },
];

export function AdminDashboard({
  user,
  users,
  agencies,
  trips,
  bookings,
  sosRequests,
  auditLogs,
  supportTickets,
  adminLogs,
  config,
  isFirestoreSynced,
  refreshingData = false,
  onRefreshData,
  onSeedFirestore,
  onUpdateUserAccountStatus,
  onFetchAgencyCompliance,
  onUpdateAgencyVerification,
  onUpdateTripApproval,
  onUpdateTripOperationalStatus,
  onUpdateBookingStatus,
  onSavePlatformConfig,
  onUpdateSosStatus,
  onUpdateSupportTicket,
  onLogout,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Settings form state
  const [supportPhone, setSupportPhone] = useState(config.travelhubSupportNumber);
  const [emergencyPhone, setEmergencyPhone] = useState(config.emergencyServicesNumber);
  const [commissionPct, setCommissionPct] = useState(config.commissionPercent);
  const [paymentFeePct, setPaymentFeePct] = useState(config.paymentFeePercent);
  const [configMsg, setConfigMsg] = useState('');
  const [seedMsg, setSeedMsg] = useState('');

  // Travellers section state
  const [travellerSearch, setTravellerSearch] = useState('');
  const [travellerStatusFilter, setTravellerStatusFilter] = useState<'All' | AccountStatus>('All');
  const [selectedTravellerUid, setSelectedTravellerUid] = useState<string | null>(null);

  // Operators section state
  const [operatorSearch, setOperatorSearch] = useState('');
  const [operatorStatusFilter, setOperatorStatusFilter] = useState<'All' | AgencyVerificationStatus>('All');
  const [selectedAgencyId, setSelectedAgencyId] = useState<string | null>(null);
  const [complianceDetails, setComplianceDetails] = useState<AgencyPrivateCompliance | null>(null);
  const [complianceLoading, setComplianceLoading] = useState(false);

  // Bus & Trip section state
  const [tripSubView, setTripSubView] = useState<'trips' | 'buses'>('trips');
  const [tripSearch, setTripSearch] = useState('');
  const [tripOpFilter, setTripOpFilter] = useState<'All' | TripOperationalStatus>('All');

  // Booking section state
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'All' | BookingStatus>('All');

  // Activity section state
  const [activityFilter, setActivityFilter] = useState<
    'all' | 'registrations' | 'trips' | 'bookings' | 'sos' | 'admin'
  >('all');

  // Support section state
  const [supportRoleFilter, setSupportRoleFilter] = useState<'all' | 'traveller' | 'operator'>('all');
  const [supportStatusFilter, setSupportStatusFilter] = useState<'All' | SupportTicket['status']>('All');
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setSupportPhone(config.travelhubSupportNumber);
    setEmergencyPhone(config.emergencyServicesNumber);
    setCommissionPct(config.commissionPercent);
    setPaymentFeePct(config.paymentFeePercent);
  }, [
    config.travelhubSupportNumber,
    config.emergencyServicesNumber,
    config.commissionPercent,
    config.paymentFeePercent,
  ]);

  const metrics = useMemo(
    () =>
      computeAdminOverviewMetrics({
        users,
        agencies,
        trips,
        bookings,
        supportTickets,
        sosRequests,
      }),
    [users, agencies, trips, bookings, supportTickets, sosRequests],
  );

  const busFleet = useMemo(() => deriveBusFleet(trips), [trips]);

  const activityFeed = useMemo(
    () =>
      buildPlatformActivityFeed({
        users,
        agencies,
        trips,
        bookings,
        sosRequests,
        adminLogs,
      }),
    [users, agencies, trips, bookings, sosRequests, adminLogs],
  );

  // Filtered Travellers
  const registeredTravellers = useMemo(() => {
    const q = travellerSearch.trim().toLowerCase();
    return users
      .filter((u) => u.role === 'traveller')
      .filter((u) => {
        const status = u.accountStatus || 'Active';
        if (travellerStatusFilter !== 'All' && status !== travellerStatusFilter) return false;
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q)
        );
      });
  }, [users, travellerSearch, travellerStatusFilter]);

  const inspectedTraveller = users.find((u) => u.uid === selectedTravellerUid) || null;
  const inspectedTravellerBookings = inspectedTraveller
    ? bookings.filter(
        (b) =>
          b.travellerUid === inspectedTraveller.uid ||
          (inspectedTraveller.email && b.travellerEmail === inspectedTraveller.email),
      )
    : [];

  // Filtered Operators
  const filteredAgencies = useMemo(() => {
    const q = operatorSearch.trim().toLowerCase();
    return agencies.filter((ag) => {
      if (operatorStatusFilter !== 'All' && ag.verificationStatus !== operatorStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ag.businessName.toLowerCase().includes(q) ||
        ag.ownerName.toLowerCase().includes(q) ||
        ag.city.toLowerCase().includes(q) ||
        ag.officialPhone.toLowerCase().includes(q)
      );
    });
  }, [agencies, operatorSearch, operatorStatusFilter]);

  const inspectedAgency = agencies.find((a) => a.id === selectedAgencyId) || null;
  const inspectedAgencyOwner = inspectedAgency
    ? users.find((u) => u.uid === inspectedAgency.ownerUid || u.agencyId === inspectedAgency.id)
    : undefined;
  const inspectedAgencyTrips = inspectedAgency
    ? trips.filter((t) => t.agencyId === inspectedAgency.id)
    : [];
  const inspectedAgencyRev = inspectedAgency
    ? computeAgencyRevenueSummary(bookings, inspectedAgency.id)
    : null;

  const handleInspectAgency = async (agencyId: string) => {
    setSelectedAgencyId(agencyId);
    setComplianceDetails(null);
    setComplianceLoading(true);
    try {
      const comp = await onFetchAgencyCompliance(agencyId);
      setComplianceDetails(comp);
    } finally {
      setComplianceLoading(false);
    }
  };

  // Filtered Trips & Buses
  const filteredTrips = useMemo(() => {
    const q = tripSearch.trim().toLowerCase();
    return trips.filter((t) => {
      if (tripOpFilter !== 'All' && t.tripStatus !== tripOpFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.destinationName.toLowerCase().includes(q) ||
        t.agencyName.toLowerCase().includes(q) ||
        t.busInfo.toLowerCase().includes(q)
      );
    });
  }, [trips, tripSearch, tripOpFilter]);

  const filteredBuses = useMemo(() => {
    const q = tripSearch.trim().toLowerCase();
    return busFleet.filter((b) => {
      if (tripOpFilter !== 'All' && b.tripStatus !== tripOpFilter) return false;
      if (!q) return true;
      return (
        b.busInfo.toLowerCase().includes(q) ||
        b.agencyName.toLowerCase().includes(q) ||
        b.route.toLowerCase().includes(q) ||
        b.tripTitle.toLowerCase().includes(q)
      );
    });
  }, [busFleet, tripSearch, tripOpFilter]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.bookingStatus !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.travellerName.toLowerCase().includes(q) ||
        b.travellerEmail.toLowerCase().includes(q) ||
        b.travellerPhone.toLowerCase().includes(q) ||
        b.tripTitle.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  // Filtered Activity Feed
  const filteredActivity = useMemo(() => {
    return activityFeed.filter((item) => {
      if (activityFilter === 'all') return true;
      if (activityFilter === 'registrations') {
        return item.kind === 'traveller_signup' || item.kind === 'operator_signup';
      }
      if (activityFilter === 'trips') return item.kind === 'trip_listing';
      if (activityFilter === 'bookings') {
        return item.kind === 'booking' || item.kind === 'cancellation';
      }
      if (activityFilter === 'sos') return item.kind === 'sos';
      return item.kind === 'admin_action';
    });
  }, [activityFeed, activityFilter]);

  // Filtered Support Tickets
  const filteredTickets = useMemo(() => {
    return supportTickets.filter((t) => {
      const role = t.reporterRole || 'traveller';
      if (supportRoleFilter !== 'all' && role !== supportRoleFilter) return false;
      if (supportStatusFilter !== 'All' && t.status !== supportStatusFilter) return false;
      return true;
    });
  }, [supportTickets, supportRoleFilter, supportStatusFilter]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSavePlatformConfig({
      id: 'global',
      travelhubSupportNumber: supportPhone.trim(),
      emergencyServicesNumber: emergencyPhone.trim(),
      commissionPercent: Number(commissionPct),
      paymentFeePercent: Number(paymentFeePct),
      updatedAt: new Date().toISOString(),
    });
    setConfigMsg('Platform revenue & emergency settings saved.');
  };

  const activeSectionMeta = SECTION_META.find((s) => s.id === section) || SECTION_META[0];
  const totalTripsCount = Math.max(1, trips.length);
  const revenueBase = Math.max(1, metrics.grossRevenue + metrics.refundedAmount);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex">
      {/* Desktop Sidebar (260px) & Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1120] border-r border-white/10 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-white leading-tight">TravelHub</p>
              <p className="text-[11px] font-medium text-cyan-300 leading-tight">Admin Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SECTION_META.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            let countLabel = '';
            if (item.id === 'support' && metrics.openComplaints > 0) {
              countLabel = String(metrics.openComplaints);
            } else if (item.id === 'emergency' && metrics.activeSos > 0) {
              countLabel = String(metrics.activeSos);
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {countLabel && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 tabular-nums">
                    {countLabel}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Admin Profile & Secure Logout */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-[#090D16]/60">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-white truncate">{user.displayName}</p>
            <p className="text-[11px] font-mono text-slate-400 truncate">{user.email}</p>
            <p className="text-[11px] text-emerald-300">Verified Administrator</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Secure Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#090D16]/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#111827] border border-white/10 text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-slate-400 truncate">
                Management Portal / {activeSectionMeta.label}
              </p>
              <h1 className="font-display text-lg font-bold text-white truncate">
                {activeSectionMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={refreshingData}
              onClick={() => void onRefreshData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingData ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{refreshingData ? 'Syncing...' : 'Refresh DB'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-xs font-semibold text-rose-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* 1. DASHBOARD OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {!isFirestoreSynced && (
                <div className="p-4 bg-[#111827] border border-cyan-500/30 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-cyan-300">Firestore Initial Seed Available</p>
                    <p className="text-xs text-slate-300">
                      Publish the initial Bengaluru agencies, trips, and platform configuration into Cloud Firestore.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {seedMsg && <span className="text-xs font-semibold text-emerald-300">{seedMsg}</span>}
                    <button
                      type="button"
                      onClick={async () => {
                        await onSeedFirestore();
                        setSeedMsg('Catalog seeded to Firestore.');
                      }}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Seed Catalog to Firestore
                    </button>
                  </div>
                </div>
              )}

              {/* 8 Core KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Registered Travellers</p>
                  <p className="font-display text-2xl font-bold text-white tabular-nums">
                    {metrics.totalTravellers}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Registered Operators</p>
                  <p className="font-display text-2xl font-bold text-amber-300 tabular-nums">
                    {metrics.totalOperators}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Registered Buses</p>
                  <p className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
                    {metrics.totalRegisteredBuses}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Total Bookings</p>
                  <p className="font-display text-2xl font-bold text-white tabular-nums">
                    {metrics.totalBookings}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Active Trips</p>
                  <p className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                    {metrics.activeTrips}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Completed Trips</p>
                  <p className="font-display text-2xl font-bold text-slate-200 tabular-nums">
                    {metrics.completedTrips}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Cancelled Bookings</p>
                  <p className="font-display text-2xl font-bold text-rose-300 tabular-nums">
                    {metrics.cancelledBookings}
                  </p>
                </div>
                <div className="p-4 bg-[#111827] border border-white/10 rounded-xl space-y-1">
                  <p className="text-xs text-slate-400">Gross Revenue</p>
                  <p className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                    {formatInr(metrics.grossRevenue)}
                  </p>
                </div>
              </div>

              {/* Revenue & Operational Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 p-6 bg-[#111827] border border-white/10 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                      Revenue Overview
                    </h2>
                    <span className="text-xs font-mono text-slate-400">Live Firestore Split</span>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      {
                        label: 'Net Agency Payouts',
                        amount: metrics.netAgencyPayouts,
                        barClass: 'bg-emerald-400',
                      },
                      {
                        label: 'Platform Commission',
                        amount: metrics.platformCommission,
                        barClass: 'bg-cyan-400',
                      },
                      {
                        label: 'Refunded Amount',
                        amount: metrics.refundedAmount,
                        barClass: 'bg-rose-400',
                      },
                    ].map((row) => {
                      const pct = Math.min(100, Math.round((row.amount / revenueBase) * 100));
                      return (
                        <div key={row.label} className="space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-300">{row.label}</span>
                            <span className="font-mono font-bold text-white tabular-nums">
                              {formatInr(row.amount)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#090D16] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-6 p-6 bg-[#111827] border border-white/10 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white">
                      Fleet &amp; Trip Lifecycle Distribution
                    </h2>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {trips.length} Total Trips
                    </span>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      {
                        label: 'Ongoing (Started)',
                        count: trips.filter((t) => t.tripStatus === 'Started').length,
                        barClass: 'bg-teal-400',
                      },
                      {
                        label: 'Upcoming',
                        count: trips.filter((t) => t.tripStatus === 'Upcoming').length,
                        barClass: 'bg-amber-400',
                      },
                      {
                        label: 'Completed',
                        count: trips.filter((t) => t.tripStatus === 'Completed').length,
                        barClass: 'bg-sky-400',
                      },
                      {
                        label: 'Cancelled',
                        count: trips.filter((t) => t.tripStatus === 'Cancelled').length,
                        barClass: 'bg-rose-400',
                      },
                    ].map((row) => {
                      const pct = Math.min(100, Math.round((row.count / totalTripsCount) * 100));
                      return (
                        <div key={row.label} className="space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-300">{row.label}</span>
                            <span className="font-mono font-bold text-white tabular-nums">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#090D16] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Activity + Platform Configuration */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveConfig}
                  className="lg:col-span-6 bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-white">
                    Platform Commission &amp; Global Contacts
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="adm-comm" className="block text-xs font-semibold text-slate-300 mb-1">
                        Platform Commission (%)
                      </label>
                      <input
                        id="adm-comm"
                        type="number"
                        min={0}
                        max={40}
                        step={0.5}
                        value={commissionPct}
                        onChange={(e) => setCommissionPct(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-[#090D16] text-white border border-white/15 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-fee" className="block text-xs font-semibold text-slate-300 mb-1">
                        Payment Gateway Fee (%)
                      </label>
                      <input
                        id="adm-fee"
                        type="number"
                        min={0}
                        max={10}
                        step={0.5}
                        value={paymentFeePct}
                        onChange={(e) => setPaymentFeePct(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-[#090D16] text-white border border-white/15 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-sup" className="block text-xs font-semibold text-slate-300 mb-1">
                        Customer Support Number
                      </label>
                      <input
                        id="adm-sup"
                        type="text"
                        value={supportPhone}
                        onChange={(e) => setSupportPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#090D16] text-white border border-white/15 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-emg" className="block text-xs font-semibold text-slate-300 mb-1">
                        Emergency Services Number
                      </label>
                      <input
                        id="adm-emg"
                        type="text"
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#090D16] text-white border border-white/15 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  {configMsg && <p className="text-xs font-semibold text-emerald-300">{configMsg}</p>}
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Save Platform Settings
                  </button>
                </form>

                <div className="lg:col-span-6 bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white">Recent Activity</h2>
                    <button
                      type="button"
                      onClick={() => setSection('activity')}
                      className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
                    >
                      View all logs
                    </button>
                  </div>
                  <div className="divide-y divide-white/10">
                    {activityFeed.slice(0, 5).map((item) => (
                      <div key={item.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{item.title}</p>
                          <p className="text-slate-400 truncate">{item.subtitle}</p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. TRAVELLER MANAGEMENT */}
          {section === 'travellers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4">
                <input
                  type="search"
                  value={travellerSearch}
                  onChange={(e) => setTravellerSearch(e.target.value)}
                  placeholder="Search travellers by name, email, or phone..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-[#090D16] text-white border border-white/15 rounded-lg"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Active', 'Suspended', 'Deactivated'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTravellerStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        travellerStatusFilter === st
                          ? 'bg-cyan-400 text-slate-950 font-bold'
                          : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-[#111827] border border-white/10 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-semibold text-slate-400">
                        <th className="py-3 px-4">Traveller</th>
                        <th className="py-3 px-4">Phone</th>
                        <th className="py-3 px-4">Account Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {registeredTravellers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            No matching traveller records found in Firestore.
                          </td>
                        </tr>
                      ) : (
                        registeredTravellers.map((tr) => {
                          const status = tr.accountStatus || 'Active';
                          return (
                            <tr key={tr.uid} className="hover:bg-white/5">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-white">{tr.displayName}</p>
                                <p className="font-mono text-slate-400">{tr.email}</p>
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-300">
                                {tr.phone || 'Not provided'}
                              </td>
                              <td className="py-3 px-4 font-semibold">
                                <span
                                  className={
                                    status === 'Active'
                                      ? 'text-emerald-300'
                                      : status === 'Suspended'
                                        ? 'text-amber-300'
                                        : 'text-rose-300'
                                  }
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTravellerUid(tr.uid)}
                                  className="px-2.5 py-1 rounded bg-slate-800 border border-white/15 text-white hover:bg-slate-700 cursor-pointer"
                                >
                                  Profile
                                </button>
                                {status !== 'Active' && (
                                  <button
                                    type="button"
                                    onClick={() => void onUpdateUserAccountStatus(tr.uid, 'Active')}
                                    className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-pointer"
                                  >
                                    Activate
                                  </button>
                                )}
                                {status !== 'Suspended' && (
                                  <button
                                    type="button"
                                    onClick={() => void onUpdateUserAccountStatus(tr.uid, 'Suspended')}
                                    className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 cursor-pointer"
                                  >
                                    Suspend
                                  </button>
                                )}
                                {status !== 'Deactivated' && (
                                  <button
                                    type="button"
                                    onClick={() => void onUpdateUserAccountStatus(tr.uid, 'Deactivated')}
                                    className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 cursor-pointer"
                                  >
                                    Deactivate
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="lg:col-span-4 bg-[#111827] border border-white/10 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display text-sm font-bold text-white">
                    Traveller Profile &amp; Booking History
                  </h2>
                  {!inspectedTraveller ? (
                    <p className="text-xs text-slate-400">
                      Select "Profile" on any traveller row to inspect contact details, emergency contact, and booking history.
                    </p>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="p-3.5 bg-[#090D16] border border-white/10 rounded-xl space-y-1">
                        <p className="font-bold text-white text-sm">{inspectedTraveller.displayName}</p>
                        <p className="font-mono text-slate-300">{inspectedTraveller.email}</p>
                        <p className="text-slate-400">Phone: {inspectedTraveller.phone || '—'}</p>
                        <p className="text-slate-400">
                          Emergency Contact: {inspectedTraveller.emergencyContactName || '—'}{' '}
                          {inspectedTraveller.emergencyContactPhone
                            ? `(${inspectedTraveller.emergencyContactPhone})`
                            : ''}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <p className="font-semibold text-slate-300">
                          Booking History ({inspectedTravellerBookings.length})
                        </p>
                        {inspectedTravellerBookings.length === 0 ? (
                          <p className="text-slate-400">No bookings recorded for this traveller.</p>
                        ) : (
                          inspectedTravellerBookings.map((b) => (
                            <div
                              key={b.id}
                              className="p-3 bg-[#090D16] border border-white/10 rounded-xl space-y-1"
                            >
                              <div className="flex justify-between font-mono">
                                <span className="text-cyan-300">{b.bookingCode}</span>
                                <span className="text-amber-300">{b.bookingStatus}</span>
                              </div>
                              <p className="font-semibold text-white">{b.tripTitle}</p>
                              <p className="text-slate-400 tabular-nums">
                                {b.departureDate} · {b.seatCount} seat(s) · {formatInr(b.grossAmount)}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. OPERATOR MANAGEMENT */}
          {section === 'operators' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4">
                <input
                  type="search"
                  value={operatorSearch}
                  onChange={(e) => setOperatorSearch(e.target.value)}
                  placeholder="Search agencies by name, owner, city, or phone..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-[#090D16] text-white border border-white/15 rounded-lg"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Pending', 'Approved', 'DocsRequested', 'Rejected', 'Suspended'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOperatorStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          operatorStatusFilter === st
                            ? 'bg-cyan-400 text-slate-950 font-bold'
                            : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  {filteredAgencies.map((ag) => (
                    <div
                      key={ag.id}
                      className="p-5 bg-[#111827] border border-white/10 rounded-2xl space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-xs text-slate-400">
                            {ag.city} · Verification:{' '}
                            <strong
                              className={
                                ag.verificationStatus === 'Approved'
                                  ? 'text-emerald-300'
                                  : ag.verificationStatus === 'Suspended' || ag.verificationStatus === 'Rejected'
                                    ? 'text-rose-300'
                                    : 'text-amber-300'
                              }
                            >
                              {ag.verificationStatus}
                            </strong>{' '}
                            · {ag.contactVerified ? 'Contact Verified' : 'Unverified Contact'}
                          </p>
                          <h2 className="font-display text-base font-bold text-white">{ag.businessName}</h2>
                          <p className="text-xs text-slate-300 font-mono tabular-nums">
                            Owner: {ag.ownerName} · Official: {ag.officialPhone} · Helpline:{' '}
                            {ag.helplineNumber || 'Fallback'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleInspectAgency(ag.id)}
                          className="px-3 py-1.5 text-xs font-semibold bg-[#090D16] border border-white/15 text-cyan-300 rounded-lg hover:bg-slate-800 cursor-pointer"
                        >
                          Inspect Profile &amp; Trips
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {ag.verificationStatus !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateAgencyVerification(ag.id, 'Approved', true)}
                            className="px-3 py-1.5 text-xs font-bold bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 rounded-lg cursor-pointer"
                          >
                            {ag.verificationStatus === 'Suspended' ? 'Reactivate' : 'Approve'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onUpdateAgencyVerification(ag.id, 'DocsRequested', false)}
                          className="px-3 py-1.5 text-xs font-semibold bg-slate-800 border border-white/15 text-white rounded-lg hover:bg-slate-700 cursor-pointer"
                        >
                          Request Docs
                        </button>
                        <button
                          type="button"
                          onClick={() => void onUpdateAgencyVerification(ag.id, 'Rejected', false)}
                          className="px-3 py-1.5 text-xs font-semibold border border-amber-500/40 text-amber-300 rounded-lg hover:bg-amber-950/40 cursor-pointer"
                        >
                          Reject
                        </button>
                        {ag.verificationStatus !== 'Suspended' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateAgencyVerification(ag.id, 'Suspended', false)}
                            className="px-3 py-1.5 text-xs font-semibold border border-rose-500/40 text-rose-300 rounded-lg hover:bg-rose-950/50 cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-5 bg-[#111827] border border-white/10 rounded-2xl p-5 space-y-4 h-fit">
                  <h2 className="font-display text-sm font-bold text-white">
                    Operator Profile, Compliance &amp; Trip History
                  </h2>
                  {!inspectedAgency ? (
                    <p className="text-xs text-slate-400">
                      Click "Inspect Profile &amp; Trips" on an agency to view private compliance documents, operator account info, and trip history.
                    </p>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="p-3.5 bg-[#090D16] border border-white/10 rounded-xl space-y-1">
                        <p className="font-bold text-white text-sm">{inspectedAgency.businessName}</p>
                        <p className="text-slate-300">
                          Representative: {inspectedAgency.ownerName}
                          {inspectedAgencyOwner ? ` (${inspectedAgencyOwner.email})` : ''}
                        </p>
                        <p className="font-mono text-slate-400">
                          WhatsApp: {inspectedAgency.whatsappNumber} · Emergency: {inspectedAgency.emergencyPhone}
                        </p>
                        <p className="text-slate-400">Hours: {inspectedAgency.operatingHours}</p>
                      </div>

                      {inspectedAgencyRev && (
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-3 bg-[#090D16] border border-white/10 rounded-xl">
                            <p className="text-slate-400">Agency Bookings</p>
                            <p className="font-mono font-bold text-white text-sm tabular-nums">
                              {inspectedAgencyRev.totalBookings}
                            </p>
                          </div>
                          <div className="p-3 bg-[#090D16] border border-white/10 rounded-xl">
                            <p className="text-slate-400">Gross Volume</p>
                            <p className="font-mono font-bold text-emerald-300 text-sm tabular-nums">
                              {formatInr(inspectedAgencyRev.grossBookingValue)}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="p-3.5 bg-[#090D16] border border-white/10 rounded-xl space-y-1">
                        <p className="font-semibold text-cyan-300">Compliance Filing</p>
                        {complianceLoading ? (
                          <p className="text-slate-400">Loading private compliance record...</p>
                        ) : complianceDetails ? (
                          <>
                            <p className="text-slate-300">Email: {complianceDetails.businessEmail}</p>
                            <p className="text-slate-300">Reg No: {complianceDetails.registrationNumber}</p>
                            <p className="text-slate-400">Address: {complianceDetails.businessAddress}</p>
                            <p className="text-slate-400">Docs: {complianceDetails.documentSummary}</p>
                          </>
                        ) : (
                          <p className="text-slate-400">No private compliance record stored yet.</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className="font-semibold text-slate-300">
                          Operator Trips ({inspectedAgencyTrips.length})
                        </p>
                        {inspectedAgencyTrips.map((t) => (
                          <div key={t.id} className="p-3 bg-[#090D16] border border-white/10 rounded-xl space-y-0.5">
                            <p className="font-semibold text-white">{t.title}</p>
                            <p className="font-mono text-slate-400 tabular-nums">
                              {t.departureDate} · {formatInr(t.pricePerPerson)} · {t.tripStatus} ({t.approvalStatus})
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. BUS AND TRIP MANAGEMENT */}
          {section === 'trips' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4">
                <div className="flex gap-1.5 bg-[#090D16] p-1 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setTripSubView('trips')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      tripSubView === 'trips'
                        ? 'bg-cyan-400 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Trips ({filteredTrips.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripSubView('buses')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      tripSubView === 'buses'
                        ? 'bg-cyan-400 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Registered Buses ({filteredBuses.length})
                  </button>
                </div>

                <input
                  type="search"
                  value={tripSearch}
                  onChange={(e) => setTripSearch(e.target.value)}
                  placeholder="Search trip, destination, agency, or bus..."
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-[#090D16] text-white border border-white/15 rounded-lg"
                />

                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Upcoming', 'Started', 'Completed', 'Cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTripOpFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        tripOpFilter === st
                          ? 'bg-cyan-400 text-slate-950 font-bold'
                          : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {tripSubView === 'buses' ? (
                <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-semibold text-slate-400">
                        <th className="py-3 px-4">Coach / Bus Details</th>
                        <th className="py-3 px-4">Operator</th>
                        <th className="py-3 px-4">Route</th>
                        <th className="py-3 px-4">Schedule</th>
                        <th className="py-3 px-4 text-right">Seats</th>
                        <th className="py-3 px-4">Trip Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {filteredBuses.map((b) => (
                        <tr key={b.key} className="hover:bg-white/5">
                          <td className="py-3 px-4 font-semibold text-white">{b.busInfo}</td>
                          <td className="py-3 px-4 text-slate-300">{b.agencyName}</td>
                          <td className="py-3 px-4 text-cyan-300">{b.route}</td>
                          <td className="py-3 px-4 font-mono text-slate-300 tabular-nums">
                            {b.departureDate} · {b.departureTime} → {b.returnTime}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-white">
                            {b.availableSeats} / {b.totalSeats}
                          </td>
                          <td className="py-3 px-4 font-semibold text-amber-300">{b.tripStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[920px]">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-semibold text-slate-400">
                        <th className="py-3 px-4">Trip &amp; Operator</th>
                        <th className="py-3 px-4">Source → Destination</th>
                        <th className="py-3 px-4">Timings</th>
                        <th className="py-3 px-4 text-right">Fare</th>
                        <th className="py-3 px-4">Moderation</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {filteredTrips.map((t) => (
                        <tr key={t.id} className="hover:bg-white/5">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white">{t.title}</p>
                            <p className="text-slate-400">{t.agencyName}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-200">
                            {t.departureCity} ({t.departureLocation}) → {t.destinationName}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-300 tabular-nums">
                            <div>Dep: {t.departureDate} {t.departureTime}</div>
                            <div>Arr: {t.returnDate} {t.returnTime}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-300 tabular-nums">
                            {formatInr(t.pricePerPerson)}
                          </td>
                          <td className="py-3 px-4 font-semibold text-cyan-300">{t.approvalStatus}</td>
                          <td className="py-3 px-4 font-semibold text-amber-300">{t.tripStatus}</td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => void onUpdateTripApproval(t.id, 'Approved')}
                              className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void onUpdateTripApproval(t.id, 'Removed')}
                              className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 cursor-pointer"
                            >
                              Remove
                            </button>
                            <select
                              aria-label={`Operational status for ${t.title}`}
                              value={t.tripStatus}
                              onChange={(e) =>
                                void onUpdateTripOperationalStatus(
                                  t.id,
                                  e.target.value as TripOperationalStatus,
                                )
                              }
                              className="px-2 py-1 rounded bg-[#090D16] border border-white/15 text-slate-200 text-xs"
                            >
                              <option value="Upcoming">Upcoming</option>
                              <option value="Started">Started</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 5. BOOKING MANAGEMENT */}
          {section === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4">
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search by booking ID, traveller name, email, or phone..."
                  className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-[#090D16] text-white border border-white/15 rounded-lg"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Confirmed', 'RefundRequested', 'Refunded', 'Cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookingStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        bookingStatusFilter === st
                          ? 'bg-cyan-400 text-slate-950 font-bold'
                          : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-semibold text-slate-400">
                      <th className="py-3 px-4">Booking ID</th>
                      <th className="py-3 px-4">Traveller Details</th>
                      <th className="py-3 px-4">Trip &amp; Seats</th>
                      <th className="py-3 px-4">Payment Info</th>
                      <th className="py-3 px-4">Status &amp; Cancellation</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No matching bookings found.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-white/5">
                          <td className="py-3 px-4 font-mono text-cyan-300">{b.bookingCode}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white">{b.travellerName}</p>
                            <p className="font-mono text-slate-400">
                              {b.travellerEmail} · {b.travellerPhone}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-white font-medium">{b.tripTitle}</p>
                            <p className="text-slate-400 tabular-nums">
                              {b.departureDate} · {b.seatCount} seat(s) · Pickup: {b.pickupPoint}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums">
                            <p className="text-emerald-300 font-bold">
                              {formatInr(b.grossAmount)} ({b.paymentStatus})
                            </p>
                            <p className="text-slate-400">Ref: {b.paymentRef}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-amber-300">{b.bookingStatus}</p>
                            {b.cancellationReason && (
                              <p className="text-rose-300 mt-0.5">{b.cancellationReason}</p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            {b.bookingStatus !== 'Refunded' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateBookingStatus(b.id, 'Refunded', 'Processed', 'Refunded')
                                }
                                className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-pointer"
                              >
                                Mark Refunded
                              </button>
                            )}
                            {b.bookingStatus === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateBookingStatus(b.id, 'Cancelled', 'None', b.paymentStatus)
                                }
                                className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. ACTIVITY MONITORING */}
          {section === 'activity' && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-1.5 bg-[#111827] border border-white/10 rounded-2xl p-3">
                {(
                  [
                    { id: 'all', label: 'All Activity' },
                    { id: 'registrations', label: 'Registrations' },
                    { id: 'trips', label: 'Trip Listings' },
                    { id: 'bookings', label: 'Bookings & Cancellations' },
                    { id: 'sos', label: 'SOS Events' },
                    { id: 'admin', label: 'Admin Audit Actions' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActivityFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      activityFilter === f.id
                        ? 'bg-cyan-400 text-slate-950 font-bold'
                        : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#111827] border border-white/10 rounded-2xl p-5 space-y-3">
                  <h2 className="font-display text-base font-bold text-white">
                    Platform Activity Stream ({filteredActivity.length})
                  </h2>
                  <div className="divide-y divide-white/10">
                    {filteredActivity.map((item) => (
                      <div key={item.id} className="py-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{item.title}</span>
                          <span className="font-mono text-slate-400 shrink-0">
                            {new Date(item.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-300">{item.subtitle}</p>
                        <p className="font-mono text-slate-500">Actor: {item.actor}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#111827] border border-white/10 rounded-2xl p-5 space-y-3 h-fit">
                  <h2 className="font-display text-base font-bold text-white">
                    Administrator Activity Logs ({adminLogs.length})
                  </h2>
                  {adminLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No admin moderation or account actions logged yet in this session.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {adminLogs.map((log) => (
                        <div key={log.id} className="py-3 text-xs space-y-1">
                          <div className="flex justify-between gap-2">
                            <span className="font-semibold text-cyan-300">{log.action}</span>
                            <span className="font-mono text-slate-500">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-300">{log.details}</p>
                          <p className="font-mono text-slate-400">
                            {log.adminEmail} · Target: {log.targetType}/{log.targetId}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. SUPPORT & COMPLAINTS */}
          {section === 'support' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4">
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'traveller', 'operator'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSupportRoleFilter(r)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        supportRoleFilter === r
                          ? 'bg-cyan-400 text-slate-950 font-bold'
                          : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {r === 'all' ? 'All Reporters' : `${r} Complaints`}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Open', 'InProgress', 'Resolved'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSupportStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        supportStatusFilter === st
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-[#090D16] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredTickets.length === 0 ? (
                  <div className="p-6 bg-[#111827] border border-white/10 rounded-2xl text-sm text-slate-400">
                    No support tickets or complaints match the active filters.
                  </div>
                ) : (
                  filteredTickets.map((t) => {
                    const roleLabel = t.reporterRole === 'operator' ? 'Operator' : 'Traveller';
                    const draftNote =
                      resolutionDrafts[t.id] ?? t.resolutionNote ?? 'Investigated by TravelHub Admin Desk';
                    return (
                      <div
                        key={t.id}
                        className="p-5 bg-[#111827] border border-white/10 rounded-2xl space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-mono text-cyan-300">
                            {t.ticketCode} · {roleLabel}
                            {t.agencyName ? ` (${t.agencyName})` : ''} · {t.category} · {t.travellerEmail}
                          </p>
                          <span
                            className={`text-xs font-bold ${
                              t.status === 'Resolved'
                                ? 'text-emerald-300'
                                : t.status === 'InProgress'
                                  ? 'text-amber-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-white">{t.subject}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{t.description}</p>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            aria-label={`Resolution note for ${t.ticketCode}`}
                            value={draftNote}
                            onChange={(e) =>
                              setResolutionDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Enter resolution or investigation note..."
                            className="flex-1 px-3 py-1.5 text-xs bg-[#090D16] text-white border border-white/15 rounded-lg"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={t.status === 'InProgress'}
                              onClick={() => void onUpdateSupportTicket(t.id, 'InProgress', draftNote)}
                              className="px-3 py-1.5 text-xs font-semibold bg-slate-800 border border-white/15 text-amber-300 rounded-lg disabled:opacity-40 cursor-pointer"
                            >
                              In Progress
                            </button>
                            <button
                              type="button"
                              disabled={t.status === 'Resolved'}
                              onClick={() => void onUpdateSupportTicket(t.id, 'Resolved', draftNote)}
                              className="px-3 py-1.5 text-xs font-bold bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 rounded-lg disabled:opacity-40 cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 8. EMERGENCY SOS DESK */}
          {section === 'emergency' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <h2 className="font-display text-base font-bold text-white">
                  Active &amp; Historical SOS Requests ({sosRequests.length})
                </h2>
                {sosRequests.length === 0 ? (
                  <p className="text-sm text-slate-400 bg-[#111827] border border-white/10 rounded-2xl p-6">
                    No SOS requests recorded. SOS requests appear immediately when a traveller activates SOS during a Started trip.
                  </p>
                ) : (
                  sosRequests.map((sos) => (
                    <div
                      key={sos.id}
                      className="p-5 bg-[#111827] border border-rose-500/40 rounded-2xl space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-rose-300">{sos.sosCode}</span>
                        <span className="text-xs font-semibold text-amber-300">Status: {sos.status}</span>
                      </div>
                      <p className="font-display text-base font-bold text-white">
                        {sos.tripTitle} ({sos.travellerName})
                      </p>
                      <p className="text-xs text-slate-300 tabular-nums">
                        Phone: {sos.travellerPhone} · GPS: {sos.gpsStatus}
                        {sos.latitude !== undefined && sos.longitude !== undefined
                          ? ` (${sos.latitude}, ${sos.longitude})`
                          : ''}
                      </p>
                      <p className="text-xs text-slate-400">Actions: {sos.actionsTaken.join(' · ')}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={sos.status !== 'Active'}
                          onClick={() =>
                            void onUpdateSosStatus(
                              sos.id,
                              'Acknowledged',
                              'Emergency team contacted traveller & operator',
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold bg-slate-800 border border-white/15 text-white rounded-lg disabled:opacity-35 cursor-pointer"
                        >
                          Acknowledge
                        </button>
                        <button
                          type="button"
                          disabled={sos.status === 'Resolved'}
                          onClick={() =>
                            void onUpdateSosStatus(
                              sos.id,
                              'Resolved',
                              'Traveller confirmed safe; incident closed',
                            )
                          }
                          className="px-3 py-1.5 text-xs font-bold bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 rounded-lg disabled:opacity-35 cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-base font-bold text-white">Emergency Action Audit Log</h2>
                <div className="bg-[#111827] border border-white/10 rounded-2xl divide-y divide-white/10">
                  {auditLogs.length === 0 ? (
                    <p className="p-5 text-xs text-slate-400">No emergency actions logged yet.</p>
                  ) : (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-4 text-xs space-y-1">
                        <p className="font-semibold text-white">{log.action}</p>
                        <p className="text-slate-300">{log.note}</p>
                        <p className="text-slate-400 font-mono">
                          {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
