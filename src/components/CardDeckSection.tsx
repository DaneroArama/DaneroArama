import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { CONTENT, type ProjectItem } from '../content/portfolio';
import {
  clamp01,
  computeCircularCardPose,
  smoothstep,
} from '../scene/deckChoreography';
import {
  CelestialStar,
  EditorialBarcode,
  SquareKnotCorner,
} from './EditorialSigils';
import { FutureArcanaCard } from './FutureArcanaCard';

export interface CardSelectPayload {
  project: ProjectItem;
  originRect: DOMRect;
}

interface CardDeckSectionProps {
  onSelectCard: (payload: CardSelectPayload) => void;
  onOpenFutureOracle: (originRect: DOMRect) => void;
  activeProjectId?: string | null;
  oracleActive?: boolean;
}

type DeckEntry =
  | { kind: 'boss'; id: 'future-boss'; roman: 'XX'; title: 'The Future' }
  | { kind: 'project'; id: string; roman: string; title: string; project: ProjectItem };

// Ring starts with UXMM (index 1) centered at top crown right beside XX · The Future
const DECK_ENTRIES: DeckEntry[] = [
  { kind: 'boss', id: 'future-boss', roman: 'XX', title: 'The Future' },
  ...CONTENT.projects.map((project) => ({
    kind: 'project' as const,
    id: project.id,
    roman: project.roman,
    title: project.title,
    project,
  })),
];

const TOTAL = DECK_ENTRIES.length;

function wrapMod(n: number, mod: number): number {
  return ((n % mod) + mod) % mod;
}

/**
 * Packed deck -> upper half-semicircle rotating circular card wheel.
 * Measures the real available stage height via ResizeObserver so the active card
 * displays 100% uncut (numeral -> arch artwork -> title -> tech stack -> OPEN)
 * across desktop, short laptops (1280x720), and phones (390x844).
 * Drag and wheel scrolling both snap crisply onto the nearest card.
 */
export function CardDeckSection({
  onSelectCard,
  onOpenFutureOracle,
  activeProjectId,
  oracleActive = false,
}: CardDeckSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const orbitAreaRef = useRef<HTMLDivElement>(null);

  const spreadRef = useRef(0);
  const wheelTargetRef = useRef(1); // Start with I · MyJobs Myanmar crowned center-top
  const wheelCurrentRef = useRef(1);
  const wheelSnapTimerRef = useRef<number | null>(null);
  const dragActiveRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartTargetRef = useRef(1);
  const dragMovedRef = useRef(false);

  const [spread, setSpread] = useState(0);
  const [wheelOffset, setWheelOffset] = useState(1);
  const [stageSize, setStageSize] = useState({ w: 1440, h: 520 });
  const [encountering, setEncountering] = useState(false);

  useEffect(() => {
    if (!oracleActive && encountering) {
      setEncountering(false);
    }
  }, [oracleActive, encountering]);

  const isMobile = stageSize.w < 768;

  // Compute card dimensions strictly from measured available vertical height so cards NEVER clip
  const maxCardH = isMobile ? 350 : 418;
  const cardH = Math.round(Math.min(maxCardH, Math.max(252, stageSize.h - 32)));
  const cardW = Math.round(cardH * 0.66);

  // Semicircle radii tuned cleanly to show upper half-arc around a hidden lower center
  const radiusX = isMobile
    ? Math.max(225, stageSize.w * 0.68)
    : Math.min(720, Math.max(cardW * 1.9, stageSize.w * 0.44));
  const radiusY = isMobile ? Math.round(stageSize.h * 0.46) : Math.round(Math.min(310, stageSize.h * 0.62));

  useEffect(() => {
    const area = orbitAreaRef.current;
    const updateSize = () => {
      if (!area) return;
      const r = area.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ w: r.width, h: r.height });
      }
    };

    const measureVertical = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = clamp01(-rect.top / scrollable);
      spreadRef.current = smoothstep(0.04, 0.56, raw);
      setSpread(spreadRef.current);
    };

    let ro: ResizeObserver | null = null;
    if (area && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSize);
      ro.observe(area);
    }

    window.addEventListener('resize', updateSize);
    window.addEventListener('scroll', measureVertical, { passive: true });
    updateSize();
    measureVertical();

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('scroll', measureVertical);
      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
    };
  }, []);

  // Smooth exponential damping loop with crisp lock-in snap when settled
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const diff = wheelTargetRef.current - wheelCurrentRef.current;
      if (Math.abs(diff) > 0.0008) {
        wheelCurrentRef.current += diff * (1 - Math.exp(-9.5 * dt));
        setWheelOffset(wheelCurrentRef.current);
      } else if (wheelCurrentRef.current !== wheelTargetRef.current) {
        wheelCurrentRef.current = wheelTargetRef.current;
        setWheelOffset(wheelCurrentRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stepCircle = useCallback((dir: -1 | 1) => {
    wheelTargetRef.current = Math.round(wheelTargetRef.current) + dir;
  }, []);

  const spinToIndex = useCallback((targetIndex: number) => {
    const currentRounded = Math.round(wheelTargetRef.current);
    let d = (targetIndex - currentRounded) % TOTAL;
    if (d > TOTAL / 2) d -= TOTAL;
    if (d < -TOTAL / 2) d += TOTAL;
    wheelTargetRef.current = currentRounded + d;
  }, []);

  // Attach non-passive wheel listener so preventDefault works cleanly without console errors
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const handleWheel = (e: WheelEvent) => {
      if (spreadRef.current < 0.5) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 0.65 && Math.abs(e.deltaX) > 3) {
        e.preventDefault();
        wheelTargetRef.current += e.deltaX / 210;
        if (wheelSnapTimerRef.current !== null) {
          window.clearTimeout(wheelSnapTimerRef.current);
        }
        wheelSnapTimerRef.current = window.setTimeout(() => {
          wheelTargetRef.current = Math.round(wheelTargetRef.current);
          wheelSnapTimerRef.current = null;
        }, 110);
      }
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, []);

  // Drag left/right anywhere on the semicircle stage; release snaps directly onto nearest card
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (spreadRef.current < 0.35) return;
    if (wheelSnapTimerRef.current !== null) {
      window.clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = null;
    }
    dragActiveRef.current = true;
    dragMovedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartTargetRef.current = wheelCurrentRef.current;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragActiveRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) dragMovedRef.current = true;
    const sensitivity = isMobile ? 155 : 210;
    wheelTargetRef.current = dragStartTargetRef.current - dx / sensitivity;
  };

  const endDrag = () => {
    if (!dragActiveRef.current) return;
    dragActiveRef.current = false;
    // Crisp snap scroll to nearest card on drag release
    wheelTargetRef.current = Math.round(wheelTargetRef.current);
  };

  const handleCardClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    entry: DeckEntry,
    index: number,
    isCenter: boolean
  ) => {
    if (dragMovedRef.current) {
      e.preventDefault();
      return;
    }
    if (spreadRef.current < 0.5) return;
    if (!isCenter) {
      spinToIndex(index);
      return;
    }
    if (entry.kind === 'boss') {
      // Hand the exact on-screen rectangle to the oracle overlay so the same
      // card can continue flying into the awakening without a cut or fade.
      const rect = e.currentTarget.getBoundingClientRect();
      setEncountering(true);
      onOpenFutureOracle(rect);
      return;
    }
    if (entry.kind === 'project') {
      const rect = e.currentTarget.getBoundingClientRect();
      onSelectCard({ project: entry.project, originRect: rect });
    }
  };

  const activeIdx = wrapMod(Math.round(wheelOffset), TOTAL);
  const activeEntry = DECK_ENTRIES[activeIdx];
  const isUnpacked = spread > 0.72;
  const stageLabel = isUnpacked
    ? 'II · Circular Deck'
    : spread > 0.14
    ? 'I · Dealing Into Orbit'
    : '00 · Packed Deck';

  return (
    <section
      id="deck"
      aria-label="Circular rotating playing card project deck"
      className="da-grain relative w-full bg-[#161616] text-[#ece5d5] border-t border-[#ece5d5]/20"
      data-deck-unpacked={isUnpacked ? 'true' : 'false'}
      data-wheel-index={activeIdx}
    >
      <div
        ref={sectionRef}
        className="relative w-full"
        style={{ height: '215vh' }}
      >
        <div
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden pt-16 pb-4 sm:pt-18 sm:pb-6 select-none touch-pan-y cursor-grab active:cursor-grabbing"
        >
          {/* Compact top hairline header preserving maximum card height */}
          <div className="relative z-30 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#ece5d5]/20 px-5 sm:px-10 lg:px-14 pb-3">
            <div>
              <p className="da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] sm:tracking-[0.26em] text-[#a39c8e]">
                {isUnpacked ? (
                  <>
                    II · Circular Deck
                    <span className="hidden sm:inline"> · Drag or Scroll to Snap</span>
                  </>
                ) : (
                  stageLabel
                )}
              </p>
              <h2 className="da-editorial text-[1.4rem] sm:text-3xl lg:text-4xl font-bold uppercase tracking-[0.04em] text-[#ece5d5] mt-0.5 leading-tight">
                The Deck vs. Future
              </h2>
            </div>

            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
              <span className="da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#b8b0a0] whitespace-nowrap">
                {activeEntry.roman} · {String(activeIdx + 1).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepCircle(-1)}
                  aria-label="Rotate deck counter-clockwise"
                  className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border border-[#ece5d5]/35 text-[#ece5d5] transition-colors hover:bg-[#ece5d5] hover:text-[#161616] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepCircle(1)}
                  aria-label="Rotate deck clockwise"
                  className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border border-[#ece5d5]/35 text-[#ece5d5] transition-colors hover:bg-[#ece5d5] hover:text-[#161616] cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Semicircle Orbital Stage — measured height ensures 100% uncut center card display */}
          <div
            ref={orbitAreaRef}
            className="relative flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden"
          >
            {/* Decorative hairline semicircular orbital rail behind cards */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 600"
              className="pointer-events-none absolute bottom-[-24%] left-1/2 -translate-x-1/2 w-[150vw] max-w-[1650px] h-auto text-[#ece5d5]/20 transition-opacity duration-500"
              style={{ opacity: Math.max(0.18, spread) }}
            >
              <circle
                cx="600"
                cy="620"
                r="470"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <circle
                cx="600"
                cy="620"
                r="512"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </svg>

            {/* Subtle left/right edge fade keeping semicircle half framed cleanly */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 sm:w-16 bg-gradient-to-r from-[#161616] to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 sm:w-16 bg-gradient-to-l from-[#161616] to-transparent"
              aria-hidden="true"
            />

            {/* Cards centered vertically using exact measured dimensions so bottom never clips */}
            <div className="da-perspective relative h-full w-full">
              {DECK_ENTRIES.map((entry, idx) => {
                const pose = computeCircularCardPose(
                  idx,
                  TOTAL,
                  spread,
                  wheelOffset,
                  radiusX,
                  radiusY,
                  isMobile
                );
                const isSelected = activeProjectId === entry.id;
                const isBossCard = entry.kind === 'boss';
                const exitActive = encountering || oracleActive;
                // The Future card is taken over by the oracle overlay at its
                // exact rectangle, so the deck copy hides instantly. Every
                // other card slides out of the semicircle behind the flood.
                const orbitExitX = exitActive && !isBossCard ? (pose.x >= 0 ? pose.x + 560 : pose.x - 560) : 0;
                const orbitExitY = exitActive && !isBossCard ? pose.y + 180 : 0;
                const tx = exitActive
                  ? isBossCard
                    ? Math.round(pose.x)
                    : Math.round(orbitExitX)
                  : Math.round(pose.x);
                const ty = exitActive
                  ? isBossCard
                    ? Math.round(pose.y)
                    : Math.round(orbitExitY)
                  : Math.round(pose.y);
                const rot = Math.abs(pose.rotateZ) < 0.15
                  ? 0
                  : Number(pose.rotateZ.toFixed(2));
                const flipPart = !exitActive && pose.flipDeg > 0.2 ? ` rotateY(${pose.flipDeg.toFixed(1)}deg)` : '';
                const scaleVal = pose.isCenter && Math.abs(pose.delta) < 0.05
                  ? 1
                  : Number(pose.scale.toFixed(3));
                const finalOpacity = isSelected || exitActive ? 0 : pose.opacity;

                return (
                  <button
                    key={entry.id}
                    type="button"
                    data-card-id={entry.id}
                    data-card-center={pose.isCenter ? 'true' : 'false'}
                    onClick={(e) => handleCardClick(e, entry, idx, pose.isCenter)}
                    disabled={!pose.visible}
                    aria-label={
                      entry.kind === 'boss'
                        ? pose.isCenter
                          ? 'Consult The Future 22 Major Arcana tarot reading'
                          : 'Rotate to The Future tarot card'
                        : pose.isCenter
                        ? `Expand ${entry.title} project card`
                        : `Rotate to ${entry.title} project card`
                    }
                    className={`da-card-3d group absolute left-1/2 top-1/2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ece5d5] ${
                      isSelected ? 'opacity-0' : ''
                    } ${pose.visible ? '' : 'pointer-events-none'} ${
                      exitActive && !isBossCard ? 'transition-all duration-500 ease-out' : ''
                    }`}
                    style={{
                      width: `${cardW}px`,
                      height: `${cardH}px`,
                      marginLeft: `${-Math.round(cardW / 2)}px`,
                      marginTop: `${-Math.round(cardH / 2)}px`,
                      transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)${flipPart} scale(${scaleVal})`,
                      opacity: finalOpacity,
                      zIndex: exitActive && isBossCard ? 40 : pose.zIndex,
                    }}
                  >
                    {/* FRONT FACE */}
                    {entry.kind === 'boss' ? (
                      <FutureArcanaCard
                        spinning={false}
                        showConsult={pose.isCenter && isUnpacked}
                        className="group-hover:border-[#ece5d5]"
                      />
                    ) : (
                      <div
                        className={`da-card-face absolute inset-0 flex flex-col justify-between border bg-[#ece5d5] p-3 sm:p-3.5 text-left text-[#161614] shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-shadow duration-300 ${
                          pose.isCenter && isUnpacked
                            ? 'border-[#161614] shadow-[0_30px_80px_rgba(0,0,0,0.88)]'
                            : 'border-[#1a1917]/75'
                        }`}
                      >
                        <div className="flex items-start justify-between shrink-0">
                          <span className="da-editorial text-lg sm:text-xl font-bold leading-none">
                            {entry.roman}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="da-mono text-[9px] uppercase tracking-[0.16em] text-[#5e584d]">
                              {entry.project.isPlaceholder
                                ? 'Slot'
                                : entry.project.liveUrl
                                ? 'Live'
                                : 'Shipped'}
                            </span>
                            <CelestialStar points={4} className="h-3.5 w-3.5 text-[#161614]" />
                          </div>
                        </div>

                        <div className="relative my-2 flex flex-1 min-h-0 flex-col items-center justify-center overflow-hidden rounded-t-full border border-[#161614]/35 bg-[#191917] px-2 pt-7 pb-3">
                          <div className="da-halftone-fine absolute inset-0 opacity-40" />
                          <div className="relative z-10 w-full overflow-hidden border border-[#ece5d5]/28 bg-[#121210] shadow-[0_8px_22px_rgba(0,0,0,0.55)]">
                            <img
                              src={entry.project.image}
                              alt={entry.project.imageAlt}
                              referrerPolicy="no-referrer"
                              className="aspect-[16/9] w-full object-cover object-top grayscale contrast-115 brightness-96 transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          </div>
                          <p className="relative z-10 mt-2.5 da-mono text-[8px] uppercase tracking-[0.2em] text-[#b8b0a0] truncate max-w-full">
                            {entry.project.company}
                          </p>
                        </div>

                        <div className="border-t border-[#161614]/25 pt-2 shrink-0">
                          <div className="flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <p className="da-editorial text-xs sm:text-sm font-bold uppercase tracking-[0.03em] truncate">
                                {entry.title}
                              </p>
                              <p className="da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.14em] text-[#5e584d] truncate">
                                {entry.project.stack.slice(0, 3).join(' · ')}
                              </p>
                            </div>
                            {pose.isCenter && isUnpacked ? (
                              <span className="inline-flex items-center gap-0.5 da-mono text-[9px] uppercase tracking-[0.14em] text-[#161614] shrink-0">
                                <span>Open</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </span>
                            ) : (
                              <span className="da-editorial text-xs font-bold tracking-[0.04em] text-[#161614]/80 shrink-0">
                                {entry.roman}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* BACK FACE (visible while sealed in ONE tight pack before orbiting open) */}
                    <div className="da-card-face da-card-back absolute inset-0 flex flex-col items-center justify-between border border-[#ece5d5]/55 bg-[#191918] p-3.5 text-[#ece5d5] shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
                      <div className="relative flex h-full w-full flex-col items-center justify-between border border-[#ece5d5]/28 p-3">
                        <SquareKnotCorner position="tl" className="!h-5 !w-5 text-[#ece5d5]/50" />
                        <SquareKnotCorner position="tr" className="!h-5 !w-5 text-[#ece5d5]/50" />
                        <SquareKnotCorner position="bl" className="!h-5 !w-5 text-[#ece5d5]/50" />
                        <SquareKnotCorner position="br" className="!h-5 !w-5 text-[#ece5d5]/50" />
                        <span className="da-mono text-[9px] uppercase tracking-[0.26em] text-[#ece5d5]/60">
                          D·A
                        </span>
                        <CelestialStar points={8} className="h-12 w-12 text-[#ece5d5]/85" />
                        <span className="da-mono text-[9px] uppercase tracking-[0.26em] text-[#ece5d5]/60">
                          {entry.roman}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Crisp bottom circular index rail & scroll affordance */}
          <div className="relative z-30 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 border-t border-[#ece5d5]/18 px-4 sm:px-10 lg:px-14 pt-3">
            <EditorialBarcode className="hidden sm:block h-5 w-28 text-[#ece5d5]/70 shrink-0" />

            {/* 10 clickable arc ticks jumping directly around the circular wheel */}
            <div className="flex flex-1 items-center justify-center gap-1.5 sm:gap-2.5">
              {DECK_ENTRIES.map((entry, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => spinToIndex(idx)}
                    aria-label={`Jump to card ${entry.roman} ${entry.title}`}
                    className={`group flex flex-col items-center justify-center px-1 py-1 cursor-pointer transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-40 hover:opacity-80'
                    }`}
                  >
                    <span
                      className={`block transition-all duration-200 ${
                        isActive
                          ? 'h-3 w-3 rotate-45 bg-[#ece5d5]'
                          : 'h-1.5 w-1.5 rotate-45 border border-[#ece5d5]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <span className="da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#d5cdbc] whitespace-nowrap">
              {isUnpacked ? 'Orbit ↻ · Tap Center' : 'Scroll to Deal'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
