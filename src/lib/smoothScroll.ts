import Lenis from 'lenis';

/**
 * Shared Lenis smooth-scrolling controller.
 *
 * Lenis drives the real window scroll position every frame, so all existing
 * scroll listeners, sticky stages, parallax math and the 3D Garden scene keep
 * working unchanged — they simply receive silky, damped scroll values.
 *
 * `respectReducedMotion` (default true) makes Lenis drop smoothing and turn
 * programmatic scrolls instant when the user prefers reduced motion.
 */

let lenis: Lenis | null = null;
let lockDepth = 0;

export function initSmoothScroll(): () => void {
  if (lenis) return () => {};

  const instance = new Lenis({
    autoRaf: true,
    lerp: 0.09,
    wheelMultiplier: 1,
    smoothWheel: true,
    anchors: false,
    respectReducedMotion: true,
  });
  lenis = instance;

  if (lockDepth > 0) instance.stop();

  return () => {
    instance.destroy();
    if (lenis === instance) lenis = null;
  };
}

/** Pause page smoothing while a focused overlay or modal is open. */
export function lockSmoothScroll(): void {
  lockDepth += 1;
  lenis?.stop();
}

/** Resume page smoothing once the last overlay has closed. */
export function unlockSmoothScroll(): void {
  lockDepth = Math.max(0, lockDepth - 1);
  if (lockDepth === 0) lenis?.start();
}

/** Smoothly scroll to a section by DOM id. */
export function scrollToSectionId(sectionId: string): void {
  const target = document.getElementById(sectionId);
  if (!target) return;

  if (lenis) {
    lenis.scrollTo(target, { duration: 1.5 });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** Smoothly return to the very top of the page. */
export function scrollToTop(): void {
  if (lenis) {
    lenis.scrollTo(0, { duration: 1.6 });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
