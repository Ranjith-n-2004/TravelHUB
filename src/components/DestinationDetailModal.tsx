import {
  Bus,
  Calendar,
  Clock,
  MessageCircle,
  Phone,
  Star,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type { Agency, Destination, Trip } from '../types/marketplace';
import { formatInr } from '../utils/marketplaceLogic';
import { DestinationArtwork } from './DestinationArtwork';

interface DestinationDetailModalProps {
  destination: Destination;
  trips: Trip[];
  agencies: Agency[];
  onClose: () => void;
  onSelectTrip: (trip: Trip) => void;
  onBookTrip: (trip: Trip) => void;
}

export function DestinationDetailModal({
  destination,
  trips,
  agencies,
  onClose,
  onSelectTrip,
  onBookTrip,
}: DestinationDetailModalProps) {
  const destTrips = trips.filter(
    (t) => t.destinationId === destination.id && t.approvalStatus === 'Approved',
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dest-detail-title"
    >
      <div className="bg-[#0F172A] text-slate-100 w-full max-w-5xl sm:rounded-2xl border border-white/10 max-h-screen sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0 bg-[#111827]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-300">
              {destination.region} · {destination.distanceFromBengaluruKm} km from Bengaluru · Best: {destination.bestTimeToVisit}
            </p>
            <h2 id="dest-detail-title" className="font-display text-xl font-bold text-white truncate">
              {destination.name} — Packages, Buses, Timings &amp; Contacts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close destination details"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-8">
          {/* Place Overview */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-5">
              <DestinationArtwork
                imageUrl={destination.imageUrl}
                alt={`${destination.name}, ${destination.region}`}
                title={destination.name}
                subtitle={`${destination.distanceFromBengaluruKm} km from BLR`}
                accentTone={destination.accentTone}
                className="w-full h-52 md:h-full rounded-xl"
              />
            </div>
            <div className="md:col-span-7 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <p className="text-sm text-slate-300 leading-relaxed">
                  {destination.shortDescription}
                </p>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-amber-300">Popular Attractions</p>
                  <p className="text-sm text-slate-200">
                    {destination.popularAttractions.join(' · ')}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10 text-xs">
                <div>
                  <p className="text-slate-400">Available Packages</p>
                  <p className="font-display text-base font-bold text-white tabular-nums">
                    {destTrips.length}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Distance from BLR</p>
                  <p className="font-display text-base font-bold text-cyan-300 tabular-nums">
                    {destination.distanceFromBengaluruKm} km
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Best Season</p>
                  <p className="font-display text-base font-bold text-emerald-300">
                    {destination.bestTimeToVisit}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* All Packages, Buses, Dates, Timings & Agency Contact Numbers */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              Available Trips, Buses, Schedules &amp; Agency Contacts ({destTrips.length})
            </h3>

            {destTrips.length === 0 ? (
              <p className="p-6 rounded-xl bg-[#131C2E] border border-white/10 text-sm text-slate-400">
                No departures currently listed for {destination.name}. Check back soon.
              </p>
            ) : (
              <div className="space-y-4">
                {destTrips.map((trip) => {
                  const agency = agencies.find((a) => a.id === trip.agencyId);
                  const agencyPhone = agency?.officialPhone || '+91-80-4090-0000';
                  const helpline = agency?.helplineNumber || agencyPhone;
                  const whatsappClean = (agency?.whatsappNumber || agencyPhone).replace(/[^0-9]/g, '');

                  return (
                    <article
                      key={trip.id}
                      data-testid="destination-trip-detail-card"
                      className="p-5 rounded-2xl bg-[#131C2E] border border-white/10 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="text-teal-300 font-medium">{trip.agencyName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip.durationLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="flex items-center gap-1 text-amber-300 font-semibold tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                              {trip.rating.toFixed(1)}
                            </span>
                          </div>
                          <h4 className="font-display text-base sm:text-lg font-bold text-white">
                            {trip.title}
                          </h4>
                        </div>

                        <div className="text-right">
                          <p className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                            {formatInr(trip.pricePerPerson)}
                          </p>
                          <p className="text-xs text-slate-400">per person</p>
                        </div>
                      </div>

                      {/* Complete Schedule, Bus, Timings, Stay & Seats */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                        <div className="space-y-1">
                          <p className="text-slate-400 flex items-center gap-1.5 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                            Dates &amp; Timings
                          </p>
                          <p className="text-slate-100 font-semibold tabular-nums">
                            Departs: {trip.departureDate} · {trip.departureTime}
                          </p>
                          <p className="text-slate-300 tabular-nums">
                            Returns: {trip.returnDate} · {trip.returnTime}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-slate-400 flex items-center gap-1.5 font-medium">
                            <Bus className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                            Available Bus &amp; Pickup
                          </p>
                          <p className="text-slate-100 font-semibold">{trip.busInfo}</p>
                          <p className="text-slate-300">
                            Pickups: {trip.pickupPoints.join(', ')}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-slate-400 flex items-center gap-1.5 font-medium">
                            <Utensils className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                            Stay &amp; Meals
                          </p>
                          <p className="text-slate-100 font-semibold">{trip.accommodationDetails}</p>
                          <p className="text-slate-300">{trip.foodInfo}</p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-slate-400 flex items-center gap-1.5 font-medium">
                            <Users className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                            Seats &amp; Status
                          </p>
                          <p className="text-slate-100 font-semibold tabular-nums">
                            {trip.availableSeats} of {trip.totalSeats} seats left
                          </p>
                          <p className="text-slate-300 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                            {agency?.operatingHours || '08:00 AM – 09:00 PM IST'}
                          </p>
                        </div>
                      </div>

                      {/* Agency Contact Numbers & Actions */}
                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <div className="space-y-0.5">
                            <p className="text-slate-400">
                              Agency Contact ({agency?.isDemoData ? 'Sample Demo' : 'Official'})
                            </p>
                            <p className="font-mono font-semibold text-white tabular-nums">
                              {agencyPhone}
                              {helpline !== agencyPhone ? ` · Helpline: ${helpline}` : ''}
                            </p>
                          </div>
                          <a
                            href={`tel:${agencyPhone}`}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-teal-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            Call Agency
                          </a>
                          <a
                            href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                              `Hi ${trip.agencyName}, I would like more details about "${trip.title}" (${trip.departureDate}) on TravelHub.`,
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-emerald-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectTrip(trip);
                            }}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                          >
                            Full Itinerary
                          </button>
                          <button
                            type="button"
                            disabled={trip.availableSeats <= 0}
                            onClick={() => {
                              onClose();
                              onBookTrip(trip);
                            }}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 text-xs font-bold hover:from-teal-400 hover:to-emerald-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            {trip.availableSeats > 0 ? 'Book Now' : 'Sold Out'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
