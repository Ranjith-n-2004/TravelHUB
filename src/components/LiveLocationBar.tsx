import { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Navigation } from 'lucide-react';

export interface LiveLocationState {
  status: 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable';
  latitude?: number;
  longitude?: number;
  locationName?: string;
  accuracyMeters?: number;
  updatedAt?: string;
}

interface LiveLocationBarProps {
  location: LiveLocationState;
  showBrand?: boolean;
  onGoHome: () => void;
  onRefreshLocation: () => void;
}

export function LiveLocationBar({
  location,
  showBrand = true,
  onGoHome,
  onRefreshLocation,
}: LiveLocationBarProps) {
  const [cityLabel] = useState('Bengaluru Departure Hub');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((res) => {
          if (res.state === 'granted' && location.status === 'idle') {
            onRefreshLocation();
          }
        })
        .catch(() => {
          // Permissions API optional in some browsers
        });
    }
  }, []);

  return (
    <div
      data-testid="live-location-bar"
      className="bg-[#081610] border-b border-[#D4AF37]/25 text-xs text-[#E8DFCE]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {showBrand && (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="TravelHub Home"
              className="flex items-center gap-2 shrink-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] rounded-md"
            >
              <img
                src="/assets/aistudio/image_827d317e.png"
                alt=""
                className="w-7 h-7 rounded-md object-cover border border-[#D4AF37]/40"
              />
              <span className="font-display text-base font-bold tracking-tight bg-gradient-to-r from-[#F6F0E4] via-[#E5C466] to-[#D4AF37] bg-clip-text text-transparent group-hover:brightness-110 whitespace-nowrap">
                TravelHub
              </span>
            </button>
          )}

          {showBrand && (
            <span aria-hidden="true" className="hidden sm:inline-block h-4 w-px bg-[#D4AF37]/25 shrink-0" />
          )}

          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
            {location.status === 'granted' && location.locationName ? (
              <span className="truncate text-[#F7F2E6]">
                <strong className="hidden sm:inline font-semibold text-[#E5C466]">
                  Live Location:{' '}
                </strong>
                <span className="font-semibold text-[#F7F2E6]">{location.locationName}</span>
              </span>
            ) : location.status === 'locating' ? (
              <span className="truncate text-[#E5C466]">
                <span className="hidden sm:inline">Detecting live location...</span>
                <span className="sm:hidden">Locating...</span>
              </span>
            ) : location.status === 'denied' ? (
              <span className="truncate text-[#E5C466]">GPS off · {cityLabel}</span>
            ) : (
              <span className="truncate text-[#D9D1C1]">
                <span className="hidden sm:inline">Live Location: </span>
                <strong className="text-[#F7F2E6] font-semibold">{cityLabel}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {location.status === 'granted' &&
            location.latitude !== undefined &&
            location.longitude !== undefined && (
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E5C466] hover:text-[#F6DF8F] underline flex items-center gap-1 whitespace-nowrap"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">View Map</span>
                <span className="sm:hidden">Map</span>
              </a>
            )}
          <button
            type="button"
            onClick={onRefreshLocation}
            className="px-2.5 py-1 rounded-md bg-[#112A20] hover:bg-[#183B2D] border border-[#D4AF37]/35 text-[#F7F2E6] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {location.status === 'granted' ? 'Update Location' : 'Share Live Location'}
            </span>
            <span className="sm:hidden">
              {location.status === 'granted' ? 'Update' : 'Use GPS'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
