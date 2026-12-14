import { useState } from 'react';
import { Compass } from 'lucide-react';

interface DestinationArtworkProps {
  imageUrl?: string;
  alt: string;
  title: string;
  subtitle?: string;
  accentTone?: string;
  className?: string;
}

export function DestinationArtwork({
  imageUrl,
  alt,
  title,
  subtitle,
  accentTone = 'from-[#123526] to-[#081610]',
  className = 'w-full h-48',
}: DestinationArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#081711] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${accentTone} text-white flex flex-col justify-between p-4 ${className}`}
      role="img"
      aria-label={alt}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 220"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 160 Q 70 110 140 145 T 280 120 T 400 140 L 400 220 L 0 220 Z"
          fill="currentColor"
        />
        <path
          d="M0 185 Q 95 145 190 175 T 400 165 L 400 220 L 0 220 Z"
          fill="currentColor"
          opacity="0.6"
        />
      </svg>
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-xs font-medium tracking-wide text-white/80">
          {subtitle || 'Karnataka & South India'}
        </span>
        <Compass className="w-4 h-4 text-white/80" aria-hidden="true" />
      </div>
      <div className="relative z-10">
        <p className="font-display text-lg font-semibold leading-tight text-white">{title}</p>
      </div>
    </div>
  );
}
