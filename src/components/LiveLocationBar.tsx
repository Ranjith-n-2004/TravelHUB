import { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Navigation } from 'lucide-react';

export interface LiveLocationState {
  status: 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable';
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  updatedAt?: string;
}

interface LiveLocationBarProps {
  location: LiveLocationState;
  onRefreshLocation: () => void;
}

export function LiveLocationBar({ location, onRefreshLocation }: LiveLocationBarProps) {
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
      className="bg-[#0B1120] border-b border-white/10 text-xs text-slate-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" aria-hidden="true" />
          {location.status === 'granted' &&
          location.latitude !== undefined &&
          location.longitude !== undefined ? (
            <span className="truncate font-mono tabular-nums text-slate-100">
              Live: {location.latitude.toFixed(4)}° N, {location.longitude.toFixed(4)}° E
              <span className="hidden sm:inline">
                {location.accuracyMeters ? ` (±${Math.round(location.accuracyMeters)}m)` : ''}
                {location.updatedAt ? ` · Updated ${location.updatedAt}` : ''}
              </span>
            </span>
          ) : location.status === 'locating' ? (
            <span className="truncate text-cyan-300">Detecting live GPS...</span>
          ) : location.status === 'denied' ? (
            <span className="truncate text-amber-300">
              GPS off · {cityLabel}
            </span>
          ) : (
            <span className="truncate text-slate-300">
              Live Location: <strong className="text-white font-semibold">{cityLabel}</strong>
              <span className="hidden sm:inline"> (Enable GPS for live coordinates)</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {location.status === 'granted' &&
            location.latitude !== undefined &&
            location.longitude !== undefined && (
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 hover:text-cyan-200 underline flex items-center gap-1 whitespace-nowrap"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">View Map</span>
                <span className="sm:hidden">Map</span>
              </a>
            )}
          <button
            type="button"
            onClick={onRefreshLocation}
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-3 h-3 text-teal-400" aria-hidden="true" />
            <span className="hidden sm:inline">
              {location.status === 'granted' ? 'Update GPS' : 'Share Live Location'}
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
