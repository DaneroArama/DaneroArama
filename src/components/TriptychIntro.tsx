import { useEffect, useRef, useState } from 'react';
import {
  CelestialStar,
  CrosshairSigil,
  EditorialBarcode,
  OrbitalGlobe,
  StarRing,
} from './EditorialSigils';

const TITLE_LINES = ['Danero', 'Arama'];
const SUBLINE_WORDS = ['Frontend Developer', '·', 'Full-Stack Capable', '·', 'Yangon'];

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function smootherstep(value: number): number {
  const t = clamp01(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function mix(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * Arch-triptych hero that emerges directly from the Garden Book's ivory flood.
 *
 * Stage 1 (pinned, progress 0): the ivory light field with "Danero Arama" in black ink.
 * Stage 2 (scroll-linked, progress 0 -> 1): the light recedes into matte charcoal,
 * the ink flips from black to bone, and the arches, photographs, sigils, captions
 * and micro typography rise into the full dark hero.
 * Stage 3: the finished hero scrolls away with layered scroll + pointer parallax.
 */
export function TriptychIntro() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const archesRef = useRef<HTMLDivElement>(null);
  const archLeftRef = useRef<HTMLDivElement>(null);
  const archCenterRef = useRef<HTMLDivElement>(null);
  const archRightRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const railsRef = useRef<HTMLDivElement>(null);
  const flankRef = useRef<HTMLDivElement>(null);
  const imgLeftRef = useRef<HTMLImageElement>(null);
  const imgCenterRef = useRef<HTMLImageElement>(null);
  const imgRightRef = useRef<HTMLImageElement>(null);
  const [inView, setInView] = useState(false);
  const inViewRef = useRef(false);

  // Scroll-linked fade-in, white -> charcoal / black -> bone transformation + layered parallax
  useEffect(() => {
    const el = sectionRef.current;
    const stage = stageRef.current;
    if (!el || !stage) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let running = false;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    const applyArch = (node: HTMLDivElement | null, a: number, driftX: number, reduce: boolean) => {
      if (!node) return;
      node.style.opacity = `${a}`;
      if (reduce) {
        node.style.transform = '';
      } else {
        node.style.transform = `translate3d(${(1 - a) * driftX}px, ${(1 - a) * 66}px, 0) scale(${0.93 + a * 0.07})`;
      }
    };

    const apply = () => {
      const rect = el.getBoundingClientRect();
      const stageH = Math.max(1, stage.offsetHeight);
      const total = Math.max(1, el.offsetHeight);
      const scrollable = Math.max(1, total - stageH);
      const reduce = mq.matches;
      const mx = reduce ? 0 : current.x;
      const my = reduce ? 0 : current.y;

      // Pinned scroll distance past the hero's top edge
      const scrolled = -rect.top;

      // Phase 1: once the stage pins, it FADES IN in place over the Garden's
      // ivory frame (no scroll-up slide reveal) — 18% of the pinned scroll.
      const fadeDist = stageH * 0.18;
      const revealLin = clamp01(scrolled / fadeDist);
      const reveal = smootherstep(revealLin);
      stage.style.opacity = `${reveal}`;
      if (revealLin > 0.001 && !inViewRef.current) {
        inViewRef.current = true;
        setInView(true);
      }

      // Phase 2: remaining pinned scroll flips ivory -> charcoal, black -> bone.
      // Eased so the muddy mid-grey crossfade passes quickly and the two clean
      // states (ink-on-ivory / bone-on-charcoal) hold with weight.
      const raw = clamp01((scrolled - fadeDist) / Math.max(1, scrollable - fadeDist));
      const flip = smootherstep(raw);
      // Phase 3: scroll-away progress after the pinned stage finishes
      const exit = clamp01((scrolled - scrollable) / total);

      // 1) Color handoff (ivory light field fades off the charcoal stage; ink flips black -> bone)
      if (lightRef.current) {
        lightRef.current.style.opacity = `${1 - flip}`;
      }
      const inkR = mix(18, 236, flip);
      const inkG = mix(18, 229, flip);
      const inkB = mix(17, 213, flip);
      stage.style.setProperty('--hero-ink', `rgb(${inkR}, ${inkG}, ${inkB})`);
      stage.style.setProperty('--hero-soft', `rgba(${inkR}, ${inkG}, ${inkB}, 0.62)`);
      stage.style.setProperty('--hero-line', `rgba(${inkR}, ${inkG}, ${inkB}, 0.22)`);
      stage.style.setProperty('--hero-line-strong', `rgba(${inkR}, ${inkG}, ${inkB}, 0.44)`);
      stage.style.setProperty(
        '--hero-title-shadow',
        `rgba(0, 0, 0, ${(0.03 + flip * 0.32).toFixed(3)})`
      );

      // 2) Arch photographs rise into the darkening stage (staggered left -> center -> right)
      applyArch(archLeftRef.current, smoothstep(0.03, 0.52, raw), -16, reduce);
      applyArch(archCenterRef.current, smoothstep(0.07, 0.6, raw), 0, reduce);
      applyArch(archRightRef.current, smoothstep(0.11, 0.66, raw), 16, reduce);

      // 3) Layered parallax: pointer drift + scroll-away depth + subtle drift during the transition
      if (imgLeftRef.current) {
        imgLeftRef.current.style.transform = reduce
          ? 'scale(-1.12, 1.12)'
          : `translate3d(${mx * -20}px, ${exit * 70 + raw * 34 + my * -10}px, 0) scale(-1.16, 1.16)`;
      }
      if (imgCenterRef.current) {
        imgCenterRef.current.style.transform = reduce
          ? 'scale(1.1)'
          : `translate3d(${mx * 10}px, ${exit * -38 + raw * -22 + my * 8}px, 0) scale(1.13)`;
      }
      if (imgRightRef.current) {
        imgRightRef.current.style.transform = reduce
          ? 'scale(1.12)'
          : `translate3d(${mx * 22}px, ${exit * 84 + raw * 42 + my * 12}px, 0) scale(1.16)`;
      }
      if (archesRef.current) {
        archesRef.current.style.transform = reduce
          ? ''
          : `translate3d(${mx * -12}px, ${exit * -30 + my * -4}px, 0) scale(${1 + exit * 0.032})`;
      }
      if (titleRef.current) {
        titleRef.current.style.transform = reduce
          ? 'translate3d(0, -46%, 0)'
          : `translate3d(${mx * 9}px, calc(-46% + ${exit * 58 + my * 7}px), 0)`;
        titleRef.current.style.opacity = reduce ? '1' : `${Math.max(0.3, 1 - exit * 0.5)}`;
      }
      if (railsRef.current) {
        railsRef.current.style.transform = reduce
          ? ''
          : `translate3d(${mx * 14}px, ${exit * 54 - my * 8}px, 0)`;
      }
      if (flankRef.current) {
        flankRef.current.style.transform = reduce
          ? ''
          : `translate3d(${mx * -24}px, ${exit * 92 + my * -12}px, 0)`;
      }
    };

    const tick = () => {
      current.x += (target.x - current.x) * 0.085;
      current.y += (target.y - current.y) * 0.085;
      apply();
      if (
        Math.abs(target.x - current.x) > 0.002 ||
        Math.abs(target.y - current.y) > 0.002
      ) {
        raf = requestAnimationFrame(tick);
      } else {
        running = false;
        raf = 0;
      }
    };

    const onScroll = () => apply();

    const onPointerMove = (e: PointerEvent) => {
      if (mq.matches) return;
      target.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      target.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMq = () => apply();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    mq.addEventListener('change', onMq);
    apply();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label="Danero Arama editorial hero"
      className={`relative z-30 w-full select-none ${
        inView ? 'da-hero-inview' : ''
      }`}
      // Pull the hero up over the tail of the pinned Garden stage so it can
      // fade in on top of the ivory flood instead of sliding up from below.
      // 170svh keeps the pinned colour-flip snappy (70svh) rather than feeling stuck.
      style={{ height: '170svh', marginTop: '-132svh' }}
    >
      <div
        ref={stageRef}
        className="da-hero-stage da-grain da-viewport-stage sticky top-0 flex w-full flex-col justify-between overflow-hidden px-4 pt-16 pb-6 sm:px-8 sm:pt-20 sm:pb-8 lg:px-14 lg:pb-9"
        style={{ opacity: 0 }}
      >
        {/* Ivory light field — identical to the Garden Book intro's final flood frame.
            Scroll fades it away to reveal the charcoal stage underneath. */}
        <div
          ref={lightRef}
          aria-hidden="true"
          className="da-hero-light pointer-events-none absolute inset-0 z-0"
          style={{ opacity: 1 }}
        />

        {/* Soft breathing halo behind the arches (only visible once the stage darkens) */}
        <div
          aria-hidden="true"
          className="da-hero-halo pointer-events-none absolute left-1/2 top-1/2 h-[68vmin] w-[68vmin] rounded-full"
        />

        {/* Quiet archival metadata row */}
        <div className="da-hero-soft relative z-20 flex items-start justify-between gap-4 da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em]">
          <span
            className="da-hero-meta-item flex items-center gap-2"
            style={{ animationDelay: '120ms' }}
          >
            <span aria-hidden="true" className="da-hero-dot h-1 w-1 rounded-full bg-current" />
            Yangon
          </span>
          <span
            className="da-hero-meta-item da-hero-rule-h hidden h-px flex-1 self-center sm:block"
            style={{ animationDelay: '260ms' }}
          />
          <span
            className="da-hero-meta-item tracking-[0.34em]"
            style={{ animationDelay: '200ms' }}
          >
            MMXXVI
          </span>
        </div>

        {/* Vertical side rails (desktop) */}
        <div
          ref={railsRef}
          aria-hidden="true"
          className="da-hero-soft pointer-events-none absolute inset-0 z-20 hidden lg:block"
        >
          <div className="da-hero-rail absolute left-4 top-1/2 flex flex-col items-center gap-4">
            <span className="da-vertical-text da-mono text-[9px] uppercase tracking-[0.36em] opacity-70">
              Editorial Chronicle
            </span>
            <span className="da-hero-rail-line da-hero-rule-v h-16 w-px" />
            <span className="da-mono text-[9px] uppercase tracking-[0.3em] opacity-65">
              00
            </span>
          </div>
          <div
            className="da-hero-rail absolute right-4 top-1/2 flex flex-col items-center gap-4"
            style={{ animationDelay: '560ms' }}
          >
            <span className="da-mono text-[9px] uppercase tracking-[0.3em] opacity-65">
              MMXXVI
            </span>
            <span className="da-hero-rail-line da-hero-rule-v h-16 w-px" />
            <span className="da-vertical-text da-mono text-[9px] uppercase tracking-[0.36em] opacity-70">
              Portfolio — Vol. 00
            </span>
          </div>
        </div>

        {/* Central unified-monochrome triptych arch sequence */}
        <div className="relative z-10 my-auto flex w-full flex-col items-center justify-center py-4 sm:py-6">
          {/* Flanking celestial marks */}
          <div
            ref={flankRef}
            className="da-hero-ink pointer-events-none absolute inset-x-1 sm:inset-x-4 md:inset-x-10 -top-4 sm:top-6 md:top-10 z-20 flex items-center justify-between"
          >
            <div className="da-anim-sigil" style={{ animationDelay: '520ms' }}>
              <span className="da-hero-float block">
                <StarRing className="da-hero-spin h-9 w-9 sm:h-12 sm:w-12 md:h-16 md:w-16" />
              </span>
            </div>
            <div className="da-anim-sigil" style={{ animationDelay: '680ms' }}>
              <span className="da-hero-float da-hero-float-slow block">
                <CrosshairSigil className="da-hero-pulse h-9 w-9 sm:h-12 sm:w-12 md:h-16 md:w-16" />
              </span>
            </div>
          </div>

          {/* Three tall vaulted arch windows strictly in charcoal / warm bone monochrome halftone */}
          <div
            ref={archesRef}
            className="relative grid w-full max-w-[1180px] grid-cols-3 items-end gap-2 sm:gap-4 md:gap-6 h-[48svh] sm:h-[66svh] lg:h-[74svh] will-change-transform"
          >
            {/* Left arch */}
            <div
              ref={archLeftRef}
              className="da-hero-arch relative h-[72%] w-full overflow-hidden rounded-t-full bg-[#1c1c1b]"
              style={{ opacity: 0 }}
            >
              <img
                ref={imgLeftRef}
                src="/src/assets/images/uxmm_showcase_1798533608089.jpg"
                alt=""
                referrerPolicy="no-referrer"
                className="da-hero-img da-hero-img-left h-full w-full object-cover object-left grayscale contrast-125 brightness-78"
              />
              <div className="da-halftone absolute inset-0" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/78 via-transparent to-[#161616]/30" />
              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 px-3 pb-3 pt-10 sm:px-4 sm:pb-4">
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '760ms' }}
                >
                  I
                </span>
                <span
                  className="da-hero-caption-line h-px flex-1 origin-left bg-[#ece5d5]/35"
                  style={{ animationDelay: '820ms' }}
                />
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '880ms' }}
                >
                  Editorial
                </span>
              </div>
            </div>

            {/* Towering center arch */}
            <div
              ref={archCenterRef}
              className="da-hero-arch relative h-full w-full overflow-hidden rounded-t-full bg-[#1c1c1b]"
              style={{ opacity: 0 }}
            >
              <img
                ref={imgCenterRef}
                src="/src/assets/images/danero_studio_desk_1798533609049.jpg"
                alt=""
                referrerPolicy="no-referrer"
                className="da-hero-img h-full w-full object-cover grayscale contrast-120 brightness-78 sepia-[.16]"
              />
              <div className="da-halftone absolute inset-0" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/70 via-transparent to-[#161616]/45" />

              {/* Tiny twinkling star sparks */}
              <CelestialStar
                points={4}
                className="da-hero-twinkle pointer-events-none absolute left-[14%] top-[24%] z-10 h-2.5 w-2.5 text-[#ece5d5]/80"
              />
              <CelestialStar
                points={4}
                className="da-hero-twinkle da-hero-twinkle-late pointer-events-none absolute right-[16%] top-[38%] z-10 h-2 w-2 text-[#ece5d5]/60"
              />

              {/* Wireframe orbital globe crowned inside center arch */}
              <div className="pointer-events-none absolute inset-x-0 top-4 sm:top-7 flex justify-center px-2 sm:px-3 text-[#ece5d5]">
                <div className="da-anim-sigil w-full flex justify-center" style={{ animationDelay: '600ms' }}>
                  <span className="da-hero-float da-hero-float-slow block w-full">
                    <OrbitalGlobe className="mx-auto w-[82%] max-w-[220px] drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]" />
                  </span>
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 px-3 pb-3 pt-10 sm:px-4 sm:pb-4">
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '840ms' }}
                >
                  II
                </span>
                <span
                  className="da-hero-caption-line h-px flex-1 origin-left bg-[#ece5d5]/40"
                  style={{ animationDelay: '900ms' }}
                />
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '960ms' }}
                >
                  Studio
                </span>
              </div>
            </div>

            {/* Right arch */}
            <div
              ref={archRightRef}
              className="da-hero-arch relative h-[72%] w-full overflow-hidden rounded-t-full bg-[#1c1c1b]"
              style={{ opacity: 0 }}
            >
              <img
                ref={imgRightRef}
                src="/src/assets/images/uxmm_showcase_1798533608089.jpg"
                alt=""
                referrerPolicy="no-referrer"
                className="da-hero-img h-full w-full object-cover grayscale contrast-125 brightness-82 sepia-[.14]"
              />
              <div className="da-halftone absolute inset-0" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161616]/78 via-transparent to-[#161616]/30" />
              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 px-3 pb-3 pt-10 sm:px-4 sm:pb-4">
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '920ms' }}
                >
                  III
                </span>
                <span
                  className="da-hero-caption-line h-px flex-1 origin-left bg-[#ece5d5]/35"
                  style={{ animationDelay: '980ms' }}
                />
                <span
                  className="da-hero-caption da-mono text-[8px] sm:text-[9px] uppercase tracking-[0.24em] text-[#ece5d5]/70"
                  style={{ animationDelay: '1040ms' }}
                >
                  Craft
                </span>
              </div>
            </div>

            {/* Monumental overlapping display title: black on ivory -> bone on charcoal */}
            <div
              ref={titleRef}
              className="da-hero-ink pointer-events-none absolute inset-x-0 top-1/2 z-20 flex flex-col items-center justify-center text-center will-change-transform px-1"
              style={{ transform: 'translate3d(0, -46%, 0)' }}
            >
              <h1
                aria-label="Danero Arama"
                className="da-poster da-hero-title text-[clamp(2.8rem,12.2vw,10.8rem)] font-bold uppercase leading-[0.86] tracking-[0.04em]"
              >
                {TITLE_LINES.map((line, lineIndex) => (
                  <span
                    key={line}
                    aria-hidden="true"
                    className={`block ${
                      lineIndex === 1
                        ? 'text-[clamp(2.45rem,10.4vw,9.1rem)] tracking-[0.09em] mt-1 sm:mt-2'
                        : ''
                    }`}
                  >
                    {line.split('').map((letter, charIndex) => (
                      <span
                        key={`${line}-${charIndex}`}
                        className="da-hero-letter"
                        style={{
                          animationDelay: `${300 + lineIndex * 210 + charIndex * 58}ms`,
                        }}
                      >
                        {letter}
                      </span>
                    ))}
                  </span>
                ))}
              </h1>

              <span
                aria-hidden="true"
                className="da-hero-subrule da-hero-rule-h mt-5 h-px w-28 sm:mt-6 sm:w-44"
                style={{ animationDelay: '1040ms' }}
              />
              <p className="da-hero-soft mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 da-mono text-[8px] sm:text-[10px] uppercase tracking-[0.24em] sm:mt-4 sm:gap-x-3">
                {SUBLINE_WORDS.map((word, index) => (
                  <span
                    key={`${word}-${index}`}
                    className={`da-hero-word ${word === '·' ? 'opacity-55' : ''}`}
                    style={{ animationDelay: `${1120 + index * 85}ms` }}
                  >
                    {word}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>

        {/* Pure barcode hairline baseline */}
        <div className="da-hero-soft da-hero-line relative z-20 flex items-end justify-between gap-4 border-t pt-3">
          <div
            className="da-hero-meta-item relative overflow-hidden"
            style={{ animationDelay: '700ms' }}
          >
            <EditorialBarcode className="h-5 sm:h-6 w-28 sm:w-40 opacity-80" />
            <span
              aria-hidden="true"
              className="da-hero-barcode-scan pointer-events-none absolute inset-y-0 w-1/3"
            />
          </div>
          <span
            className="da-hero-meta-item flex items-center gap-2 da-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em]"
            style={{ animationDelay: '820ms' }}
          >
            <span aria-hidden="true" className="da-hero-dot h-1 w-1 rounded-full bg-current" />
            00 · Volume
          </span>
        </div>
      </div>
    </section>
  );
}
