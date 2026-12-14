import { useState } from 'react';
import {
  Bus,
  Calendar,
  Check,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  Utensils,
  X,
} from 'lucide-react';
import type { Agency, Review, Trip } from '../types/marketplace';
import { formatInr } from '../utils/marketplaceLogic';
import { DestinationArtwork } from './DestinationArtwork';

interface TripDetailsModalProps {
  trip: Trip;
  agency: Agency | undefined;
  reviews: Review[];
  isWishlisted: boolean;
  onClose: () => void;
  onBook: (trip: Trip) => void;
  onToggleWishlist: (tripId: string) => void;
  onAddReview: (tripId: string, agencyId: string, rating: number, comment: string) => Promise<void>;
}

export function TripDetailsModal({
  trip,
  agency,
  reviews,
  isWishlisted,
  onClose,
  onBook,
  onToggleWishlist,
  onAddReview,
}: TripDetailsModalProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const tripReviews = reviews.filter((r) => r.tripId === trip.id);
  const agencyPhone = agency?.officialPhone || '+91-80-4090-0000';
  const whatsappClean = (agency?.whatsappNumber || agencyPhone).replace(/[^0-9]/g, '');

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      setReviewError('Please enter at least 5 characters for your review.');
      return;
    }
    setReviewError('');
    setSubmittingReview(true);
    try {
      await onAddReview(trip.id, trip.agencyId, rating, comment.trim());
      setComment('');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-details-title"
    >
      <div className="bg-[#0F172A] text-slate-100 w-full max-w-5xl sm:rounded-2xl border border-white/10 max-h-screen sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 bg-[#111827] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-cyan-300">
              {trip.destinationName} · {trip.category} · {trip.durationLabel}
              {trip.isDemoData ? ' · Sample Demo Listing' : ''}
            </p>
            <h2 id="trip-details-title" className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {trip.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip details"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Content Column */}
          <div className="lg:col-span-7 space-y-8">
            <DestinationArtwork
              imageUrl={trip.imageUrl}
              alt={`${trip.title} in ${trip.destinationName}`}
              title={trip.title}
              subtitle={`${trip.destinationName} · Departing ${trip.departureCity}`}
              className="w-full h-64 sm:h-72 rounded-xl"
            />

            {/* Key Schedule & Logistics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-1">
                <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Departure &amp; Return
                </p>
                <p className="text-sm font-semibold text-white tabular-nums">
                  {trip.departureDate} ({trip.departureTime})
                </p>
                <p className="text-xs text-slate-300 tabular-nums">
                  Returns {trip.returnDate} · est. {trip.returnTime}
                </p>
              </div>

              <div className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-1">
                <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                  Departure &amp; Pickups
                </p>
                <p className="text-sm font-semibold text-white">{trip.departureLocation}</p>
                <p className="text-xs text-slate-300">{trip.pickupPoints.join(' · ')}</p>
              </div>

              <div className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-1">
                <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <Bus className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  Transport &amp; Vehicle
                </p>
                <p className="text-sm font-semibold text-white">{trip.busInfo}</p>
                <p className="text-xs text-slate-300">{trip.transportDetails}</p>
              </div>

              <div className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-1">
                <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Stay &amp; Meals
                </p>
                <p className="text-sm font-semibold text-white">{trip.accommodationDetails}</p>
                <p className="text-xs text-slate-300">{trip.foodInfo}</p>
              </div>
            </div>

            {/* Itinerary */}
            <section className="space-y-3 border-t border-white/10 pt-6">
              <h3 className="font-display text-base font-semibold text-white">Complete Itinerary</h3>
              <ol className="space-y-3">
                {trip.itinerary.map((step, idx) => (
                  <li key={idx} className="flex gap-3 text-sm text-slate-300 leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-teal-300 pt-0.5 tabular-nums shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Activities, Inclusions, Exclusions */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-white/10 pt-6">
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-white">What’s Included</h3>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {trip.inclusions.map((inc, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-white">Exclusions &amp; Activities</h3>
                <ul className="space-y-1.5 text-sm text-slate-400">
                  {trip.exclusions.map((exc, idx) => (
                    <li key={idx}>• {exc}</li>
                  ))}
                </ul>
                <p className="text-xs text-cyan-300 pt-2">
                  Activities: {trip.activities.join(' · ')}
                </p>
              </div>
            </section>

            {/* Cancellation Policy */}
            <section className="border-t border-white/10 pt-6 space-y-2">
              <h3 className="font-display text-sm font-semibold text-white">
                Cancellation &amp; Refund Policy
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">{trip.cancellationPolicy}</p>
            </section>

            {/* Reviews */}
            <section className="border-t border-white/10 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  Traveller Reviews ({tripReviews.length})
                </h3>
                <span className="text-sm font-semibold text-amber-300 tabular-nums flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                  {trip.rating.toFixed(1)} · {trip.reviewCount} ratings
                </span>
              </div>

              {tripReviews.length === 0 ? (
                <p className="text-sm text-slate-400">No individual reviews posted yet for this departure.</p>
              ) : (
                <div className="space-y-3">
                  {tripReviews.map((rev) => (
                    <div key={rev.id} className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-1">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold text-white">{rev.travellerName}</span>
                        <span className="tabular-nums text-amber-300">{rev.rating} / 5 ★</span>
                      </div>
                      <p className="text-sm text-slate-300">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleReviewSubmit} className="p-4 bg-[#131C2E] border border-white/10 rounded-xl space-y-3">
                <p className="text-xs font-semibold text-white">Write a Traveller Review</p>
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="review-rating" className="text-xs text-slate-300">
                    Rating
                  </label>
                  <select
                    id="review-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="px-3 py-1.5 text-sm bg-[#090D16] text-white border border-white/15 rounded-lg"
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Good</option>
                    <option value={3}>3 — Average</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="review-comment" className="sr-only">
                    Review comment
                  </label>
                  <textarea
                    id="review-comment"
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share feedback on transport, trek lead, stay, and coordination..."
                    className="w-full px-3 py-2 text-sm bg-[#090D16] text-white placeholder:text-slate-500 border border-white/15 rounded-lg"
                  />
                </div>
                {reviewError && <p className="text-xs text-rose-400">{reviewError}</p>}
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-white/10 text-white rounded-lg cursor-pointer"
                >
                  {submittingReview ? 'Posting...' : 'Post Review'}
                </button>
              </form>
            </section>
          </div>

          {/* Right Purchase & Agency Contact Column */}
          <aside className="lg:col-span-5 space-y-6">
            {/* Booking Summary Box */}
            <div className="p-5 border border-white/10 rounded-2xl bg-[#131C2E] space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-slate-400">Total price per person</p>
                  <p className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                    {formatInr(trip.pricePerPerson)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Availability</p>
                  <p className="text-sm font-semibold text-teal-300 tabular-nums">
                    {trip.availableSeats} of {trip.totalSeats} seats left
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={trip.availableSeats <= 0}
                  onClick={() => onBook(trip)}
                  className="w-full py-3 px-4 bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 text-sm font-bold rounded-xl hover:from-teal-400 hover:to-emerald-300 disabled:opacity-40 transition-all cursor-pointer"
                >
                  {trip.availableSeats > 0 ? 'Book This Trip' : 'Sold Out'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(trip.id)}
                  className={`py-2.5 px-3 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                      : 'bg-[#090D16] text-slate-200 border-white/15 hover:bg-slate-800'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
                  {isWishlisted ? 'Saved to Wishlist' : 'Save to Wishlist'}
                </button>
              </div>
            </div>

            {/* Agency Contact & Pre-Booking Clarification Card */}
            <div className="p-5 border border-white/10 rounded-2xl bg-[#131C2E] space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-teal-300">
                  Tour Operator · {agency?.isDemoData ? 'Sample Demo Agency (Not a real business)' : agency?.contactVerified ? 'Verified Official Contact' : 'Pending Contact Verification'}
                </p>
                <h3 className="font-display text-base font-bold text-white">
                  {agency?.businessName || trip.agencyName}
                </h3>
                <p className="text-xs text-slate-400">
                  Contact person: {agency?.ownerName || 'Operations Desk'} · {agency?.city || 'Bengaluru'}
                </p>
              </div>

              <div className="space-y-2 text-sm border-t border-white/10 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Official Phone</span>
                  <span className="font-mono text-xs font-semibold text-white tabular-nums">
                    {agencyPhone}
                  </span>
                </div>
                {agency?.helplineNumber && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Trip Help Line</span>
                    <span className="font-mono text-xs font-semibold text-white tabular-nums">
                      {agency.helplineNumber}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Operating Hours
                  </span>
                  <span className="text-slate-300">{agency?.operatingHours || '08:00 AM – 09:00 PM IST'}</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Have questions about bus boarding points, tent sharing, or difficulty level before booking? Reach the operator directly:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={`tel:${agencyPhone}`}
                  className="py-2.5 px-3 bg-[#090D16] border border-white/15 rounded-xl text-xs font-semibold text-teal-300 hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  Call Agency
                </a>
                <a
                  href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                    `Hi ${agency?.businessName || trip.agencyName}, I have a question about "${trip.title}" (${trip.departureDate}) on TravelHub.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 bg-[#090D16] border border-white/15 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
