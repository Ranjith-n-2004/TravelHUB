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
      <div className="bg-[#0D231A] text-[#F6F0E4] w-full max-w-5xl sm:rounded-2xl border border-[#D4AF37]/30 max-h-screen sm:max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D4AF37]/20 flex items-center justify-between gap-4 shrink-0 bg-[#10291F]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#DFBE58]">
              {destination.region} · {destination.distanceFromBengaluruKm} km from Bengaluru · Best: {destination.bestTimeToVisit}
            </p>
            <h2 id="dest-detail-title" className="font-display text-xl font-bold text-[#F6F0E4] truncate">
              {destination.name} — Packages, Buses, Timings &amp; Contacts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close destination details"
            className="p-2 rounded-lg text-[#B8BFA9] hover:text-[#F6F0E4] hover:bg-[#183B2D] cursor-pointer shrink-0"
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
                <p className="text-sm text-[#D6CFC0] leading-relaxed">
                  {destination.shortDescription}
                </p>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#DFBE58]">Popular Attractions</p>
                  <p className="text-sm text-[#F6F0E4]">
                    {destination.popularAttractions.join(' · ')}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#D4AF37]/15 text-xs">
                <div>
                  <p className="text-[#B8BFA9]">Available Packages</p>
                  <p className="font-display text-base font-bold text-[#F6F0E4] tabular-nums">
                    {destTrips.length}
                  </p>
                </div>
                <div>
                  <p className="text-[#B8BFA9]">Distance from BLR</p>
                  <p className="font-display text-base font-bold text-[#DFBE58] tabular-nums">
                    {destination.distanceFromBengaluruKm} km
                  </p>
                </div>
                <div>
                  <p className="text-[#B8BFA9]">Best Season</p>
                  <p className="font-display text-base font-bold text-[#8FE3B6]">
                    {destination.bestTimeToVisit}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* All Packages, Buses, Dates, Timings & Agency Contact Numbers */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F6F0E4]">
              Available Trips, Buses, Schedules &amp; Agency Contacts ({destTrips.length})
            </h3>

            {destTrips.length === 0 ? (
              <p className="p-6 rounded-xl bg-[#10291F] border border-[#D4AF37]/20 text-sm text-[#B8BFA9]">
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
                      className="p-5 rounded-2xl bg-[#10291F] border border-[#D4AF37]/20 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D4AF37]/15 pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8BFA9]">
                            <span className="text-[#DFBE58] font-medium">{trip.agencyName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip.durationLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="flex items-center gap-1 text-[#DFBE58] font-semibold tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" aria-hidden="true" />
                              {trip.rating.toFixed(1)}
                            </span>
                          </div>
                          <h4 className="font-display text-base sm:text-lg font-bold text-[#F6F0E4]">
                            {trip.title}
                          </h4>
                        </div>

                        <div className="text-right">
                          <p className="font-display text-2xl font-bold text-[#8FE3B6] tabular-nums">
                            {formatInr(trip.pricePerPerson)}
                          </p>
                          <p className="text-xs text-[#B8BFA9]">per person</p>
                        </div>
                      </div>

                      {/* Complete Schedule, Bus, Timings, Stay & Seats */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                        <div className="space-y-1">
                          <p className="text-[#B8BFA9] flex items-center gap-1.5 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
                            Dates &amp; Timings
                          </p>
                          <p className="text-[#F6F0E4] font-semibold tabular-nums">
                            Departs: {trip.departureDate} · {trip.departureTime}
                          </p>
                          <p className="text-[#D6CFC0] tabular-nums">
                            Returns: {trip.returnDate} · {trip.returnTime}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[#B8BFA9] flex items-center gap-1.5 font-medium">
                            <Bus className="w-3.5 h-3.5 text-[#DFBE58]" aria-hidden="true" />
                            Available Bus &amp; Pickup
                          </p>
                          <p className="text-[#F6F0E4] font-semibold">{trip.busInfo}</p>
                          <p className="text-[#D6CFC0]">
                            Pickups: {trip.pickupPoints.join(', ')}
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[#B8BFA9] flex items-center gap-1.5 font-medium">
                            <Utensils className="w-3.5 h-3.5 text-[#8FE3B6]" aria-hidden="true" />
                            Stay &amp; Meals
                          </p>
                          <p className="text-[#F6F0E4] font-semibold">{trip.accommodationDetails}</p>
                          <p className="text-[#D6CFC0]">{trip.foodInfo}</p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[#B8BFA9] flex items-center gap-1.5 font-medium">
                            <Users className="w-3.5 h-3.5 text-[#8FE3B6]" aria-hidden="true" />
                            Seats &amp; Status
                          </p>
                          <p className="text-[#F6F0E4] font-semibold tabular-nums">
                            {trip.availableSeats} of {trip.totalSeats} seats left
                          </p>
                          <p className="text-[#D6CFC0] flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#B8BFA9]" aria-hidden="true" />
                            {agency?.operatingHours || '08:00 AM – 09:00 PM IST'}
                          </p>
                        </div>
                      </div>

                      {/* Agency Contact Numbers & Actions */}
                      <div className="pt-3 border-t border-[#D4AF37]/15 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <div className="space-y-0.5">
                            <p className="text-[#B8BFA9]">
                              Agency Contact ({agency?.contactVerified ? 'Verified Official' : 'Official Desk'})
                            </p>
                            <p className="font-mono font-semibold text-[#F6F0E4] tabular-nums">
                              {agencyPhone}
                              {helpline !== agencyPhone ? ` · Helpline: ${helpline}` : ''}
                            </p>
                          </div>
                          <a
                            href={`tel:${agencyPhone}`}
                            className="px-3 py-1.5 rounded-lg bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/30 text-[#DFBE58] font-semibold flex items-center gap-1.5 whitespace-nowrap"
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
                            className="px-3 py-1.5 rounded-lg bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/30 text-[#8FE3B6] font-semibold flex items-center gap-1.5 whitespace-nowrap"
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
                            className="px-4 py-2 rounded-xl bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/30 text-xs font-semibold text-[#F6F0E4] cursor-pointer whitespace-nowrap"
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
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-xs font-bold hover:brightness-105 disabled:opacity-40 cursor-pointer whitespace-nowrap"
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
