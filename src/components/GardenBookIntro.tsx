import { useEffect, useRef, useState } from 'react';
import { GardenBookScene } from '../scene/buildGardenBookScene';
import { clamp01, type JourneyState } from '../scene/choreography';
import { TriptychIntro } from './TriptychIntro';

interface GardenBookIntroProps {
  onSectionMeasure?: (sectionHeight: number) => void;
}

/**
 * Pure silent 3D monochrome Garden Book intro aligned to the matte charcoal (#161616)
 * and bone-ivory (#ece5d5) editorial palette. Zero navbar, zero buttons, zero text clutter.
 * Scroll drives the camera smoothly from the garden clearing overhead to the obsidian grimoire,
 * unlatches the clasp, swings the cover open, and floods the lens with bright bone-ivory light
 * leading directly into the circular playing-card deck.
 */
export function GardenBookIntro({ onSectionMeasure }: GardenBookIntroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const reducedRef = useRef(false);
  const whiteoutRef = useRef<HTMLDivElement>(null);
  const fadeOutRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches;
    };
    mq.addEventListener('change', onMq);

    const measureScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      onSectionMeasure?.(el.offsetHeight);
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / scrollable);
      progressRef.current = p;
      if (scrollCueRef.current) {
        const cueOpacity = Math.max(0, 1 - p / 0.09);
        scrollCueRef.current.style.opacity = `${cueOpacity}`;
      }
    };

    window.addEventListener('scroll', measureScroll, { passive: true });
    window.addEventListener('resize', measureScroll);
    measureScroll();

    const mountEl = canvasMountRef.current;
    if (!mountEl) {
      return () => {
        mq.removeEventListener('change', onMq);
        window.removeEventListener('scroll', measureScroll);
        window.removeEventListener('resize', measureScroll);
      };
    }

    const scene = new GardenBookScene({
      container: mountEl,
      getTargetProgress: () => progressRef.current,
      getReducedMotion: () => reducedRef.current,
      callbacks: {
        onStateChange: (state: JourneyState) => {
          // Pure light flood directly on DOM refs (zero React re-renders per scroll frame)
          if (whiteoutRef.current) {
            whiteoutRef.current.style.opacity = `${Math.min(1, state.whiteoutOpacity * 1.05)}`;
          }
          if (fadeOutRef.current) {
            const bridge = Math.max(0, (state.progress - 0.88) / 0.12);
            fadeOutRef.current.style.opacity = `${Math.min(1, bridge)}`;
          }
        },
        onWebGLFailed: () => {
          setWebglFailed(true);
        },
      },
    });

    const ok = scene.init();
    if (!ok) {
      setWebglFailed(true);
    }

    return () => {
      mq.removeEventListener('change', onMq);
      window.removeEventListener('scroll', measureScroll);
      window.removeEventListener('resize', measureScroll);
      scene.dispose();
    };
  }, [onSectionMeasure]);

  if (webglFailed) {
    return <TriptychIntro />;
  }

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label="Danero Arama 3D monochrome garden book intro"
      className="relative w-full h-[300vh] bg-[#161616] select-none"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#161616]">
        {/* Isolated WebGL canvas mount (strictly no sibling UI clutter) */}
        <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

        {/* Subtle photographic vignette tying 3D garden straight into #161616 editorial frame */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(22,22,22,0) 48%, rgba(22,22,22,0.58) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Minimal scroll-down cue anchored cleanly at bottom center (fades out immediately on scroll) */}
        <div
          ref={scrollCueRef}
          aria-label="Scroll down to open the book"
          className="pointer-events-none absolute inset-x-0 bottom-7 sm:bottom-9 z-20 flex flex-col items-center gap-2.5 text-[#ece5d5]/90 transition-opacity duration-200"
        >
          <span className="da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.34em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Scroll
          </span>
          <div className="flex flex-col items-center">
            <span className="block h-7 w-[1px] bg-gradient-to-b from-[#ece5d5]/20 to-[#ece5d5]/90" />
            <svg
              viewBox="0 0 12 8"
              fill="none"
              className="h-2 w-3 -mt-0.5 text-[#ece5d5] animate-bounce"
              aria-hidden="true"
            >
              <path
                d="M1 1.5L6 6.5L11 1.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="square"
              />
            </svg>
          </div>
        </div>

        {/* Radiant bone-ivory flood bursting straight out of the opening book */}
        <div
          ref={whiteoutRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0"
          style={{
            background:
              'radial-gradient(circle at center, #fffef9 0%, #f5efe2 48%, #ece5d5 100%)',
          }}
        />

        {/* Seamless dark editorial bridge dropping from peak light right into the triptych hero */}
        <div
          ref={fadeOutRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#161616] opacity-0"
        />
      </div>
    </section>
  );
}
