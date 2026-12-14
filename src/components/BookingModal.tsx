import { useState } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import type { Booking, PlatformConfig, Trip, UserProfile } from '../types/marketplace';
import {
  calculateBookingPricing,
  formatInr,
  generateReadableCode,
  generateSafeId,
} from '../utils/marketplaceLogic';

interface BookingModalProps {
  trip: Trip;
  config: PlatformConfig;
  user: UserProfile | null;
  onClose: () => void;
  onDone?: () => void;
  onConfirmBooking: (booking: Booking) => Promise<void>;
}

export function BookingModal({
  trip,
  config,
  user,
  onClose,
  onDone,
  onConfirmBooking,
}: BookingModalProps) {
  const [departureDate, setDepartureDate] = useState(trip.departureDate);
  const [seatCount, setSeatCount] = useState(1);
  const [pickupPoint, setPickupPoint] = useState(trip.pickupPoints[0] || trip.departureLocation);
  const [travellerName, setTravellerName] = useState(user?.displayName || '');
  const [travellerPhone, setTravellerPhone] = useState(user?.phone || '');
  const [travellerEmail, setTravellerEmail] = useState(user?.email || '');
  const [coTravellers, setCoTravellers] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const maxBookable = Math.max(1, Math.min(10, trip.availableSeats));
  const pricing = calculateBookingPricing(
    trip.pricePerPerson,
    seatCount,
    appliedCoupon,
    config.commissionPercent,
    config.paymentFeePercent,
  );

  const handleApplyCoupon = () => {
    setAppliedCoupon(couponInput.trim().toUpperCase());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (travellerName.trim().length < 2) {
      setError('Please enter the primary traveller’s full name.');
      return;
    }
    if (travellerPhone.trim().length < 8) {
      setError('Please enter a valid 10-digit mobile number for trip coordination.');
      return;
    }
    if (!travellerEmail.includes('@')) {
      setError('Please enter a valid email address for booking confirmation.');
      return;
    }
    if (seatCount > trip.availableSeats) {
      setError(`Only ${trip.availableSeats} seats are currently available.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const extraNames = coTravellers
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);
      const travellerNames = [travellerName.trim(), ...extraNames].slice(0, seatCount);
      const bookingCode = generateReadableCode('TH');
      const newBooking: Booking = {
        id: generateSafeId('bk'),
        bookingCode,
        tripId: trip.id,
        agencyId: trip.agencyId,
        agencyOwnerUid: trip.ownerUid,
        travellerUid: user?.uid || 'guest',
        travellerName: travellerName.trim(),
        travellerPhone: travellerPhone.trim(),
        travellerEmail: travellerEmail.trim(),
        tripTitle: trip.title,
        destinationName: trip.destinationName,
        departureDate,
        pickupPoint,
        seatCount,
        travellerNames,
        couponCode: pricing.appliedCoupon,
        grossAmount: pricing.grossAmount,
        discountAmount: pricing.discountAmount,
        platformCommission: pricing.platformCommission,
        paymentFee: pricing.paymentFee,
        netAgencyRevenue: pricing.netAgencyRevenue,
        paymentStatus: 'Paid',
        paymentRef: `rzp_th_${bookingCode}`,
        bookingStatus: 'Confirmed',
        refundStatus: 'None',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await onConfirmBooking(newBooking);
      setConfirmedBooking(newBooking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-[#0D231A] text-[#F6F0E4] w-full max-w-2xl rounded-2xl border border-[#D4AF37]/30 max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#D4AF37]/20 bg-[#10291F] flex items-center justify-between">
          <div>
            <p className="text-xs text-[#DFBE58]">{trip.agencyName}</p>
            <h2 id="booking-modal-title" className="font-display text-lg font-bold text-[#F6F0E4]">
              {confirmedBooking ? 'Booking Confirmed' : `Book: ${trip.title}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-lg text-[#B8BFA9] hover:text-[#F6F0E4] hover:bg-[#183B2D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {confirmedBooking ? (
            <div className="space-y-6">
              <div className="p-5 bg-[#10291F] border border-[#8FE3B6]/40 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#8FE3B6] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-display text-base font-bold text-[#F6F0E4]">
                    Booking ID: <span className="font-mono text-[#8FE3B6]">{confirmedBooking.bookingCode}</span>
                  </p>
                  <p className="text-sm text-[#D6CFC0]">
                    {confirmedBooking.seatCount} seat(s) confirmed for {confirmedBooking.tripTitle} departing {confirmedBooking.departureDate}.
                  </p>
                </div>
              </div>

              <div className="border border-[#D4AF37]/20 bg-[#10291F] rounded-xl divide-y divide-[#D4AF37]/15 text-sm">
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-[#B8BFA9]">Pickup Point</span>
                  <span className="font-medium text-[#F6F0E4]">{confirmedBooking.pickupPoint}</span>
                </div>
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-[#B8BFA9]">Total Paid ({paymentMethod.toUpperCase()})</span>
                  <span className="font-mono font-semibold text-[#8FE3B6] tabular-nums">
                    {formatInr(confirmedBooking.grossAmount)}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-[#B8BFA9]">Payment Reference</span>
                  <span className="font-mono text-xs text-[#D6CFC0]">{confirmedBooking.paymentRef}</span>
                </div>
              </div>

              <p className="text-xs text-[#B8BFA9] leading-relaxed">
                Your trip appears in <strong className="text-[#F6F0E4]">My Trips</strong>. Once your operator marks the trip as <strong className="text-[#F6F0E4]">Started</strong>, the Agency Help Line, TravelHub Support, and Emergency SOS tools become active on your trip screen.
              </p>

              <button
                type="button"
                onClick={onDone || onClose}
                className="w-full py-3 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-sm font-bold rounded-xl hover:brightness-105 cursor-pointer"
              >
                Done &amp; View My Trips
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bk-date" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Departure Date
                  </label>
                  <input
                    id="bk-date"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="bk-seats" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Number of Travellers ({trip.availableSeats} left)
                  </label>
                  <input
                    id="bk-seats"
                    type="number"
                    min={1}
                    max={maxBookable}
                    value={seatCount}
                    onChange={(e) => setSeatCount(Math.max(1, Math.min(maxBookable, Number(e.target.value))))}
                    required
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bk-pickup" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                  Bengaluru Pickup Point
                </label>
                <select
                  id="bk-pickup"
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] border border-[#D4AF37]/25 rounded-lg"
                >
                  {trip.pickupPoints.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bk-name" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Primary Traveller Name
                  </label>
                  <input
                    id="bk-name"
                    type="text"
                    value={travellerName}
                    onChange={(e) => setTravellerName(e.target.value)}
                    placeholder="Full name"
                    required
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    value={travellerPhone}
                    onChange={(e) => setTravellerPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    required
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bk-email" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Confirmation Email
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={travellerEmail}
                    onChange={(e) => setTravellerEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="bk-cotravellers" className="block text-xs font-semibold text-[#D6CFC0] mb-1">
                    Co-traveller Names (optional)
                  </label>
                  <input
                    id="bk-cotravellers"
                    type="text"
                    value={coTravellers}
                    onChange={(e) => setCoTravellers(e.target.value)}
                    placeholder="Comma-separated names"
                    className="w-full px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg"
                  />
                </div>
              </div>

              {/* Coupon Box */}
              <div className="p-4 bg-[#10291F] border border-[#D4AF37]/20 rounded-xl space-y-2">
                <label htmlFor="bk-coupon" className="block text-xs font-semibold text-[#D6CFC0]">
                  Apply Coupon (Try WELCOME10, BLRWEEKEND, or GROUP500)
                </label>
                <div className="flex gap-2">
                  <input
                    id="bk-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 text-sm bg-[#081711] text-[#F6F0E4] placeholder:text-[#7E9287] border border-[#D4AF37]/25 rounded-lg uppercase font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 text-xs font-semibold bg-[#081711] hover:bg-[#153528] border border-[#D4AF37]/30 text-[#F6F0E4] rounded-lg cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {pricing.couponMessage && (
                  <p className={`text-xs ${pricing.discountAmount > 0 ? 'text-[#8FE3B6] font-medium' : 'text-[#B8BFA9]'}`}>
                    {pricing.couponMessage}
                  </p>
                )}
              </div>

              {/* Payment Method & Totals */}
              <div className="border border-[#D4AF37]/20 bg-[#10291F] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#B8BFA9]">
                    {formatInr(trip.pricePerPerson)} × {seatCount} traveller(s)
                  </span>
                  <span className="font-mono tabular-nums text-[#F6F0E4]">{formatInr(pricing.subtotal)}</span>
                </div>
                {pricing.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-sm text-[#8FE3B6]">
                    <span>Coupon ({pricing.appliedCoupon})</span>
                    <span className="font-mono tabular-nums">−{formatInr(pricing.discountAmount)}</span>
                  </div>
                )}
                <div className="border-t border-[#D4AF37]/15 pt-2.5 flex items-center justify-between">
                  <span className="font-semibold text-[#F6F0E4]">Total Payable</span>
                  <span className="font-display text-xl font-bold text-[#8FE3B6] tabular-nums">
                    {formatInr(pricing.grossAmount)}
                  </span>
                </div>

                <div className="pt-2">
                  <p className="text-xs font-semibold text-[#D6CFC0] mb-2">Payment Method</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['upi', 'card', 'netbanking'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg border uppercase cursor-pointer ${
                          paymentMethod === m
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#DFBE58]'
                            : 'bg-[#081711] border-[#D4AF37]/20 text-[#D6CFC0]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] text-sm font-bold rounded-xl hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Confirming Seats...' : `Pay ${formatInr(pricing.grossAmount)} & Confirm Booking`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
