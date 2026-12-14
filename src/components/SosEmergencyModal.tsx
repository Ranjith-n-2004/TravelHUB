import { useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Phone, ShieldAlert, X } from 'lucide-react';
import type {
  Agency,
  Booking,
  GpsStatus,
  PlatformConfig,
  SosRequest,
  Trip,
} from '../types/marketplace';
import {
  generateReadableCode,
  generateSafeId,
  resolveActiveTripContacts,
} from '../utils/marketplaceLogic';

interface SosEmergencyModalProps {
  booking: Booking;
  trip: Trip;
  agency: Agency | undefined;
  config: PlatformConfig;
  onClose: () => void;
  onRecordSos: (sos: SosRequest) => Promise<void>;
  onLogContactAction: (sosId: string, actionLabel: string) => Promise<void>;
}

export function SosEmergencyModal({
  booking,
  trip,
  agency,
  config,
  onClose,
  onRecordSos,
  onLogContactAction,
}: SosEmergencyModalProps) {
  const [step, setStep] = useState<'confirm' | 'active'>('confirm');
  const [submitting, setSubmitting] = useState(false);
  const [sosRecord, setSosRecord] = useState<SosRequest | null>(null);
  const [gpsNotice, setGpsNotice] = useState('');
  const [actionsLogged, setActionsLogged] = useState<string[]>([]);

  const contacts = resolveActiveTripContacts(agency, config);

  const captureGpsAndRecordSos = async () => {
    setSubmitting(true);
    let gpsStatus: GpsStatus = 'Unavailable';
    let latitude: number | undefined;
    let longitude: number | undefined;
    let notice = 'Location permission was not granted; SOS recorded without GPS coordinates.';

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 6000,
            maximumAge: 0,
          });
        });
        latitude = Number(position.coords.latitude.toFixed(6));
        longitude = Number(position.coords.longitude.toFixed(6));
        gpsStatus = 'Captured';
        notice = `GPS coordinates captured (${latitude}, ${longitude}) at ${new Date().toLocaleTimeString()}.`;
      } catch (err) {
        const geoErr = err as GeolocationPositionError;
        if (geoErr && geoErr.code === 1) {
          gpsStatus = 'Denied';
          notice =
            'Location permission denied. Location sharing is unavailable; please share your nearest landmark verbally when calling support or 112.';
        } else {
          gpsStatus = 'Unavailable';
          notice = 'GPS signal unavailable on this device. You can still dial emergency services directly below.';
        }
      }
    }

    const nowIso = new Date().toISOString();
    const sosCode = generateReadableCode('SOS');
    const newSos: SosRequest = {
      id: generateSafeId('sos'),
      sosCode,
      bookingId: booking.id,
      tripId: trip.id,
      agencyId: trip.agencyId,
      agencyOwnerUid: trip.ownerUid,
      travellerUid: booking.travellerUid,
      travellerName: booking.travellerName,
      travellerPhone: booking.travellerPhone,
      tripTitle: trip.title,
      destinationName: trip.destinationName,
      gpsStatus,
      ...(latitude !== undefined ? { latitude } : {}),
      ...(longitude !== undefined ? { longitude } : {}),
      actionsTaken: ['SOS Activated'],
      status: 'Active',
      agencyNotified: true,
      supportNotified: true,
      notificationStatusNote:
        'Alert logged for TravelHub Support Desk and Operator Helpline. Note: Emergency Services (112) are NOT automatically dispatched—use the direct call button below.',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await onRecordSos(newSos);
      setSosRecord(newSos);
      setGpsNotice(notice);
      setActionsLogged(['SOS Activated']);
      setStep('active');
    } catch (err) {
      setGpsNotice(
        err instanceof Error
          ? `SOS logging encountered an error (${err.message}). Please dial ${contacts.emergencyServicesNumber} directly.`
          : `SOS logging failed. Please dial ${contacts.emergencyServicesNumber} directly.`,
      );
      setSosRecord({ ...newSos, agencyNotified: false, supportNotified: false });
      setStep('active');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDialClick = async (label: string) => {
    setActionsLogged((prev) => [...prev, label]);
    if (sosRecord) {
      await onLogContactAction(sosRecord.id, label);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
    >
      <div className="bg-[#0F172A] text-slate-100 w-full max-w-xl rounded-2xl border border-rose-500/40 overflow-hidden">
        <div className="px-6 py-4 bg-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            <h2 id="sos-modal-title" className="font-display text-lg font-bold">
              {step === 'confirm' ? 'Confirm Emergency SOS Activation' : 'Emergency Help Active'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency dialog"
            className="p-1.5 rounded-lg hover:bg-rose-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 'confirm' ? (
            <>
              <div className="p-4 bg-rose-950/50 border border-rose-500/40 rounded-xl space-y-2">
                <p className="text-sm font-semibold text-white">
                  Active Trip: {trip.title} ({booking.bookingCode})
                </p>
                <p className="text-sm text-rose-100 leading-relaxed">
                  Confirming SOS will request a one-time GPS location check (only to share with your trip agency helpline and TravelHub support) and record an emergency event.
                </p>
              </div>

              <div className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
                <p>• We never continuously track your location without consent.</p>
                <p>• Recording an SOS alerts TravelHub &amp; Agency teams—you will still get direct call buttons for <strong className="text-white">{contacts.emergencyServicesNumber}</strong> Emergency Services.</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={captureGpsAndRecordSos}
                  disabled={submitting}
                  className="flex-1 py-3 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-500 cursor-pointer"
                >
                  {submitting ? 'Activating SOS & Checking GPS...' : 'Confirm & Activate SOS'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-4 bg-slate-800 border border-white/15 text-slate-100 text-sm font-semibold rounded-xl hover:bg-slate-700 cursor-pointer"
                >
                  Cancel (Accidental Tap)
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* Direct Calling Options */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-400">
                  Step 1 — Direct Emergency Calling
                </p>
                <a
                  href={`tel:${contacts.emergencyServicesNumber}`}
                  onClick={() => void handleDialClick(`Called Emergency Services (${contacts.emergencyServicesNumber})`)}
                  className="w-full py-3.5 px-4 bg-rose-600 text-white rounded-xl font-semibold text-sm flex items-center justify-between gap-3 hover:bg-rose-500 transition-colors"
                >
                  <span className="flex items-center gap-2 text-left">
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Call Emergency Services
                  </span>
                  <span className="font-mono whitespace-nowrap shrink-0">{contacts.emergencyServicesNumber}</span>
                </a>

                <a
                  href={`tel:${contacts.agencyEmergencyPhone}`}
                  onClick={() => void handleDialClick(`Called Agency Emergency Helpline (${contacts.agencyEmergencyPhone})`)}
                  className="w-full py-3 px-4 bg-[#131C2E] border border-white/15 text-white rounded-xl font-semibold text-sm flex items-center justify-between gap-3 hover:bg-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-2 text-left">
                    <Phone className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
                    Call Agency Help Line ({contacts.agencyName})
                  </span>
                  <span className="font-mono text-xs text-teal-300 whitespace-nowrap shrink-0">{contacts.agencyEmergencyPhone}</span>
                </a>

                <a
                  href={`tel:${contacts.travelhubSupportNumber}`}
                  onClick={() => void handleDialClick(`Called TravelHub Support (${contacts.travelhubSupportNumber})`)}
                  className="w-full py-3 px-4 bg-[#090D16] border border-white/15 text-white rounded-xl font-semibold text-sm flex items-center justify-between gap-3 hover:bg-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-2 text-left">
                    <Phone className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                    Call TravelHub Support
                  </span>
                  <span className="font-mono text-xs text-cyan-300 whitespace-nowrap shrink-0">{contacts.travelhubSupportNumber}</span>
                </a>
              </div>

              {/* GPS Location Status */}
              <div className="p-4 border border-white/10 rounded-xl bg-[#131C2E] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                    Location Sharing Status
                  </span>
                  <span className="text-xs font-mono font-semibold text-amber-300">
                    {sosRecord?.gpsStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{gpsNotice}</p>
                {sosRecord?.latitude !== undefined && sosRecord?.longitude !== undefined && (
                  <a
                    href={`https://www.google.com/maps?q=${sosRecord.latitude},${sosRecord.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-teal-300 underline"
                  >
                    Open &amp; Share Coordinates on Google Maps ({sosRecord.latitude}, {sosRecord.longitude})
                  </a>
                )}
              </div>

              {/* Notification & Event Recording Honesty Box */}
              <div className="p-4 border border-white/10 bg-[#131C2E] rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    SOS Event ID: <span className="font-mono text-rose-300">{sosRecord?.sosCode}</span>
                  </span>
                  <span className="text-xs text-slate-300 flex items-center gap-1">
                    {sosRecord?.supportNotified ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        Teams Notified
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        Notification Failed
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {sosRecord?.notificationStatusNote}
                </p>
                <p className="text-xs text-slate-400">
                  Recorded actions: {actionsLogged.join(' · ')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
