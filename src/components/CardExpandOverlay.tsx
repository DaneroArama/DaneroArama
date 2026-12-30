import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import type { ProjectItem } from '../content/portfolio';
import { lockSmoothScroll, unlockSmoothScroll } from '../lib/smoothScroll';
import { CelestialStar, EditorialBarcode, OrbitalGlobe, SquareKnotCorner } from './EditorialSigils';

interface CardExpandOverlayProps {
  project: ProjectItem | null;
  originRect: DOMRect | null;
  allProjects: ProjectItem[];
  onCloseComplete: () => void;
  onStepProject: (nextProject: ProjectItem) => void;
}

/**
 * Full-width & full-height FLIP expanding/shrinking playing card view.
 * Expands directly out of the clicked card's screen rectangle on open,
 * displays full editorial case study + tech stack, and shrinks smoothly back on close.
 */
export function CardExpandOverlay({
  project,
  originRect,
  allProjects,
  onCloseComplete,
  onStepProject,
}: CardExpandOverlayProps) {
  const [phase, setPhase] = useState<'origin' | 'expanded' | 'closing'>('origin');
  const [showContent, setShowContent] = useState(false);
  // Keep the shell clipped while it morphs out of the small deck card so the
  // tall editorial content can never flash a scrollbar mid-transition.
  const [scrollReady, setScrollReady] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollReadyTimerRef = useRef<number | null>(null);

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isOpen = project !== null;

  // Pause Lenis while the expanded card is open so the overlay scrolls natively
  useEffect(() => {
    if (!isOpen) return;
    lockSmoothScroll();
    return () => unlockSmoothScroll();
  }, [isOpen]);

  const clearScrollReadyTimer = useCallback(() => {
    if (scrollReadyTimerRef.current !== null) {
      window.clearTimeout(scrollReadyTimerRef.current);
      scrollReadyTimerRef.current = null;
    }
  }, []);

  const triggerClose = useCallback(() => {
    clearScrollReadyTimer();
    setScrollReady(false);
    setShowContent(false);
    setPhase('closing');
    const delay = reduced ? 0 : 440;
    window.setTimeout(() => {
      onCloseComplete();
    }, delay);
  }, [clearScrollReadyTimer, onCloseComplete, reduced]);

  useLayoutEffect(() => {
    if (!project) return;
    clearScrollReadyTimer();
    setScrollReady(false);
    setShowContent(false);
    setPhase('origin');
    if (shellRef.current) shellRef.current.scrollTop = 0;
    // Double rAF guarantees the origin bounding box paints before animating to fullscreen
    const id1 = requestAnimationFrame(() => {
      const id2 = requestAnimationFrame(() => {
        setPhase('expanded');
        window.setTimeout(() => setShowContent(true), reduced ? 0 : 190);
        // Enable scrolling only after the 460ms morph has fully landed.
        scrollReadyTimerRef.current = window.setTimeout(
          () => setScrollReady(true),
          reduced ? 0 : 520
        );
      });
      return () => cancelAnimationFrame(id2);
    });
    return () => cancelAnimationFrame(id1);
  }, [project, reduced, clearScrollReadyTimer]);

  useEffect(() => clearScrollReadyTimer, [clearScrollReadyTimer]);

  useEffect(() => {
    if (!project) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerClose();
      if (e.key === 'ArrowRight') {
        const i = allProjects.findIndex((p) => p.id === project.id);
        onStepProject(allProjects[(i + 1) % allProjects.length]);
      }
      if (e.key === 'ArrowLeft') {
        const i = allProjects.findIndex((p) => p.id === project.id);
        onStepProject(allProjects[(i - 1 + allProjects.length) % allProjects.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [project, allProjects, onStepProject, triggerClose]);

  if (!project) return null;

  const currentIdx = allProjects.findIndex((p) => p.id === project.id);
  const prevProj = allProjects[(currentIdx - 1 + allProjects.length) % allProjects.length];
  const nextProj = allProjects[(currentIdx + 1) % allProjects.length];

  const isFullscreen = phase === 'expanded';
  const boxStyle: React.CSSProperties =
    isFullscreen || !originRect
      ? {
          top: 0,
          left: 0,
          width: '100vw',
          height: '100dvh',
          borderRadius: 0,
        }
      : {
          top: `${originRect.top}px`,
          left: `${originRect.left}px`,
          width: `${originRect.width}px`,
          height: `${originRect.height}px`,
          borderRadius: 0,
        };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="expanded-card-title"
      className="fixed inset-0 z-50"
      data-expand-phase={phase}
    >
      {/* Dimming scrim fading behind expanding card */}
      <div
        className={`absolute inset-0 bg-[#0d0d0c]/88 transition-opacity duration-400 ${
          isFullscreen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={triggerClose}
      />

      {/* Morphing full-viewport card shell */}
      <div
        ref={shellRef}
        data-lenis-prevent
        className={`da-grain fixed z-10 flex flex-col border border-[#ece5d5]/40 bg-[#161616] text-[#ece5d5] shadow-2xl ${
          scrollReady ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'
        }`}
        style={{
          ...boxStyle,
          transition: reduced
            ? 'none'
            : 'top 460ms cubic-bezier(0.22, 1, 0.36, 1), left 460ms cubic-bezier(0.22, 1, 0.36, 1), width 460ms cubic-bezier(0.22, 1, 0.36, 1), height 460ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Subtle decorative corner knots */}
        <SquareKnotCorner position="tl" className="text-[#ece5d5]/35" />
        <SquareKnotCorner position="tr" className="text-[#ece5d5]/35" />
        <SquareKnotCorner position="bl" className="text-[#ece5d5]/35" />
        <SquareKnotCorner position="br" className="text-[#ece5d5]/35" />

        {/* Content fades in right after expansion starts and fades out before shrink outro */}
        <div
          className={`flex min-h-full w-full flex-col justify-between transition-opacity duration-250 ${
            showContent ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Sticky top bar inside expanded card */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#ece5d5]/20 bg-[#161616]/96 px-5 sm:px-10 lg:px-14 py-4">
            <div className="flex items-center gap-3 da-mono text-[11px] uppercase tracking-[0.22em] text-[#c5bca8]">
              <CelestialStar points={4} className="h-4 w-4 text-[#ece5d5]" />
              <span>{project.roman}</span>
              <span aria-hidden="true">·</span>
              <span>
                {project.index} / {String(allProjects.length).padStart(2, '0')}
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline">{project.company}</span>
            </div>

            <button
              type="button"
              onClick={triggerClose}
              aria-label="Collapse project card back to deck"
              className="inline-flex min-h-[40px] items-center gap-2 border border-[#ece5d5]/55 px-4 py-1.5 da-mono text-[11px] uppercase tracking-[0.2em] text-[#ece5d5] hover:bg-[#ece5d5] hover:text-[#161616] transition-colors cursor-pointer"
            >
              <span>Close</span>
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Full-width editorial project layout */}
          <div className="grid flex-1 w-full grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-16 px-6 sm:px-10 lg:px-16 2xl:px-24 py-10 sm:py-14">
            {/* Left arched monochrome halftone artwork */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative flex w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[480px] flex-col overflow-hidden rounded-t-full border border-[#ece5d5]/35 bg-[#1c1c1b]">
                {/* Rounded crown with orbital globe */}
                <div className="relative flex shrink-0 justify-center px-4 pt-12 pb-5 sm:px-6 sm:pt-16 sm:pb-7">
                  <div className="da-halftone absolute inset-0 opacity-45" />
                  <div className="relative z-10 text-[#ece5d5]/85 pointer-events-none">
                    <OrbitalGlobe className="w-28 sm:w-36" />
                  </div>
                </div>

                {/* Lower rectangle area filled by the project screenshot */}
                <div className="relative min-h-[280px] flex-1 overflow-hidden sm:min-h-[280px]">
                  <img
                    src={project.image}
                    alt={project.imageAlt}
                    referrerPolicy="no-referrer"
                    className="absolute bottom-0 max-h-[220px] md:max-h-[280px] w-full object-cover object-top grayscale contrast-115 brightness-95"
                  />
                  <div className="da-halftone pointer-events-none absolute inset-0 opacity-35" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#111110]/92 via-[#111110]/35 to-transparent" />
                  <p className="absolute inset-x-0 bottom-0 z-10 px-4 pb-4 da-mono text-[10px] uppercase tracking-[0.24em] text-[#ece5d5]/85 sm:px-6 sm:pb-5">
                    {project.company} · {project.roleTitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Right detailed editorial write-up + TECH STACK */}
            <div className="lg:col-span-7 space-y-7 max-w-3xl">
              <div className="space-y-2.5">
                <p className="da-mono text-[11px] uppercase tracking-[0.26em] text-[#a69f90]">
                  {project.category} · {project.year}
                </p>
                <h2
                  id="expanded-card-title"
                  className="da-poster text-4xl sm:text-6xl lg:text-7xl uppercase leading-[0.94] text-[#ece5d5]"
                >
                  {project.title}
                </h2>
                <p className="da-italic text-xl sm:text-2xl text-[#d5cdbc] leading-snug pt-1">
                  “{project.lore}”
                </p>
              </div>

              <p className="text-base leading-relaxed text-[#c9c1b0]">
                {project.details}
              </p>

              {/* Prominent Tech Stack block */}
              <div className="border-y border-[#ece5d5]/24 py-5 space-y-3">
                <p className="da-mono text-[10px] uppercase tracking-[0.26em] text-[#9b9589]">
                  Tech Stack
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  {project.stack.map((tech, idx) => (
                    <span
                      key={tech}
                      className="inline-flex items-center gap-3 da-editorial text-lg sm:text-2xl font-bold uppercase tracking-[0.04em] text-[#ece5d5]"
                    >
                      <span>{tech}</span>
                      {idx < project.stack.length - 1 && (
                        <span className="text-[#ece5d5]/35 text-sm font-normal" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Project notes */}
              <ul className="space-y-2.5 text-sm sm:text-base text-[#d5cdbc]">
                {project.highlights.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="da-mono text-[#a69f90]" aria-hidden="true">
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Action row */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[46px] items-center gap-2 bg-[#ece5d5] px-6 py-3 da-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#161616] hover:bg-white transition-colors"
                  >
                    <span>Visit Live Build</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <span className="da-mono text-[11px] uppercase tracking-[0.18em] text-[#9b9589] border border-[#ece5d5]/25 px-4 py-3">
                    {project.isPlaceholder ? 'Editable Sample Slot' : 'Private / Internal Build'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bottom prev / next card stepper */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#ece5d5]/20 px-5 sm:px-10 lg:px-14 py-4">
            <button
              type="button"
              onClick={() => onStepProject(prevProj)}
              className="inline-flex min-h-[40px] items-center gap-2 da-mono text-[11px] uppercase tracking-[0.18em] text-[#d5cdbc] hover:text-[#ece5d5] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {prevProj.roman} · {prevProj.title}
              </span>
            </button>

            <EditorialBarcode className="hidden md:block h-5 w-28 text-[#ece5d5]/65" />

            <button
              type="button"
              onClick={() => onStepProject(nextProj)}
              className="inline-flex min-h-[40px] items-center gap-2 da-mono text-[11px] uppercase tracking-[0.18em] text-[#d5cdbc] hover:text-[#ece5d5] cursor-pointer"
            >
              <span>
                {nextProj.roman} · {nextProj.title}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
