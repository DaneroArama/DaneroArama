import React from 'react';

interface OrnamentProps {
  className?: string;
}

/**
 * Symmetric gilded arabesque divider placed between major chronicle chapters.
 */
export function ArabesqueDivider({ className = '' }: OrnamentProps) {
  return (
    <div className={`flex items-center justify-center w-full select-none ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-current to-current opacity-40" />
      <svg
        viewBox="0 0 220 36"
        className="mx-3 h-7 w-40 sm:w-52 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Center lotus diamond */}
        <path
          d="M110 4L122 18L110 32L98 18L110 4Z"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M110 10L116 18L110 26L104 18L110 10Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="0.8"
        />
        <circle cx="110" cy="18" r="2.2" fill="currentColor" />

        {/* Left symmetric arabesque scrollwork */}
        <path
          d="M98 18C88 18 82 6 70 6C60 6 54 14 58 20C62 25 70 23 70 17C70 12 64 11 61 14"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M98 18C88 18 82 30 70 30C60 30 54 22 58 16"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
        <path
          d="M54 18C42 18 36 10 22 10C14 10 8 15 4 18C8 21 14 26 22 26C36 26 42 18 54 18Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <circle cx="42" cy="18" r="1.6" fill="currentColor" />
        <circle cx="22" cy="18" r="1.4" fill="currentColor" fillOpacity="0.8" />

        {/* Right symmetric arabesque scrollwork */}
        <path
          d="M122 18C132 18 138 6 150 6C160 6 166 14 162 20C158 25 150 23 150 17C150 12 156 11 159 14"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M122 18C132 18 138 30 150 30C160 30 166 22 162 16"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
        <path
          d="M166 18C178 18 184 10 198 10C206 10 212 15 216 18C212 21 206 26 198 26C184 26 178 18 166 18Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <circle cx="178" cy="18" r="1.6" fill="currentColor" />
        <circle cx="198" cy="18" r="1.4" fill="currentColor" fillOpacity="0.8" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-current to-current opacity-40" />
    </div>
  );
}

/**
 * Corner arabesque filigree bracket positioned inside frames and hero corners.
 */
export function ArabesqueCorner({
  position,
  className = '',
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  className?: string;
}) {
  const rotate =
    position === 'tl'
      ? ''
      : position === 'tr'
      ? 'scale-x-[-1]'
      : position === 'bl'
      ? 'scale-y-[-1]'
      : 'scale-[-1]';

  const anchor =
    position === 'tl'
      ? 'top-2 left-2'
      : position === 'tr'
      ? 'top-2 right-2'
      : position === 'bl'
      ? 'bottom-2 left-2'
      : 'bottom-2 right-2';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`pointer-events-none absolute ${anchor} h-10 w-10 sm:h-12 sm:w-12 ${rotate} ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M4 60V12C4 7.58 7.58 4 12 4H60" stroke="currentColor" strokeWidth="1.25" />
      <path d="M10 48V18C10 13.58 13.58 10 18 10H48" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.65" />
      <path
        d="M4 26C12 26 16 20 16 12C16 18 22 18 26 12C26 22 18 32 4 36"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      <path
        d="M26 4C26 12 20 16 12 16"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.7"
      />
      <circle cx="10.5" cy="10.5" r="2.2" fill="currentColor" />
      <circle cx="56" cy="4" r="1.4" fill="currentColor" fillOpacity="0.8" />
      <circle cx="4" cy="56" r="1.4" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}

/**
 * Full-width engraved radial arabesque halo watermark crest behind epic chapter titles.
 */
export function ArabesqueCrest({ className = '' }: OrnamentProps) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg
      viewBox="0 0 240 240"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="120" cy="120" r="108" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.45" />
      <circle cx="120" cy="120" r="98" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 5" strokeOpacity="0.5" />
      <circle cx="120" cy="120" r="68" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.45" />
      <circle cx="120" cy="120" r="26" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.55" />
      {petals.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 120 120)`}>
          <path
            d="M120 14C132 34 132 50 120 64C108 50 108 34 120 14Z"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeOpacity="0.5"
          />
          <path
            d="M120 26L124 44L120 56L116 44L120 26Z"
            fill="currentColor"
            fillOpacity="0.1"
          />
          <circle cx="120" cy="10" r="1.4" fill="currentColor" fillOpacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Ornate frame wrapper with four corner arabesques.
 */
export function OrnateFrame({
  children,
  tone = 'gold',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'gold' | 'ink';
  className?: string;
}) {
  const cornerColor = tone === 'gold' ? 'text-[#d8ac48]' : 'text-[#9e7420]';
  const borderClass = tone === 'gold' ? 'da-ornate-border' : 'da-ornate-border-light';
  return (
    <div className={`relative ${borderClass} ${className}`}>
      <ArabesqueCorner position="tl" className={cornerColor} />
      <ArabesqueCorner position="tr" className={cornerColor} />
      <ArabesqueCorner position="bl" className={cornerColor} />
      <ArabesqueCorner position="br" className={cornerColor} />
      {children}
    </div>
  );
}

/**
 * Ornamental arabesque emblem for unit / adventurer cards.
 */
export function UnitSigil({
  kind,
  className = '',
}: {
  kind: 'vanguard' | 'artisan' | 'architect' | 'boss';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      {kind === 'vanguard' && (
        <>
          <path d="M32 4L40 24L58 32L40 40L32 60L24 40L6 32L24 24L32 4Z" stroke="currentColor" strokeWidth="1.4" />
          <path d="M32 14L36 28L50 32L36 36L32 50L28 36L14 32L28 28L32 14Z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="32" cy="32" r="4" fill="currentColor" />
        </>
      )}
      {kind === 'artisan' && (
        <>
          <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1.3" />
          <path d="M32 8C42 20 42 44 32 56C22 44 22 20 32 8Z" stroke="currentColor" strokeWidth="1.2" />
          <path d="M8 32C20 22 44 22 56 32C44 42 20 42 8 32Z" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="32" cy="32" r="4" fill="currentColor" />
        </>
      )}
      {kind === 'architect' && (
        <>
          <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" stroke="currentColor" strokeWidth="1.3" />
          <polygon points="32,16 45,24 45,40 32,48 19,40 19,24" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1" />
          <line x1="32" y1="6" x2="32" y2="58" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" />
          <line x1="10" y1="19" x2="54" y2="45" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" />
          <line x1="54" y1="19" x2="10" y2="45" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" />
        </>
      )}
      {kind === 'boss' && (
        <>
          <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
          <path d="M32 4L44 20L60 32L44 44L32 60L20 44L4 32L20 20L32 4Z" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="32" cy="32" r="10" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.2" />
          <circle cx="32" cy="32" r="3.5" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
