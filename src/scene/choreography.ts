export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export type JourneyBeatId = 'garden' | 'overhead' | 'opening' | 'radiance' | 'portfolio';

export interface JourneyState {
  progress: number;
  beat: JourneyBeatId;
  beatIndex: number;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  cameraFov: number;
  claspOpen: number;
  coverAngle: number;
  pageFan: number;
  lightIntensity: number;
  rayOpacity: number;
  whiteoutOpacity: number;
  portfolioOpacity: number;
  portfolioInteractive: boolean;
  gardenHudOpacity: number;
  overheadHudOpacity: number;
  openingHudOpacity: number;
  isDarkHeader: boolean;
  skyBrightness: number;
}

interface KeyframeShot {
  t: number;
  pos: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

const DESKTOP_SHOTS: KeyframeShot[] = [
  { t: 0.0, pos: { x: 4.9, y: 2.35, z: 6.4 }, target: { x: -0.35, y: 1.05, z: 0.0 }, fov: 40 },
  { t: 0.16, pos: { x: 3.1, y: 3.1, z: 4.7 }, target: { x: -0.1, y: 1.05, z: 0.0 }, fov: 39 },
  { t: 0.34, pos: { x: 0.0, y: 6.1, z: 1.65 }, target: { x: 0.0, y: 1.12, z: 0.0 }, fov: 37 },
  { t: 0.48, pos: { x: 0.0, y: 5.55, z: 1.35 }, target: { x: 0.0, y: 1.15, z: 0.0 }, fov: 36 },
  { t: 0.66, pos: { x: 0.0, y: 4.25, z: 1.05 }, target: { x: 0.0, y: 1.24, z: -0.05 }, fov: 40 },
  { t: 0.84, pos: { x: 0.0, y: 1.72, z: 0.18 }, target: { x: 0.0, y: 1.2, z: -0.02 }, fov: 56 },
  { t: 1.0, pos: { x: 0.0, y: 1.55, z: 0.12 }, target: { x: 0.0, y: 1.2, z: -0.02 }, fov: 62 },
];

const MOBILE_SHOTS: KeyframeShot[] = [
  { t: 0.0, pos: { x: 4.2, y: 2.6, z: 7.8 }, target: { x: 0.0, y: 0.95, z: 0.0 }, fov: 46 },
  { t: 0.16, pos: { x: 2.6, y: 3.6, z: 5.8 }, target: { x: 0.0, y: 1.05, z: 0.0 }, fov: 45 },
  { t: 0.34, pos: { x: 0.0, y: 7.1, z: 1.95 }, target: { x: 0.0, y: 1.12, z: 0.0 }, fov: 43 },
  { t: 0.48, pos: { x: 0.0, y: 6.3, z: 1.55 }, target: { x: 0.0, y: 1.15, z: 0.0 }, fov: 42 },
  { t: 0.66, pos: { x: 0.0, y: 4.65, z: 1.2 }, target: { x: 0.0, y: 1.24, z: -0.05 }, fov: 46 },
  { t: 0.84, pos: { x: 0.0, y: 1.82, z: 0.2 }, target: { x: 0.0, y: 1.2, z: -0.02 }, fov: 60 },
  { t: 1.0, pos: { x: 0.0, y: 1.62, z: 0.14 }, target: { x: 0.0, y: 1.2, z: -0.02 }, fov: 65 },
];

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleShots(shots: KeyframeShot[], progress: number): {
  pos: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
} {
  const p = clamp01(progress);
  if (p <= shots[0].t) {
    return { pos: { ...shots[0].pos }, target: { ...shots[0].target }, fov: shots[0].fov };
  }
  const last = shots[shots.length - 1];
  if (p >= last.t) {
    return { pos: { ...last.pos }, target: { ...last.target }, fov: last.fov };
  }

  for (let i = 0; i < shots.length - 1; i++) {
    const a = shots[i];
    const b = shots[i + 1];
    if (p >= a.t && p <= b.t) {
      const local = smootherstep(a.t, b.t, p);
      return {
        pos: {
          x: lerp(a.pos.x, b.pos.x, local),
          y: lerp(a.pos.y, b.pos.y, local),
          z: lerp(a.pos.z, b.pos.z, local),
        },
        target: {
          x: lerp(a.target.x, b.target.x, local),
          y: lerp(a.target.y, b.target.y, local),
          z: lerp(a.target.z, b.target.z, local),
        },
        fov: lerp(a.fov, b.fov, local),
      };
    }
  }

  return { pos: { ...last.pos }, target: { ...last.target }, fov: last.fov };
}

/**
 * Pure deterministic scroll-to-scene choreography mapper.
 * Progress 0.0 -> 1.0 transitions continuously through:
 *  0. Garden vista with closed heirloom book on stone plinth
 *  1. Upper/overhead view looking directly onto the book cover
 *  2. Clasp unlatches, heavy cover swings open, golden rays ignite
 *  3. Intense bright golden-white radiance floods the camera lens
 *  4. Illuminated portfolio emerges on sunlit ivory paper
 */
export function computeJourneyState(rawProgress: number, isMobile = false): JourneyState {
  const progress = clamp01(rawProgress);
  const shots = isMobile ? MOBILE_SHOTS : DESKTOP_SHOTS;
  const cam = sampleShots(shots, progress);

  // Brass clasp lifts slightly before the heavy cover begins to swing
  const claspOpen = smoothstep(0.38, 0.49, progress);

  // Heavy leather cover rotates from 0 (closed) to ~174 degrees open (3.04 rad)
  const coverProgress = smootherstep(0.42, 0.72, progress);
  const coverAngle = coverProgress * (Math.PI * 0.96);

  // Inner pages fan upward gently as cover opens
  const pageFan = smoothstep(0.46, 0.72, progress);

  // Radiant light erupts from the open pages and peaks strongly during the lens flood
  const lightRise = smoothstep(0.45, 0.78, progress);
  const lightSurge = Math.pow(smoothstep(0.62, 0.86, progress), 1.35);
  const lightIntensity = lightRise * 2.2 + lightSurge * 9.5;

  // Volumetric shaft opacity rises sharply as cover clears 35 deg
  const rayIn = smoothstep(0.46, 0.67, progress);
  const rayOut = 1 - smoothstep(0.86, 0.98, progress);
  const rayOpacity = rayIn * Math.max(0.25, rayOut);

  // Bright bone-ivory wash bridges the 3D book straight into the hero.
  // It reaches full light before the pinned Garden stage finishes and HOLDS,
  // giving the hero a clean ivory field to fade in over (no dead frames).
  const washIn = smoothstep(0.54, 0.72, progress);
  const whiteoutOpacity = Math.min(1, washIn * 1.25);

  // Portfolio surface fades cleanly into full brightness once light peak hits
  const portfolioOpacity = smoothstep(0.82, 0.93, progress);
  const portfolioInteractive = progress >= 0.86;

  // Beat-aligned editorial captions inside the 3D scroll journey (each with a readable hold)
  const gardenHudOpacity = 1 - smoothstep(0.14, 0.24, progress);
  const overheadHudOpacity =
    smoothstep(0.24, 0.31, progress) * (1 - smoothstep(0.41, 0.48, progress));
  const openingHudOpacity =
    smoothstep(0.48, 0.54, progress) * (1 - smoothstep(0.65, 0.72, progress));

  let beat: JourneyBeatId = 'garden';
  let beatIndex = 0;
  if (progress >= 0.84) {
    beat = 'portfolio';
    beatIndex = 4;
  } else if (progress >= 0.66) {
    beat = 'radiance';
    beatIndex = 3;
  } else if (progress >= 0.44) {
    beat = 'opening';
    beatIndex = 2;
  } else if (progress >= 0.22) {
    beat = 'overhead';
    beatIndex = 1;
  }

  return {
    progress,
    beat,
    beatIndex,
    cameraPos: cam.pos,
    cameraTarget: cam.target,
    cameraFov: cam.fov,
    claspOpen,
    coverAngle,
    pageFan,
    lightIntensity,
    rayOpacity,
    whiteoutOpacity,
    portfolioOpacity,
    portfolioInteractive,
    gardenHudOpacity,
    overheadHudOpacity,
    openingHudOpacity,
    isDarkHeader: progress < 0.76,
    skyBrightness: lerp(1.0, 1.38, smoothstep(0.5, 0.85, progress)),
  };
}

export function snapProgressToBeat(progress: number, beatCount = 5): number {
  if (beatCount <= 1) return 0;
  return Math.round(clamp01(progress) * (beatCount - 1)) / (beatCount - 1);
}

export function computeDampedValue(
  current: number,
  target: number,
  lambda: number,
  dtSeconds: number
): number {
  const safeDt = Math.min(0.05, Math.max(0, dtSeconds));
  const alpha = 1 - Math.exp(-lambda * safeDt);
  return current + (target - current) * alpha;
}
