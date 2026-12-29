import React from 'react';

/**
 * Interlocking double-square hairline corner knot (inspired by museum poster geometry).
 */
export function SquareKnotCorner({
  position,
  className = '',
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  className?: string;
}) {
  const posClass =
    position === 'tl'
      ? 'top-0 left-0'
      : position === 'tr'
      ? 'top-0 right-0 scale-x-[-1]'
      : position === 'bl'
      ? 'bottom-0 left-0 scale-y-[-1]'
      : 'bottom-0 right-0 scale-[-1]';

  return (
    <svg
      viewBox="0 0 48 48"
      className={`pointer-events-none absolute ${posClass} h-9 w-9 sm:h-11 sm:w-11 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M1 48V1H48" stroke="currentColor" strokeWidth="1" />
      <rect x="8" y="8" width="16" height="16" stroke="currentColor" strokeWidth="1" />
      <rect x="1" y="1" width="16" height="16" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * Full-bleed poster border frame with interlocking geometric corner knots.
 */
export function PosterFrame({
  children,
  className = '',
  rounded = false,
}: {
  children: React.ReactNode;
  className?: string;
  rounded?: boolean;
}) {
  return (
    <div
      className={`relative border border-[#ece5d5]/28 ${rounded ? 'rounded-[2rem] sm:rounded-[3rem]' : ''} ${className}`}
    >
      {!rounded && (
        <>
          <SquareKnotCorner position="tl" className="text-[#ece5d5]/55" />
          <SquareKnotCorner position="tr" className="text-[#ece5d5]/55" />
          <SquareKnotCorner position="bl" className="text-[#ece5d5]/55" />
          <SquareKnotCorner position="br" className="text-[#ece5d5]/55" />
        </>
      )}
      {children}
    </div>
  );
}

/**
 * Wireframe latitude/longitude orbital globe sigil.
 */
export function OrbitalGlobe({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 72" className={className} fill="none" aria-hidden="true">
      <ellipse cx="90" cy="36" rx="84" ry="30" stroke="currentColor" strokeWidth="1.35" />
      <ellipse cx="90" cy="36" rx="56" ry="30" stroke="currentColor" strokeWidth="1.15" />
      <ellipse cx="90" cy="36" rx="26" ry="30" stroke="currentColor" strokeWidth="1.05" />
      <line x1="90" y1="6" x2="90" y2="66" stroke="currentColor" strokeWidth="1.2" />
      <line x1="6" y1="36" x2="174" y2="36" stroke="currentColor" strokeWidth="1.15" />
      <path d="M18 22C42 29 138 29 162 22" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.85" />
      <path d="M18 50C42 43 138 43 162 50" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.85" />
    </svg>
  );
}

/**
 * Crisp 4-point or 8-point celestial star burst emblem.
 */
export function CelestialStar({
  points = 8,
  className = '',
}: {
  points?: 4 | 8;
  className?: string;
}) {
  if (points === 4) {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
        <path d="M32 2C34 22 42 30 62 32C42 34 34 42 32 62C30 42 22 34 2 32C22 30 30 22 32 2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 96" className={className} fill="currentColor" aria-hidden="true">
      <path d="M48 2L53 34L80 16L62 43L94 48L62 53L80 80L53 62L48 94L43 62L16 80L34 53L2 48L34 43L16 16L43 34L48 2Z" />
    </svg>
  );
}

/**
 * Ring of five small four-point stars arranged in a sacred compass pentagram.
 */
export function StarRing({ className = '' }: { className?: string }) {
  const angles = [0, 72, 144, 216, 288];
  return (
    <svg viewBox="0 0 80 80" className={className} fill="currentColor" aria-hidden="true">
      {angles.map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const cx = 40 + Math.cos(rad) * 24;
        const cy = 40 + Math.sin(rad) * 24;
        return (
          <path
            key={deg}
            d={`M${cx} ${cy - 8}C${cx + 1} ${cy - 2} ${cx + 2} ${cy - 1} ${cx + 8} ${cy}C${cx + 2} ${cy + 1} ${cx + 1} ${cy + 2} ${cx} ${cy + 8}C${cx - 1} ${cy + 2} ${cx - 2} ${cy + 1} ${cx - 8} ${cy}C${cx - 2} ${cy - 1} ${cx - 1} ${cy - 2} ${cx} ${cy - 8}Z`}
          />
        );
      })}
    </svg>
  );
}

/**
 * Crosshair star reticle emblem (matching right side of poster 1).
 */
export function CrosshairSigil({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="14" stroke="currentColor" strokeWidth="1" />
      <line x1="40" y1="6" x2="40" y2="74" stroke="currentColor" strokeWidth="1" />
      <line x1="6" y1="40" x2="74" y2="40" stroke="currentColor" strokeWidth="1" />
      <path d="M40 4L43 13L52 16L43 19L40 28L37 19L28 16L37 13L40 4Z" fill="currentColor" transform="scale(0.45) translate(48, 0)" />
      <circle cx="40" cy="40" r="2.2" fill="currentColor" />
      <circle cx="19" cy="19" r="2" fill="currentColor" />
      <circle cx="61" cy="19" r="2" fill="currentColor" />
      <circle cx="19" cy="61" r="2" fill="currentColor" />
      <circle cx="61" cy="61" r="2" fill="currentColor" />
    </svg>
  );
}

/**
 * Half-lit eclipse disc (matching poster 2 bottom-right tile).
 */
export function EclipseDisc({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="1.5" />
      <path d="M48 6A42 42 0 0 1 48 90Z" fill="currentColor" />
    </svg>
  );
}

/**
 * Clean editorial barcode strip with deterministic bar weights.
 */
export function EditorialBarcode({ className = '' }: { className?: string }) {
  const widths = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 4, 1, 1, 2, 3, 1, 2, 1];
  let cursor = 2;
  return (
    <svg viewBox="0 0 160 28" className={className} fill="currentColor" aria-hidden="true">
      {widths.map((w, idx) => {
        const x = cursor;
        cursor += w + 2.2;
        if (idx % 2 === 1) return null;
        return <rect key={idx} x={x} y="2" width={w} height="24" />;
      })}
    </svg>
  );
}
