import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { ArrowUpRight, RotateCcw, X } from 'lucide-react';
import { MAJOR_ARCANA, type MajorArcanaCard } from '../content/majorArcana';
import {
  buildThreeCardReading,
  computeFanCardPose,
  shuffleDeck,
  SPREAD_SLOTS,
} from '../scene/tarotSpread';
import {
  CelestialStar,
  EclipseDisc,
  EditorialBarcode,
  SquareKnotCorner,
} from './EditorialSigils';
import { lockSmoothScroll, unlockSmoothScroll } from '../lib/smoothScroll';
import { FutureArcanaCard } from './FutureArcanaCard';
import { WhiteFloodCanvas } from './WhiteFloodCanvas';

export type OraclePhase =
  | 'awakening'
  | 'shuffle'
  | 'choice'
  | 'revelation'
  | 'unwritten';

type ArrivalStage = 'launch' | 'flood' | 'settled';

interface FutureOracleOverlayProps {
  open: boolean;
  /** Screen rectangle of the Future card the visitor clicked in the deck. */
  originRect?: DOMRect | null;
  onClose: () => void;
  onConnect: () => void;
}

const CARD_ASPECT = 0.66;
const FLIGHT_MS = 1150;
const FLOOD_DELAY_MS = 420;
const FLOOD_MS = 5000;
const SETTLE_AT_MS = FLOOD_DELAY_MS + FLOOD_MS + 120;
const AUTO_SHUFFLE_AT_MS = 12000;

const AWAKEN_WORDS = ['What', 'does', 'your', 'future', 'hold?'] as const;

type OrbitBodyKind = 'star4' | 'star8' | 'moon';

const ORBIT_RINGS: Array<{
  factor: number;
  duration: number;
  delay: number;
  dir: 'normal' | 'reverse';
  bodies: Array<{ angle: number; kind: OrbitBodyKind }>;
}> = [
  {
    factor: 0.58,
    duration: 29,
    delay: -6,
    dir: 'normal',
    bodies: [
      { angle: 36, kind: 'moon' },
      { angle: 216, kind: 'star4' },
    ],
  },
  {
    factor: 0.73,
    duration: 41,
    delay: -19,
    dir: 'reverse',
    bodies: [
      { angle: 128, kind: 'star8' },
      { angle: 308, kind: 'moon' },
    ],
  },
  {
    factor: 0.87,
    duration: 33,
    delay: -11,
    dir: 'normal',
    bodies: [
      { angle: 252, kind: 'star4' },
      { angle: 72, kind: 'star8' },
    ],
  },
  {
    factor: 1,
    duration: 49,
    delay: -27,
    dir: 'reverse',
    bodies: [
      { angle: 12, kind: 'moon' },
      { angle: 192, kind: 'star4' },
    ],
  },
];

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function CrescentMoon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
      <path d="M45 7C28 11 17 23 17 37c0 11 8 19 19 20-10-6-14-14-14-22 0-10 7-19 23-28Z" />
    </svg>
  );
}

function OrbitBody({
  kind,
  outer,
  angle,
}: {
  kind: OrbitBodyKind;
  outer: boolean;
  angle: number;
}) {
  const sizeClass =
    kind === 'moon'
      ? outer
        ? 'h-6 w-6 sm:h-8 sm:w-8'
        : 'h-5 w-5 sm:h-6 sm:w-6'
      : kind === 'star8'
      ? outer
        ? 'h-5 w-5 sm:h-7 sm:w-7'
        : 'h-4 w-4 sm:h-5 sm:w-5'
      : outer
      ? 'h-4 w-4 sm:h-6 sm:w-6'
      : 'h-3.5 w-3.5 sm:h-4 sm:w-4';

  return (
    <div className="da-orbit-arm" style={{ '--orbit-angle': `${angle}deg` } as CSSProperties}>
      <div className="da-orbit-body">
        <div className="da-orbit-body-inner">
          <span
            className="da-orbit-icon"
            style={{ transform: `rotate(${-angle}deg)` }}
          >
            {kind === 'moon' ? (
              <CrescentMoon className={`${sizeClass} text-[#161614]`} />
            ) : (
              <CelestialStar
                points={kind === 'star8' ? 8 : 4}
                className={`${sizeClass} text-[#161614]`}
              />
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-viewport cinematic 22 Major Arcana fortune teller experience.
 * Opening: the clicked XX · The Future card flies into the centre while a
 * white-fire / liquid flood rises behind it, then "What does your future hold?"
 * resolves with stars and crescent moons orbiting the card.
 * Reading: shuffle -> pick 3 -> flip the real tarot JPG faces -> plain-English takeaway.
 */
export function FutureOracleOverlay({
  open,
  originRect = null,
  onClose,
  onConnect,
}: FutureOracleOverlayProps) {
  const [phase, setPhase] = useState<OraclePhase>('awakening');
  const [arrivalStage, setArrivalStage] = useState<ArrivalStage>(() =>
    prefersReducedMotion() ? 'settled' : 'launch'
  );
  const [deck, setDeck] = useState<MajorArcanaCard[]>(() => shuffleDeck(MAJOR_ARCANA));
  const [shuffleStage, setShuffleStage] = useState<'behind' | 'riffle' | 'fan'>('behind');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [flippedCount, setFlippedCount] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const timersRef = useRef<number[]>([]);
  const selectedIdsRef = useRef<string[]>([]);
  const cardShellRef = useRef<HTMLDivElement>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const reduced = prefersReducedMotion();

  const isMobile = viewport.w < 768;

  // Responsive target geometry for the awakened Future card and orbit rings.
  const targetCardH = Math.round(
    isMobile
      ? Math.min(390, Math.max(258, viewport.h * 0.38))
      : Math.min(438, Math.max(300, viewport.h * 0.43))
  );
  const targetCardW = Math.round(targetCardH * CARD_ASPECT);
  const orbitDiameter = Math.round(
    Math.min(
      viewport.w * (isMobile ? 0.94 : 0.9),
      viewport.h * (isMobile ? 0.64 : 0.72),
      targetCardH * 2.3
    )
  );

  const beginShuffle = useCallback(() => {
    clearTimers();
    selectedIdsRef.current = [];
    setSelectedIds([]);
    setFlippedCount(0);
    setHoveredId(null);
    setDeck(shuffleDeck(MAJOR_ARCANA));
    setPhase('shuffle');
    setShuffleStage('behind');

    if (reduced) {
      setShuffleStage('fan');
      setPhase('choice');
      return;
    }

    schedule(() => setShuffleStage('riffle'), 360);
    schedule(() => setShuffleStage('fan'), 1350);
    schedule(() => setPhase('choice'), 1900);
  }, [clearTimers, reduced, schedule]);

  // Keep viewport measurements fresh so the target card and orbits adapt cleanly.
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Warm the 22 tarot JPGs while the Future card awakens so flips are instant.
  useEffect(() => {
    if (!open) return;
    MAJOR_ARCANA.forEach((card) => {
      const img = new Image();
      img.src = encodeURI(card.image);
    });
  }, [open]);

  // Reset and play the full opening sequence whenever the oracle opens.
  useEffect(() => {
    if (!open) {
      clearTimers();
      return;
    }

    selectedIdsRef.current = [];
    setSelectedIds([]);
    setFlippedCount(0);
    setHoveredId(null);
    setDeck(shuffleDeck(MAJOR_ARCANA));
    setPhase('awakening');
    setArrivalStage('launch');
    setShuffleStage('behind');

    if (reduced) {
      setArrivalStage('settled');
    } else {
      // 0ms: the clicked Future card flies to centre over the retracting deck.
      // 420ms: white fire / liquid begins rising behind the card.
      // ~5540ms: the flood lands on paper-white and the orbit scene wakes up.
      schedule(() => setArrivalStage('flood'), FLOOD_DELAY_MS);
      schedule(() => setArrivalStage('settled'), SETTLE_AT_MS);
      schedule(() => beginShuffle(), AUTO_SHUFFLE_AT_MS);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      clearTimers();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, beginShuffle, clearTimers, onClose, reduced, schedule]);

  // Pause Lenis while the oracle is open; the overlay handles its own scrolling.
  useEffect(() => {
    if (!open) return;
    lockSmoothScroll();
    return () => unlockSmoothScroll();
  }, [open]);

  // FLIP handoff: start the overlay's Future card at the deck card's exact screen
  // rectangle, then let it grow into the centre of the awakening stage.
  useLayoutEffect(() => {
    if (!open) return;
    const el = cardShellRef.current;
    if (!el) return;

    if (reduced || !originRect) {
      el.style.transition = 'none';
      el.style.transform = 'translate3d(0, 0, 0) scale(1)';
      return;
    }

    const target = el.getBoundingClientRect();
    if (target.width <= 0 || target.height <= 0) return;

    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    const targetCx = target.left + target.width / 2;
    const targetCy = target.top + target.height / 2;
    const scaleX = originRect.width / target.width;
    const scaleY = originRect.height / target.height;

    el.style.transition = 'none';
    el.style.transformOrigin = 'center center';
    el.style.transform = `translate3d(${originCx - targetCx}px, ${
      originCy - targetCy
    }px, 0) scale(${scaleX}, ${scaleY})`;
    // Force the starting rectangle to paint before starting the transition.
    void el.offsetWidth;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        el.style.transition = `transform ${FLIGHT_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`;
        el.style.transform = 'translate3d(0, 0, 0) scale(1)';
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [open, originRect, reduced]);

  // Trigger staggered 3D card flips once entering Revelation.
  useEffect(() => {
    if (!open || phase !== 'revelation') return;
    setFlippedCount(0);

    if (reduced) {
      setFlippedCount(3);
      return;
    }

    schedule(() => setFlippedCount(1), 420);
    schedule(() => setFlippedCount(2), 1100);
    schedule(() => setFlippedCount(3), 1780);
    schedule(() => setPhase('unwritten'), 3200);
  }, [open, phase, reduced, schedule]);

  const handleSelectFanCard = (cardId: string) => {
    if (phase !== 'choice') return;
    if (selectedIdsRef.current.includes(cardId) || selectedIdsRef.current.length >= 3) return;

    const next = [...selectedIdsRef.current, cardId];
    selectedIdsRef.current = next;
    setSelectedIds(next);
    setHoveredId(null);

    if (next.length === 3) {
      schedule(() => {
        setPhase('revelation');
      }, reduced ? 0 : 620);
    }
  };

  const selectedCards = useMemo(
    () =>
      selectedIds
        .map((id) => deck.find((c) => c.id === id))
        .filter((c): c is MajorArcanaCard => Boolean(c)),
    [deck, selectedIds]
  );

  const reading = useMemo(() => {
    if (selectedCards.length !== 3) return null;
    return buildThreeCardReading([selectedCards[0], selectedCards[1], selectedCards[2]]);
  }, [selectedCards]);

  if (!open) return null;

  const isAwakening = phase === 'awakening';
  const arrived = isAwakening && arrivalStage === 'settled';
  const covered = !isAwakening || arrivalStage === 'settled';
  const showFan = phase === 'shuffle' || phase === 'choice';
  const showSpread = phase === 'revelation' || phase === 'unwritten';

  const stepLabel =
    phase === 'awakening'
      ? '02 · The Awakening'
      : phase === 'shuffle'
      ? '03 · The Shuffle'
      : phase === 'choice'
      ? '04 · The Choice'
      : phase === 'revelation'
      ? '05 · The Revelation'
      : '06 · Your Reading';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="The Future 22 Major Arcana fortune reading"
      data-lenis-prevent
      data-oracle-phase={phase}
      data-arrival-stage={arrivalStage}
      className={`da-no-scrollbar fixed inset-0 z-50 flex flex-col justify-between overflow-x-hidden ${
        isAwakening ? 'overflow-y-hidden' : 'overflow-y-auto'
      } ${
        covered ? 'bg-[#f6f2e8] text-[#161614]' : 'bg-transparent text-[#161614]'
      }`}
    >
      {/* Dim the busy deck page behind the title/card before the flood covers it */}
      {isAwakening && arrivalStage !== 'settled' && (
        <div aria-hidden="true" className="da-awake-scrim pointer-events-none fixed inset-0 z-0" />
      )}

      {/* White-fire / liquid flood rising behind the Future card */}
      {isAwakening && arrivalStage !== 'settled' && (
        <WhiteFloodCanvas active={arrivalStage === 'flood'} durationMs={FLOOD_MS} />
      )}

      {/* Persistent minimal top chrome (fades in once the flood covers the page) */}
      <div
        aria-hidden={!covered}
        className={`sticky top-0 z-40 flex items-center justify-between border-b border-[#161614]/15 bg-[#f6f2e8] px-5 py-4 text-[#161614] transition-all duration-700 sm:px-10 lg:px-14 ${
          covered ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        <div className="da-mono flex items-center gap-3 text-[10px] uppercase tracking-[0.22em] sm:text-[11px]">
          <CelestialStar points={8} className="h-4 w-4 text-[#161614]" />
          <span key={stepLabel} className="da-text-swap">
            {stepLabel}
          </span>
          {phase === 'choice' && (
            <span className="opacity-65">· {selectedIds.length} / 3</span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close fortune reading and return to deck"
          className="da-mono group inline-flex min-h-[38px] cursor-pointer items-center gap-2 border border-[#161614]/40 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#161614] transition-all duration-300 hover:bg-[#161614] hover:text-[#f6f2e8] active:scale-95"
        >
          <span>Close</span>
          <X className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
        </button>
      </div>

      {/* Main phase stage — intentionally no z-index so the awakening title can
          blend (difference) with the WebGL flood passing behind it. */}
      <div
        className={`relative flex w-full flex-1 flex-col items-center px-4 sm:px-10 lg:px-14 ${
          showSpread ? 'justify-start py-4 sm:py-5' : 'justify-center py-6 sm:py-8'
        }`}
      >
        {/* Subtle concentric orbital hairline rings behind ritual phases */}
        {!isAwakening && (
          <svg
            aria-hidden="true"
            viewBox="0 0 800 800"
            className="pointer-events-none fixed left-1/2 top-1/2 h-auto w-[115vmin] max-w-[980px] -translate-x-1/2 -translate-y-1/2 text-[#161614]/[0.07]"
          >
            <circle cx="400" cy="400" r="360" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="400" cy="400" r="275" fill="none" stroke="currentColor" strokeWidth="0.9" />
            <circle cx="400" cy="400" r="190" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </svg>
        )}

        {/* PHASE 02 — THE AWAKENING: flying Future card, flood, then orbiting cosmos */}
        {isAwakening && (
          <div className="relative flex w-full max-w-5xl flex-col items-center justify-center gap-5 text-center sm:gap-7">
            {/* Already present from the first frame: words reveal as the fluid
                rises, and difference-blending flips the ink from light to dark
                exactly where the white flood passes behind each letter. */}
            <div className="da-awake-copy relative z-30 space-y-2.5 sm:space-y-3">
              <p className="da-awake-kicker da-mono text-[10px] uppercase tracking-[0.28em] sm:text-[11px]">
                XX · The Future Awakens
              </p>
              <h2 className="da-poster text-[clamp(1.85rem,5.2vw,4.15rem)] uppercase leading-[1.04] tracking-[0.03em]">
                {AWAKEN_WORDS.map((word, i) => (
                  <span key={word}>
                    {i > 0 ? ' ' : ''}
                    <span className="inline-block overflow-hidden pb-[0.09em] align-bottom -mb-[0.09em]">
                      <span
                        className="da-awake-word inline-block"
                        style={{ '--word-i': i } as CSSProperties}
                      >
                        {word}
                      </span>
                    </span>
                  </span>
                ))}
              </h2>
            </div>

            {/* Card + rotating stars & crescent moons stage */}
            <div
              className="relative z-20"
              style={{ width: `${targetCardW}px`, height: `${targetCardH}px` }}
            >
              {/* Orbit system fades in once the white flood settles */}
              <div
                aria-hidden="true"
                className={`da-orbit-system pointer-events-none transition-all duration-[1200ms] ease-out ${
                  arrived ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
                }`}
              >
                <div
                  className="da-orbit-halo"
                  style={{
                    width: `${Math.round(targetCardH * 1.9)}px`,
                    height: `${Math.round(targetCardH * 1.9)}px`,
                  }}
                />
                {ORBIT_RINGS.map((ring, ringIdx) => (
                  <div
                    key={ringIdx}
                    className="da-orbit-ring"
                    data-dir={ring.dir}
                    style={
                      {
                        '--orbit-d': `${Math.round(orbitDiameter * ring.factor)}px`,
                        '--orbit-duration': `${ring.duration}s`,
                        '--orbit-delay': `${ring.delay}s`,
                      } as CSSProperties
                    }
                  >
                    {ring.bodies.map((body) => (
                      <OrbitBody
                        key={`${ringIdx}-${body.angle}`}
                        kind={body.kind}
                        outer={ring.factor >= 0.85}
                        angle={body.angle}
                      />
                    ))}
                  </div>
                ))}
              </div>

              {/* The clicked Future card, FLIP-handing off from the deck */}
              <div
                ref={cardShellRef}
                className="relative z-20 h-full w-full will-change-transform"
              >
                <FutureArcanaCard
                  spinning={arrivalStage !== 'launch'}
                  showConsult={arrivalStage === 'launch'}
                  className="!shadow-[0_36px_110px_rgba(22,22,20,0.3)]"
                />
              </div>
            </div>

            <div
              className={`relative z-30 ${
                arrived ? 'da-tarot-fade-up' : 'pointer-events-none opacity-0'
              }`}
              style={arrived ? { animationDelay: '260ms' } : undefined}
            >
              <button
                type="button"
                onClick={beginShuffle}
                className="da-micro-link da-mono group cursor-pointer text-[10px] uppercase tracking-[0.24em] text-[#3a362f] underline decoration-[#161614]/35 underline-offset-8 transition-colors hover:text-[#161614] hover:decoration-[#161614] sm:text-[11px]"
              >
                <span>Draw the 22 Cards</span>
                <span className="da-micro-arrow ml-1.5 inline-block" aria-hidden="true">
                  →
                </span>
              </button>
            </div>
          </div>
        )}

        {/* PHASE 03 & 04 — THE SHUFFLE & THE CHOICE */}
        {showFan && (
          <div className="relative z-10 flex w-full max-w-6xl flex-col items-center justify-between gap-6 sm:gap-8">
            <div key={`${phase}-${selectedIds.length}`} className="da-enter-rise space-y-2 text-center">
              <p className="da-mono text-[10px] uppercase tracking-[0.26em] text-[#5e584d]">
                {phase === 'shuffle'
                  ? 'Major Arcana · Shuffling'
                  : 'Trust Your Instinct'}
              </p>
              <h2 className="da-editorial text-2xl font-bold uppercase tracking-[0.04em] text-[#161614] sm:text-4xl">
                {phase === 'shuffle'
                  ? 'The Deck Emerges'
                  : selectedIds.length === 0
                  ? 'Choose Your First Card'
                  : selectedIds.length === 1
                  ? 'Choose Your Second Card'
                  : selectedIds.length === 2
                  ? 'Choose Your Final Card'
                  : 'The Spread Is Sealed'}
              </h2>
            </div>

            {/* 3 Spread slots receiving chosen cards */}
            <div className="grid w-full max-w-[460px] grid-cols-3 gap-3 sm:gap-6">
              {SPREAD_SLOTS.map((slot, i) => {
                const chosen = selectedCards[i];
                return (
                  <div
                    key={slot.key}
                    className={`flex h-20 flex-col items-center justify-center border transition-all duration-500 sm:h-24 ${
                      chosen
                        ? 'da-seal-pop border-[#161614] bg-[#161614] text-[#f6f2e8] shadow-[0_14px_34px_rgba(22,22,20,0.18)]'
                        : 'border-dashed border-[#161614]/30 bg-[#f6f2e8]/50 text-[#5e584d]'
                    }`}
                  >
                    <span className="da-mono text-[9px] uppercase tracking-[0.16em]">
                      {slot.roman} · {slot.label}
                    </span>
                    {chosen ? (
                      <span className="da-editorial mt-1 text-xs uppercase tracking-[0.06em] sm:text-sm">
                        Sealed
                      </span>
                    ) : (
                      <span className="da-italic mt-1 px-1.5 text-center text-[10px] leading-tight text-[#5e584d] sm:text-[11px]">
                        {slot.hint}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mobile: 22 cards laid out as an easy-tap 11-per-row grid (2 rows) */}
            {isMobile ? (
              <div className="relative grid w-[calc(100vw-16px)] grid-cols-11 gap-x-[3px] gap-y-2.5 py-1">
                {deck.map((card, idx) => {
                  const isPicked = selectedIds.includes(card.id);
                  const isHovered = hoveredId === card.id && !isPicked && phase === 'choice';

                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-tarot-pick={idx}
                      disabled={phase !== 'choice' || isPicked || selectedIds.length >= 3}
                      onMouseEnter={() => setHoveredId(card.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
                      onFocus={() => setHoveredId(card.id)}
                      onBlur={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
                      onClick={() => handleSelectFanCard(card.id)}
                      aria-label={`Select mystery card ${idx + 1} of 22`}
                      className={`relative flex aspect-[2/3] w-full cursor-pointer flex-col items-center justify-between border p-[2px] transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161614] ${
                        isPicked
                          ? 'pointer-events-none scale-75 opacity-0'
                          : shuffleStage === 'behind'
                          ? 'scale-90 opacity-0'
                          : isHovered
                          ? 'border-[#161614] bg-[#242422] shadow-[0_10px_22px_rgba(0,0,0,0.5)]'
                          : 'border-[#ece5d5]/45 bg-[#191918] shadow-[0_6px_14px_rgba(0,0,0,0.35)]'
                      }`}
                      style={{
                        transform:
                          shuffleStage === 'riffle'
                            ? `translate3d(${idx % 2 === 0 ? -3 : 3}px, ${
                                idx % 2 === 0 ? -4 : 4
                              }px, 0)`
                            : undefined,
                        zIndex: isHovered ? 30 : 1,
                      }}
                    >
                      <div className="relative flex h-full w-full flex-col items-center justify-between border border-[#ece5d5]/24 p-[2px]">
                        <span className="da-mono text-[5px] leading-none uppercase tracking-[0.08em] text-[#ece5d5]/55">
                          D·A
                        </span>
                        <CelestialStar
                          points={8}
                          className={`h-2.5 w-2.5 transition-colors ${
                            isHovered ? 'text-[#ece5d5]' : 'text-[#ece5d5]/70'
                          }`}
                        />
                        <span className="da-mono text-[5px] leading-none uppercase tracking-[0.08em] text-[#ece5d5]/45">
                          ✦
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Desktop: sweeping 22-card fan stage */
              <div className="relative flex h-[280px] w-full items-center justify-center overflow-visible sm:h-[340px]">
                {/* Central XX · The Future card fading behind the emerging 22 cards */}
                <div
                  aria-hidden="true"
                  className={`da-card-float pointer-events-none absolute flex h-[170px] w-[112px] flex-col items-center justify-center border border-[#161614]/25 bg-[#f1ece0] shadow-[0_18px_46px_rgba(22,22,20,0.12)] transition-all duration-700 sm:h-[214px] sm:w-[140px] ${
                    shuffleStage === 'behind'
                      ? 'scale-110 opacity-100'
                      : 'scale-90 opacity-15'
                  }`}
                >
                  <EclipseDisc className="h-10 w-10 text-[#161614]/65" />
                </div>

                {deck.map((card, idx) => {
                  const isPicked = selectedIds.includes(card.id);
                  const isHovered = hoveredId === card.id && !isPicked && phase === 'choice';

                  const spreadFactor = shuffleStage === 'fan' ? 1 : shuffleStage === 'riffle' ? 0.36 : 0;
                  const pose = computeFanCardPose(idx, deck.length, spreadFactor, false);

                  // Subtle alternating vertical offset during riffle shuffle beat
                  const riffleJitterY =
                    shuffleStage === 'riffle' ? (idx % 2 === 0 ? -24 : 24) : 0;
                  const riffleJitterX =
                    shuffleStage === 'riffle' ? (idx % 2 === 0 ? -18 : 18) : 0;

                  const liftY = isHovered ? -34 : isPicked ? -120 : 0;
                  const cardW = 104;
                  const cardH = 168;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-tarot-pick={idx}
                      disabled={phase !== 'choice' || isPicked || selectedIds.length >= 3}
                      onMouseEnter={() => setHoveredId(card.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
                      onFocus={() => setHoveredId(card.id)}
                      onBlur={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
                      onClick={() => handleSelectFanCard(card.id)}
                      aria-label={`Select mystery card ${idx + 1} of 22`}
                      className={`absolute left-1/2 top-1/2 flex cursor-pointer flex-col items-center justify-between border p-1.5 transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ece5d5] sm:p-2 ${
                        isPicked
                          ? 'pointer-events-none opacity-0 duration-500'
                          : isHovered
                          ? 'border-[#ece5d5] bg-[#242422] shadow-[0_20px_48px_rgba(0,0,0,0.9)] duration-200'
                          : 'border-[#ece5d5]/45 bg-[#191918] shadow-[0_12px_28px_rgba(0,0,0,0.72)]'
                      }`}
                      style={{
                        width: `${cardW}px`,
                        height: `${cardH}px`,
                        marginLeft: `${-cardW / 2}px`,
                        marginTop: `${-cardH / 2 - 14}px`,
                        transform: `translate3d(${Math.round(pose.x + riffleJitterX)}px, ${Math.round(
                          pose.y + riffleJitterY + liftY
                        )}px, 0) rotate(${pose.rotateDeg.toFixed(1)}deg)`,
                        zIndex: isHovered ? 60 : pose.zIndex,
                      }}
                    >
                      <div className="relative flex h-full w-full flex-col items-center justify-between border border-[#ece5d5]/24 p-1 sm:p-1.5">
                        <span className="da-mono text-[6px] uppercase tracking-[0.2em] text-[#ece5d5]/55 sm:text-[8px]">
                          D·A
                        </span>
                        <CelestialStar
                          points={8}
                          className={`h-4 w-4 transition-colors sm:h-7 sm:w-7 ${
                            isHovered ? 'text-[#ece5d5]' : 'text-[#ece5d5]/70'
                          }`}
                        />
                        <span className="da-mono text-[6px] uppercase tracking-[0.16em] text-[#ece5d5]/45 sm:text-[7px]">
                          ✦
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="da-mono text-[10px] uppercase tracking-[0.22em] text-[#5e584d]">
              22 Major Arcana · Three Card Spread
            </p>
          </div>
        )}

        {/* PHASE 05 & 06 — THE REVELATION & THE UNWRITTEN */}
        {showSpread && selectedCards.length === 3 && reading && (
          <div className="relative z-10 my-auto flex w-full max-w-5xl flex-col items-center gap-4 sm:gap-5">
            <div key={phase} className="da-enter-rise space-y-1 text-center">
              <p className="da-mono text-[10px] uppercase tracking-[0.26em] text-[#5e584d]">
                {phase === 'revelation' ? 'Revealing Your Cards' : 'Your Reading'}
              </p>
              <h2 className="da-editorial text-xl font-bold uppercase tracking-[0.04em] text-[#161614] sm:text-3xl">
                The Path · The Trial · The Horizon
              </h2>
            </div>

            {/* 3-Card 3D flipping spread revealing the real tarot JPG artwork */}
            <div className="da-perspective grid w-full max-w-[780px] grid-cols-1 items-start gap-6 sm:grid-cols-3 sm:gap-6">
              {reading.threads.map((thread, i) => {
                const isRevealed = flippedCount > i || phase === 'unwritten';
                return (
                  <div key={thread.slot} className="flex flex-col items-center gap-2.5">
                    <div className="space-y-0.5 text-center">
                      <span className="da-mono block text-[10px] uppercase tracking-[0.24em] text-[#5e584d]">
                        {thread.roman} · {thread.label}
                      </span>
                      <span className="da-italic block text-[11px] leading-tight text-[#5e584d]">
                        {thread.hint}
                      </span>
                    </div>

                    <div
                      className="da-card-3d group/card relative aspect-[840/1441] w-full max-w-[176px] transition-transform duration-700 sm:max-w-[214px]"
                      style={{
                        transform: isRevealed ? 'rotateY(0deg)' : 'rotateY(180deg)',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    >
                      {/* Front revealed face — hand-inked tarot JPG */}
                      <div className="da-card-face absolute inset-0 overflow-hidden border border-[#161614]/70 bg-white p-1.5 shadow-[0_22px_58px_rgba(22,22,20,0.22)] transition-shadow duration-500 group-hover/card:shadow-[0_28px_68px_rgba(22,22,20,0.3)]">
                        <img
                          src={encodeURI(thread.card.image)}
                          alt={`${thread.card.name} tarot card`}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/card:scale-[1.025]"
                          draggable={false}
                        />
                      </div>

                      {/* Back face before 3D flip */}
                      <div className="da-card-face da-card-back absolute inset-0 flex flex-col items-center justify-between border border-[#ece5d5]/55 bg-[#191918] p-3 text-[#ece5d5] shadow-[0_22px_58px_rgba(0,0,0,0.75)]">
                        <div className="relative flex h-full w-full flex-col items-center justify-between border border-[#ece5d5]/28 p-3">
                          <SquareKnotCorner position="tl" className="!h-4 !w-4 text-[#ece5d5]/50" />
                          <SquareKnotCorner position="tr" className="!h-4 !w-4 text-[#ece5d5]/50" />
                          <SquareKnotCorner position="bl" className="!h-4 !w-4 text-[#ece5d5]/50" />
                          <SquareKnotCorner position="br" className="!h-4 !w-4 text-[#ece5d5]/50" />
                          <span className="da-mono text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/55">
                            Arcana
                          </span>
                          <CelestialStar points={8} className="h-10 w-10 text-[#ece5d5]/80" />
                          <span className="da-mono text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/55">
                            {thread.roman}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-full max-w-[248px] space-y-1 text-center ${
                        isRevealed ? 'da-caption-enter' : 'opacity-0'
                      }`}
                      style={
                        isRevealed ? { animationDelay: `${140 + i * 70}ms` } : undefined
                      }
                    >
                      <h3 className="da-editorial text-sm font-bold uppercase tracking-[0.04em] text-[#161614] sm:text-base">
                        {thread.card.name}
                      </h3>
                      <p className="da-mono text-[9px] uppercase tracking-[0.18em] text-[#5e584d]">
                        {thread.card.keywords.join(' · ')}
                      </p>
                      <p className="da-italic pt-1.5 text-xs leading-relaxed text-[#3a362f] sm:text-[13px]">
                        {isRevealed ? thread.line : '\u00a0'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Skip straight to final synthesis during revelation */}
            {phase === 'revelation' && (
              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  setFlippedCount(3);
                  setPhase('unwritten');
                }}
                className="da-micro-link da-mono group cursor-pointer text-[10px] uppercase tracking-[0.22em] text-[#5e584d] transition-colors hover:text-[#161614]"
              >
                <span>Reveal Reading</span>
                <span className="da-micro-arrow ml-1.5 inline-block" aria-hidden="true">
                  →
                </span>
              </button>
            )}

            {/* PHASE 06 — Final reading & subtle invitation to connect */}
            {phase === 'unwritten' && (
              <div className="da-tarot-fade-up w-full max-w-2xl space-y-3 border-t border-[#161614]/20 pt-4 text-center">
                <div className="space-y-1.5">
                  <p className="da-mono text-[9px] uppercase tracking-[0.26em] text-[#5e584d]">
                    In short
                  </p>
                  <p className="da-serif text-base leading-relaxed text-[#161614] sm:text-xl">
                    {reading.synthesis}
                  </p>
                </div>

                <p className="da-italic text-sm text-[#3a362f] sm:text-base">
                  Just a guide — if you’re ready to build what’s next, let’s talk.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
                  <button
                    type="button"
                    onClick={onConnect}
                    className="da-micro-btn da-mono inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#161614] px-6 py-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#f6f2e8] shadow-[0_12px_28px_rgba(22,22,20,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#2a2926] hover:shadow-[0_16px_34px_rgba(22,22,20,0.22)] active:translate-y-0 active:scale-[0.98]"
                  >
                    <span>Connect With Me</span>
                    <ArrowUpRight className="da-micro-arrow h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={beginShuffle}
                    className="da-micro-btn da-mono group inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#161614]/35 px-5 py-2 text-[11px] uppercase tracking-[0.2em] text-[#161614] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#161614] hover:text-[#f6f2e8] active:translate-y-0 active:scale-[0.98]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
                    <span>Draw Again</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Minimal footer rail */}
      <div
        aria-hidden={!covered}
        className={`z-40 flex items-center justify-between border-t border-[#161614]/15 px-5 py-3.5 text-[#5e584d] transition-all duration-700 sm:px-10 lg:px-14 ${
          covered ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        <EditorialBarcode className="h-4 w-24 opacity-70" />
        <span className="da-mono text-[9px] uppercase tracking-[0.22em] sm:text-[10px]">
          Major Arcana · 0–XXI
        </span>
      </div>
    </div>
  );
}
