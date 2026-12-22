import { useState } from 'react';
import { Dumbbell } from 'lucide-react';

interface SafeImageProps {
  src: string | null;
  alt: string;
  label?: string;
  className?: string;
  variant?: 'default' | 'shoulder' | 'arms';
}

export function SafeImage({
  src,
  alt,
  label,
  className = 'w-full h-full object-cover',
  variant = 'default',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#14171A] ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 320 200"
          className="absolute inset-0 h-full w-full opacity-30"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`fz-grad-${variant}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A3FF12" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#111315" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill={`url(#fz-grad-${variant})`} />
          {variant === 'shoulder' ? (
            <>
              <circle cx="160" cy="100" r="64" fill="none" stroke="#A3FF12" strokeWidth="1.2" opacity="0.5" />
              <path d="M88 135 L160 56 L232 135" fill="none" stroke="#F4F5F6" strokeWidth="1.5" opacity="0.45" />
              <line x1="100" y1="100" x2="220" y2="100" stroke="#A3FF12" strokeWidth="1" opacity="0.35" />
            </>
          ) : variant === 'arms' ? (
            <>
              <path d="M70 150 Q160 40 250 150" fill="none" stroke="#A3FF12" strokeWidth="1.4" opacity="0.5" />
              <circle cx="160" cy="96" r="46" fill="none" stroke="#F4F5F6" strokeWidth="1.2" opacity="0.35" />
            </>
          ) : (
            <>
              <line x1="0" y1="40" x2="320" y2="40" stroke="#F4F5F6" strokeWidth="0.6" opacity="0.2" />
              <line x1="0" y1="100" x2="320" y2="100" stroke="#A3FF12" strokeWidth="0.8" opacity="0.3" />
              <line x1="0" y1="160" x2="320" y2="160" stroke="#F4F5F6" strokeWidth="0.6" opacity="0.2" />
            </>
          )}
        </svg>
        <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
          <Dumbbell className="h-6 w-6 text-[#A3FF12]" aria-hidden="true" />
          {label && (
            <span className="font-display text-lg font-bold tracking-wide text-[#F4F5F6]">
              {label}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
