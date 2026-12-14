import { ArrowRight, Calendar, Heart, MapPin, Search, SlidersHorizontal, Star } from 'lucide-react';
import type {
  Agency,
  BudgetFilter,
  Destination,
  DurationType,
  SortOption,
  Trip,
  TripCategory,
  TripFilterCriteria,
} from '../types/marketplace';
import { filterAndSortTrips, formatInr } from '../utils/marketplaceLogic';
import { DestinationArtwork } from './DestinationArtwork';

interface ExploreViewProps {
  mode: 'explore' | 'destinations';
  trips: Trip[];
  destinations: Destination[];
  agencies: Agency[];
  filters: TripFilterCriteria;
  wishlistIds: string[];
  onChangeFilters: (next: Partial<TripFilterCriteria>) => void;
  onResetFilters: () => void;
  onSelectDestination: (destination: Destination) => void;
  onSelectTrip: (trip: Trip) => void;
  onBookTrip: (trip: Trip) => void;
  onToggleWishlist: (tripId: string) => void;
}

const CATEGORIES: (TripCategory | 'all')[] = [
  'all',
  'Weekend Trips',
  'Trekking',
  'Camping',
  'Adventure',
  'Sightseeing',
  'Group Tours',
];

const BUDGET_OPTIONS: { value: BudgetFilter; label: string }[] = [
  { value: 'all', label: 'Any Budget' },
  { value: 'under-1000', label: 'Under ₹1,000' },
  { value: '1000-3000', label: '₹1,000 – ₹3,000' },
  { value: '3000-5000', label: '₹3,000 – ₹5,000' },
  { value: 'above-5000', label: 'Above ₹5,000' },
];

export function ExploreView({
  mode,
  trips,
  destinations,
  agencies,
  filters,
  wishlistIds,
  onChangeFilters,
  onResetFilters,
  onSelectDestination,
  onSelectTrip,
  onBookTrip,
  onToggleWishlist,
}: ExploreViewProps) {
  const filteredTrips = filterAndSortTrips(trips, filters);
  const trendingTrips = trips.filter((t) => t.approvalStatus === 'Approved' && t.isFeatured).slice(0, 3);

  const getDestinationStats = (destId: string) => {
    const destTrips = trips.filter((t) => t.destinationId === destId && t.approvalStatus === 'Approved');
    const agencyCount = new Set(destTrips.map((t) => t.agencyId)).size;
    return { tripCount: destTrips.length, agencyCount };
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section (Explore mode) */}
      {mode === 'explore' && (
        <section className="relative bg-[#081510] text-[#F6F0E4] overflow-hidden border-b border-[#D4AF37]/20">
          <img
            src="/assets/aistudio/image_827d317e.png"
            alt="TravelHub Journey Beyond Limits background emblem"
            className="absolute inset-0 w-full h-full object-contain object-center md:object-right md:pr-10 opacity-50 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0A1D15] via-[#0A1D15]/80 to-[#081510]/45"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#DFBE58]">
                Departing Bengaluru · Multi-Vendor Escapes
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F6F0E4] [text-wrap:balance]">
                Discover weekend getaways from Bengaluru in one place
              </h1>
              <p className="text-sm sm:text-base text-[#DDD4C2] leading-relaxed max-w-xl">
                Explore treks, coastal camps, and heritage group tours across Coorg, Chikmagalur, Gokarna, and Hampi—view bus schedules, agency contacts, and book with active-trip SOS support.
              </p>
            </div>

            {/* Luxury Forest-Cream-Gold Search Bar */}
            <form
              onSubmit={(e) => e.preventDefault()}
              className="bg-[#10291F]/95 backdrop-blur-md text-[#F6F0E4] rounded-2xl p-3.5 sm:p-4 border border-[#D4AF37]/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end shadow-2xl"
            >
              <div className="lg:col-span-4">
                <label htmlFor="hero-search-dest" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Where to?
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#DFBE58] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="hero-search-dest"
                    type="text"
                    value={filters.query}
                    onChange={(e) => onChangeFilters({ query: e.target.value })}
                    placeholder="Coorg, Gokarna, Mullayanagiri, or agency..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-xl focus:outline-2 focus:outline-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="hero-search-date" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Earliest Departure
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#DFBE58] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="hero-search-date"
                    type="date"
                    value={filters.departureDate}
                    onChange={(e) => onChangeFilters({ departureDate: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-xl tabular-nums focus:outline-2 focus:outline-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="hero-search-budget" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Budget per Person
                </label>
                <select
                  id="hero-search-budget"
                  value={filters.budget}
                  onChange={(e) => onChangeFilters({ budget: e.target.value as BudgetFilter })}
                  className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-xl focus:outline-2 focus:outline-[#D4AF37]"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 flex gap-2">
                <a
                  href="#trip-catalog"
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-sm font-bold rounded-xl hover:brightness-105 text-center transition-all whitespace-nowrap shadow-md"
                >
                  Find Trips
                </a>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Destination Discovery Section — Prices removed; click any place for full details, buses, dates, timings & agency contacts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F6F0E4]">
              {mode === 'destinations' ? 'All Destinations from Bengaluru' : 'Popular Destinations'}
            </h2>
            <p className="text-sm text-[#B8BFA9]">
              Select any destination to view available packages, buses, departure timings, prices, and agency phone numbers.
            </p>
          </div>
          {filters.destinationId !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeFilters({ destinationId: 'all' })}
              className="text-xs font-semibold text-[#DFBE58] underline cursor-pointer"
            >
              Show all destinations
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {destinations.map((dest) => {
            const stats = getDestinationStats(dest.id);
            return (
              <button
                key={dest.id}
                type="button"
                data-testid={`dest-card-${dest.id}`}
                onClick={() => onSelectDestination(dest)}
                className="text-left bg-[#10291F] border border-[#D4AF37]/20 hover:border-[#D4AF37]/65 rounded-2xl overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <DestinationArtwork
                  imageUrl={dest.imageUrl}
                  alt={`${dest.name}, ${dest.region}`}
                  title={dest.name}
                  subtitle={`${dest.distanceFromBengaluruKm} km from BLR`}
                  accentTone={dest.accentTone}
                  className="w-full h-32"
                />
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#F6F0E4]">{dest.name}</h3>
                      <span className="text-xs font-mono text-[#DFBE58] tabular-nums">
                        {dest.distanceFromBengaluruKm} km
                      </span>
                    </div>
                    <p className="text-xs text-[#B8BFA9] mt-1 line-clamp-2">
                      {dest.shortDescription}
                    </p>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs text-[#D6CFC0] tabular-nums">
                    <span>
                      {stats.tripCount} trips · {stats.agencyCount} agencies
                    </span>
                    <span className="text-[#DFBE58] font-semibold">View details →</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trending Weekend Trips */}
      {mode === 'explore' && trendingTrips.length > 0 && filters.destinationId === 'all' && !filters.query && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F6F0E4]">
                Trending Weekend Trips
              </h2>
              <p className="text-sm text-[#B8BFA9]">
                Most-booked departures leaving Bengaluru this Friday night.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {trendingTrips.map((trip) => (
              <div
                key={`featured_${trip.id}`}
                className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl overflow-hidden flex flex-col"
              >
                <DestinationArtwork
                  imageUrl={trip.imageUrl}
                  alt={trip.title}
                  title={trip.destinationName}
                  subtitle={trip.durationLabel}
                  className="w-full h-44"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#DFBE58]">
                      {trip.destinationName} · {trip.durationLabel} · {trip.availableSeats} seats left
                    </p>
                    <h3 className="font-display text-base font-bold text-[#F6F0E4] leading-snug">
                      {trip.title}
                    </h3>
                    <p className="text-xs text-[#B8BFA9]">{trip.agencyName}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#D4AF37]/15">
                    <p className="font-display text-lg font-bold text-[#8FE3B6] tabular-nums">
                      {formatInr(trip.pricePerPerson)}
                      <span className="text-xs font-normal text-[#B8BFA9]"> /person</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectTrip(trip)}
                      className="text-xs font-semibold text-[#DFBE58] hover:text-[#F2D980] flex items-center gap-1 cursor-pointer"
                    >
                      View Details
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Discovery Catalog */}
      <section id="trip-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F6F0E4]">
              Available Trips ({filteredTrips.length})
            </h2>
            <p className="text-sm text-[#B8BFA9]">
              Curated departures and weekend packages from verified regional tour operators.
            </p>
          </div>
        </div>

        {/* Category Segmented Tabs + Detailed Filter Row */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Trip categories">
            {CATEGORIES.map((cat) => {
              const active = filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeFilters({ category: cat })}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] font-bold'
                      : 'bg-[#10291F] border border-[#D4AF37]/20 text-[#D6CFC0] hover:text-[#F6F0E4] hover:border-[#D4AF37]/45'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl">
            <div>
              <label htmlFor="flt-dest" className="block text-xs font-medium text-[#D6CFC0] mb-1">
                Destination
              </label>
              <select
                id="flt-dest"
                value={filters.destinationId}
                onChange={(e) => onChangeFilters({ destinationId: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="all">All Destinations</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="flt-dur" className="block text-xs font-medium text-[#D6CFC0] mb-1">
                Duration
              </label>
              <select
                id="flt-dur"
                value={filters.durationType}
                onChange={(e) => onChangeFilters({ durationType: e.target.value as DurationType | 'all' })}
                className="w-full px-3 py-2 text-xs bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="all">Any Duration</option>
                <option value="One-day">One-day trips</option>
                <option value="Weekend">Weekend trips</option>
                <option value="Multi-day">Multi-day trips</option>
              </select>
            </div>

            <div>
              <label htmlFor="flt-pickup" className="block text-xs font-medium text-[#D6CFC0] mb-1">
                Bengaluru Pickup Area
              </label>
              <select
                id="flt-pickup"
                value={filters.departureLocation}
                onChange={(e) => onChangeFilters({ departureLocation: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="all">All Bengaluru Pickups</option>
                <option value="Indiranagar">Indiranagar</option>
                <option value="Majestic">Majestic</option>
                <option value="Silk Board">Silk Board</option>
                <option value="Koramangala">Koramangala</option>
                <option value="Yeshwanthpur">Yeshwanthpur</option>
              </select>
            </div>

            <div>
              <label htmlFor="flt-seats" className="block text-xs font-medium text-[#D6CFC0] mb-1">
                Minimum Seats
              </label>
              <input
                id="flt-seats"
                type="number"
                min={1}
                max={20}
                value={filters.minSeats}
                onChange={(e) => onChangeFilters({ minSeats: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 text-xs bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="flt-sort" className="block text-xs font-medium text-[#D6CFC0] mb-1">
                Sort By
              </label>
              <select
                id="flt-sort"
                value={filters.sortBy}
                onChange={(e) => onChangeFilters({ sortBy: e.target.value as SortOption })}
                className="w-full px-3 py-2 text-xs bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
              >
                <option value="popular">Popularity</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Highest Rated</option>
                <option value="date-asc">Earliest Departure</option>
              </select>
            </div>
          </div>
        </div>

        {/* Trip Cards Grid */}
        {filteredTrips.length === 0 ? (
          <div className="bg-[#10291F] border border-[#D4AF37]/20 rounded-2xl p-10 text-center space-y-3">
            <SlidersHorizontal className="w-6 h-6 text-[#DFBE58] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#F6F0E4]">
              No trips match these filters
            </p>
            <p className="text-sm text-[#B8BFA9]">
              Try widening your budget range, clearing the departure date, or resetting filters.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-lg cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip) => {
              const wishlisted = wishlistIds.includes(trip.id);
              const destObj = destinations.find((d) => d.id === trip.destinationId);

              return (
                <article
                  key={trip.id}
                  data-testid="trip-card"
                  className="bg-[#10291F] border border-[#D4AF37]/20 hover:border-[#D4AF37]/55 rounded-2xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="relative">
                    <DestinationArtwork
                      imageUrl={trip.imageUrl}
                      alt={`${trip.title} — ${trip.destinationName}`}
                      title={trip.destinationName}
                      subtitle={trip.category}
                      accentTone={destObj?.accentTone}
                      className="w-full h-48"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(trip.id)}
                      aria-label={wishlisted ? `Remove ${trip.title} from wishlist` : `Save ${trip.title} to wishlist`}
                      className="absolute top-3 right-3 p-2 bg-[#081711]/85 backdrop-blur-sm rounded-lg border border-[#D4AF37]/30 text-[#F6F0E4] hover:text-rose-400 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#B8BFA9]">
                        <span className="text-[#DFBE58]">
                          {trip.destinationName} · {trip.durationLabel} · {trip.category}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-[#DFBE58] tabular-nums shrink-0">
                          <Star className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]" aria-hidden="true" />
                          {trip.rating.toFixed(1)}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-[#F6F0E4] leading-snug">
                        {trip.title}
                      </h3>

                      <div className="text-xs text-[#D6CFC0] space-y-1">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#DFBE58] shrink-0" aria-hidden="true" />
                          <span className="truncate">{trip.departureLocation}</span>
                        </p>
                        <p className="tabular-nums text-[#B8BFA9]">
                          Departs {trip.departureDate} · {trip.departureTime} · {trip.availableSeats} seats left
                        </p>
                        <p className="text-[#B8BFA9] truncate">{trip.agencyName}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#D4AF37]/15 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="font-display text-lg font-bold text-[#8FE3B6] tabular-nums">
                            {formatInr(trip.pricePerPerson)}
                          </span>
                          <span className="text-xs text-[#B8BFA9]"> / person</span>
                        </div>
                        <span className="text-xs text-[#B8BFA9] truncate max-w-[150px]">
                          {trip.busInfo}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip)}
                          className="py-2 px-3 bg-[#081711] border border-[#D4AF37]/30 text-[#F6F0E4] text-xs font-semibold rounded-xl hover:bg-[#153528] cursor-pointer whitespace-nowrap"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          disabled={trip.availableSeats <= 0}
                          onClick={() => onBookTrip(trip)}
                          className="py-2 px-3 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold rounded-xl hover:brightness-105 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          {trip.availableSeats > 0 ? 'Book Now' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Partner Tour Operators */}
      {mode === 'explore' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4 border-t border-[#D4AF37]/20 pt-10">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F6F0E4]">
              Featured Bengaluru Tour Operators
            </h2>
            <p className="text-xs text-[#B8BFA9]">
              Verified partner operators offering direct helpline support and scheduled departures from Bengaluru.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {agencies
              .filter((a) => a.verificationStatus === 'Approved')
              .slice(0, 4)
              .map((ag) => (
                <div key={ag.id} className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-1.5">
                  <p className="text-xs text-[#DFBE58]">
                    {ag.city} · {ag.contactVerified ? 'Verified Agency' : 'Partner Agency'}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#F6F0E4]">{ag.businessName}</h3>
                  <p className="text-xs text-[#D6CFC0] tabular-nums">
                    {ag.rating.toFixed(1)}★ ({ag.reviewCount} reviews) · {ag.officialPhone}
                  </p>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
