import { useEffect, useRef } from 'react';
import {
  CrosshairSigil,
  EditorialBarcode,
  OrbitalGlobe,
  StarRing,
} from './EditorialSigils';

/**
 * Pure silent arch-triptych intro aligned seamlessly to the page's matte charcoal (#161616)
 * and bone-ivory (#ece5d5) palette. Plays a theatrical arch-rise & title mask reveal on load.
 * Zero navbar, zero buttons, zero extra text during the intro.
 */
export function TriptychIntro() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const archesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const onScroll = () => {
      if (mq.matches) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = sectionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const h = Math.max(1, el.offsetHeight);
        // Only apply parallax once the user scrolls past the hero's top edge
        const p = Math.min(1, Math.max(0, -rect.top / h));
        if (archesRef.current) {
          archesRef.current.style.transform = `translate3d(0, ${p * -42}px, 0) scale(${1 + p * 0.03})`;
          archesRef.current.style.opacity = `${Math.max(0.25, 1 - p * 0.72)}`;
        }
        if (titleRef.current) {
          titleRef.current.style.transform = `translate3d(0, ${p * 32}px, 0)`;
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label="Danero Arama editorial hero"
      className="da-grain relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#161616] px-4 pt-20 pb-6 sm:px-8 sm:pt-20 sm:pb-8 lg:px-14 lg:pb-9 select-none border-t border-[#ece5d5]/15"
    >
      {/* Pure quiet archival corners (zero UI controls) */}
      <div className="da-anim-sigil relative z-20 flex items-start justify-between da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#ece5d5]/65">
        <span>Yangon</span>
        <span>MMXXVI</span>
      </div>

      {/* Central unified-monochrome triptych arch sequence */}
      <div className="relative my-auto flex w-full flex-col items-center justify-center py-4 sm:py-6">
        {/* Flanking celestial marks */}
        <div className="da-anim-sigil pointer-events-none flex absolute inset-x-1 sm:inset-x-4 md:inset-x-10 -top-6 sm:top-6 md:top-10 z-20 items-center justify-between text-[#ece5d5]/80">
          <StarRing className="h-9 w-9 sm:h-12 sm:w-12 md:h-16 md:w-16" />
          <CrosshairSigil className="h-9 w-9 sm:h-12 sm:w-12 md:h-16 md:w-16" />
        </div>

        {/* Three tall vaulted arch windows strictly in charcoal / warm bone monochrome halftone */}
        <div
          ref={archesRef}
          className="relative grid w-full max-w-[1180px] grid-cols-3 items-end gap-2 sm:gap-4 md:gap-6 h-[48svh] sm:h-[66svh] lg:h-[74svh] will-change-transform"
        >
          {/* Left arch */}
          <div className="da-anim-arch-1 relative h-[72%] w-full overflow-hidden rounded-t-full border border-[#ece5d5]/24 bg-[#1c1c1b]">
            <img
              src="/src/assets/images/uxmm_showcase_1798533608089.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-left grayscale contrast-125 brightness-78 -scale-x-100"
            />
            <div className="da-halftone absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/75 via-transparent to-[#161616]/30" />
          </div>

          {/* Towering center arch */}
          <div className="da-anim-arch-2 relative h-full w-full overflow-hidden rounded-t-full border border-[#ece5d5]/32 bg-[#1c1c1b]">
            <img
              src="/src/assets/images/danero_studio_desk_1798533609049.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover grayscale contrast-120 brightness-78 sepia-[.16]"
            />
            <div className="da-halftone absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/68 via-transparent to-[#161616]/45" />

            {/* Wireframe orbital globe crowned inside center arch */}
            <div className="da-anim-sigil pointer-events-none absolute inset-x-0 top-4 sm:top-7 flex justify-center px-2 sm:px-3 text-[#ece5d5]">
              <OrbitalGlobe className="w-[82%] max-w-[220px] drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]" />
            </div>
          </div>

          {/* Right arch */}
          <div className="da-anim-arch-3 relative h-[72%] w-full overflow-hidden rounded-t-full border border-[#ece5d5]/24 bg-[#1c1c1b]">
            <img
              src="/src/assets/images/uxmm_showcase_1798533608089.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover grayscale contrast-125 brightness-82 sepia-[.14]"
            />
            <div className="da-halftone absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/75 via-transparent to-[#161616]/30" />
          </div>

          {/* Monumental overlapping bone-ivory display title slicing cleanly across all three arches */}
          <div
            ref={titleRef}
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-[42%] z-20 flex flex-col items-center justify-center text-center will-change-transform px-1"
          >
            <h1 className="da-anim-title da-poster text-[clamp(2.8rem,12.2vw,10.8rem)] font-bold uppercase leading-[0.86] tracking-[0.04em] text-[#ece5d5] drop-shadow-[0_8px_36px_rgba(0,0,0,0.88)]">
              <span className="block">Danero</span>
              <span className="block text-[clamp(2.45rem,10.4vw,9.1rem)] tracking-[0.09em] mt-1 sm:mt-2">
                Arama
              </span>
            </h1>
          </div>
        </div>
      </div>

      {/* Pure barcode hairline baseline */}
      <div className="da-anim-sigil relative z-20 flex items-end justify-between gap-4 border-t border-[#ece5d5]/18 pt-3 text-[#d5cdbc]/70">
        <EditorialBarcode className="h-5 sm:h-6 w-28 sm:w-40 opacity-80" />
        <span className="da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em]">
          00 · Volume
        </span>
      </div>
    </section>
  );
}
