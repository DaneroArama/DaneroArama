import { ArrowUpRight } from 'lucide-react';
import { CelestialStar, EclipseDisc, OrbitalGlobe } from './EditorialSigils';

interface FutureArcanaCardProps {
  /** Rotate the celestial seals while the card is awake / awakening. */
  spinning?: boolean;
  /** Show the deck's "Consult" affordance instead of the Roman numeral. */
  showConsult?: boolean;
  className?: string;
}

/**
 * Shared XX · The Future card face used by both the circular deck and the
 * oracle opening. Keeping one component guarantees the clicked card and the
 * overlay's flying clone are pixel-identical during the handoff.
 */
export function FutureArcanaCard({
  spinning = false,
  showConsult = false,
  className = '',
}: FutureArcanaCardProps) {
  return (
    <div
      className={`da-card-face absolute inset-0 flex flex-col justify-between border border-[#ece5d5]/85 bg-[#121211] p-3.5 text-left text-[#ece5d5] shadow-[0_28px_70px_rgba(0,0,0,0.82)] transition-colors sm:p-4 ${className}`}
    >
      <div className="flex shrink-0 items-start justify-between">
        <span className="da-editorial text-lg font-bold leading-none sm:text-xl">XX</span>
        <CelestialStar
          points={8}
          className={`h-4 w-4 text-[#ece5d5] sm:h-5 sm:w-5 ${spinning ? 'da-celestial-spin' : ''}`}
        />
      </div>

      <div className="da-halftone-fine relative my-2 flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-hidden rounded-t-full border border-[#ece5d5]/35 bg-[#191918]">
        <EclipseDisc
          className={`h-16 w-16 text-[#ece5d5] sm:h-20 sm:w-20 ${spinning ? 'da-celestial-spin-rev' : ''}`}
        />
        <OrbitalGlobe
          className={`w-24 text-[#ece5d5]/85 sm:w-28 ${spinning ? 'da-celestial-spin' : ''}`}
        />
      </div>

      <div className="flex shrink-0 items-end justify-between gap-2 border-t border-[#ece5d5]/25 pt-2">
        <div>
          <p className="da-editorial text-xs font-bold uppercase tracking-[0.05em] sm:text-sm">
            The Future
          </p>
          <p className="da-mono text-[8px] uppercase tracking-[0.18em] text-[#b8b0a0] sm:text-[9px]">
            22 Major Arcana
          </p>
        </div>
        {showConsult ? (
          <span className="da-mono inline-flex shrink-0 items-center gap-0.5 text-[9px] uppercase tracking-[0.14em] text-[#ece5d5]">
            <span>Consult</span>
            <ArrowUpRight className="h-3 w-3" />
          </span>
        ) : (
          <span className="da-editorial shrink-0 text-xs font-bold tracking-[0.04em] text-[#ece5d5]/80">
            XX
          </span>
        )}
      </div>
    </div>
  );
}
