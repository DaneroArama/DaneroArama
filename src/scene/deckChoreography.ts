export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export interface DeckCardPose {
  /** Horizontal offset as percentage of viewport-scaled spread width (-1..1 range multiplier) */
  xOffset: number;
  /** Vertical arc offset in pixels */
  yOffset: number;
  /** Rotation angle in degrees for physical card fan */
  rotateDeg: number;
  /** RotateY flip in degrees (180 = face down back, 0 = face up artwork) */
  flipDeg: number;
  /** Scale factor */
  scale: number;
  /** Opacity (0..1) */
  opacity: number;
  /** Z-index layer */
  zIndex: number;
}

export interface DeckChoreographyState {
  progress: number;
  stage: 'stacked' | 'dealing' | 'fan' | 'showdown';
  stageIndex: number;
  cards: [DeckCardPose, DeckCardPose, DeckCardPose, DeckCardPose, DeckCardPose];
  headlineOpacity: number;
  bossReveal: number;
}

/**
 * Pure deterministic scroll choreography for the 5-card playing card deck.
 * Scroll 0.00..0.16: tight sealed stack (cards face down).
 * Scroll 0.16..0.54: cards deal outward & flip face up into a heroic fan.
 * Scroll 0.54..0.82: full symmetrical 5-card playing fan showdown facing THE FUTURE (center XX card).
 * Scroll 0.82..1.00: Vanguard cards lock wide framing the towering Boss card in center.
 */
export function computeDeckState(rawProgress: number, isMobile = false): DeckChoreographyState {
  const progress = clamp01(rawProgress);

  const deal = smoothstep(0.08, 0.48, progress);
  const flip = smoothstep(0.18, 0.52, progress);
  const showdown = smoothstep(0.62, 0.94, progress);

  let stage: DeckChoreographyState['stage'] = 'stacked';
  let stageIndex = 0;
  if (progress >= 0.72) {
    stage = 'showdown';
    stageIndex = 2;
  } else if (progress >= 0.34) {
    stage = 'fan';
    stageIndex = 1;
  } else if (progress >= 0.08) {
    stage = 'dealing';
    stageIndex = 0;
  }

  // Spread multipliers on desktop vs compact stacked horizontal arc on mobile
  const spread = isMobile ? 0.58 : 1;

  // Target horizontal fan slots:
  // Index 0: I UXMM (Inner Left)
  // Index 1: II Clay Studio (Outer Left)
  // Index 2: XX The Future Boss (Center Anchor!)
  // Index 3: III Web Platform (Inner Right)
  // Index 4: IV Disciplines (Outer Right)
  const slots = [
    { x: -1.32 * spread, y: 24, rot: -10, z: 30 },
    { x: -2.42 * spread, y: 82, rot: -19, z: 20 },
    { x: 0, y: -14, rot: 0, z: 40 },
    { x: 1.32 * spread, y: 24, rot: 10, z: 30 },
    { x: 2.42 * spread, y: 82, rot: 19, z: 20 },
  ];

  // Stack order offsets before dealing
  const stackOffsets = [
    { x: -0.04, y: -8, rot: -3.5 },
    { x: 0.03, y: -4, rot: 2.2 },
    { x: 0, y: 0, rot: 0 },
    { x: -0.02, y: 4, rot: -1.8 },
    { x: 0.04, y: 8, rot: 3.1 },
  ];

  const cards = slots.map((slot, idx) => {
    const isBoss = idx === 2;
    const localDeal = smoothstep(0.05 + Math.abs(idx - 2) * 0.06, 0.5 + Math.abs(idx - 2) * 0.07, progress);
    const localFlip = smoothstep(
      isBoss ? 0.34 : 0.14 + Math.abs(idx - 2) * 0.05,
      isBoss ? 0.64 : 0.44 + Math.abs(idx - 2) * 0.06,
      progress
    );

    const xBase = stackOffsets[idx].x + (slot.x - stackOffsets[idx].x) * localDeal;
    const xShowdownPush = isBoss ? 0 : Math.sign(slot.x) * showdown * (isMobile ? 0.08 : 0.24);
    const yVal = stackOffsets[idx].y + (slot.y - stackOffsets[idx].y) * localDeal - (isBoss ? showdown * 18 : 0);
    const rotVal = stackOffsets[idx].rot + (slot.rot - stackOffsets[idx].rot) * localDeal;
    const flipDeg = (1 - localFlip) * 180;
    const scale = isBoss
      ? 0.96 + localDeal * 0.08 + showdown * 0.12
      : 0.92 + localDeal * 0.04 - showdown * 0.03;

    return {
      xOffset: xBase + xShowdownPush,
      yOffset: yVal,
      rotateDeg: rotVal * (1 - showdown * 0.18),
      flipDeg,
      scale,
      opacity: isMobile && Math.abs(idx - 2) === 2 ? Math.max(0.42, 1 - showdown * 0.45) : 1,
      zIndex: slot.z,
    };
  }) as DeckChoreographyState['cards'];

  return {
    progress,
    stage,
    stageIndex,
    cards,
    headlineOpacity: 0.92 + smoothstep(0.05, 0.3, progress) * 0.08,
    bossReveal: smoothstep(0.4, 0.85, progress) + deal * 0 + flip * 0,
  };
}

export interface CircularCardPose {
  /** Shortest signed index distance from active wheel crown center */
  delta: number;
  /** Angle in degrees around the hidden lower pivot (0 = top center crown) */
  angleDeg: number;
  /** Horizontal offset from stage center in pixels */
  x: number;
  /** Vertical offset from crown apex in pixels (curves downward along semicircle) */
  y: number;
  /** Card tilt angle following the semicircle arc tangent */
  rotateZ: number;
  /** Scale emphasizing the active crown card */
  scale: number;
  /** 1 = face up, 0 = face down stacked pack */
  flipDeg: number;
  /** Visibility fade strictly showing the upper half-semicircle arc */
  opacity: number;
  /** Stacking layer prioritizing crown center card */
  zIndex: number;
  /** True when card sits within the visible upper semicircle viewport */
  visible: boolean;
  /** True when card sits at the crown center */
  isCenter: boolean;
}

/**
 * Shortest wrapped signed distance on a ring of length `total`.
 * Guarantees endless seamless circular looping (e.g. from index 9 straight to index 0).
 */
export function wrapCircularDelta(index: number, offset: number, total: number): number {
  if (total <= 0) return 0;
  let d = (index - offset) % total;
  if (d > total / 2) d -= total;
  if (d < -total / 2) d += total;
  return d;
}

/**
 * Computes one card's pose during:
 *  - `spread = 0`: tight single packed deck centered face-down
 *  - `spread = 1`: upper half-semicircle rotating wheel where the lower half sits below the viewport
 */
export function computeCircularCardPose(
  index: number,
  total: number,
  spread: number,
  wheelOffset: number,
  radiusX: number,
  radiusY: number,
  isMobile = false
): CircularCardPose {
  const s = clamp01(spread);
  const delta = wrapCircularDelta(index, wheelOffset, total);

  // Each step along the ring rotates by an angular stride so ~5 cards span the upper semicircle on desktop, ~3 on mobile
  const angleStepDeg = isMobile ? 31 : 24;
  const targetAngleDeg = delta * angleStepDeg;
  const angleRad = (targetAngleDeg * Math.PI) / 180;

  // Packed stack micro-offsets centered vertically so spread=0 reads clearly as ONE unified physical deck
  const stackX = ((index % 5) - 2) * 1.6;
  const stackY = (Math.min(index, 9) - 4.5) * 1.5;
  const stackRot = ((index % 2 === 0 ? -1 : 1) * (index % 4)) * 0.85;

  // Upper semicircle arc curving smoothly downward from the centered apex
  const circleX = Math.sin(angleRad) * radiusX;
  const circleY = (1 - Math.cos(angleRad)) * radiusY;
  const circleRot = targetAngleDeg * 0.62;

  const dealEased = smoothstep(0.0, 0.85, s);
  const x = stackX + (circleX - stackX) * dealEased;
  const y = stackY + (circleY - stackY) * dealEased;
  const rotateZ = stackRot + (circleRot - stackRot) * dealEased;

  // Smooth face-up flip rippling outward from the center as the pack opens
  const flipStart = 0.08 + Math.min(Math.abs(delta), 3) * 0.05;
  const flipEnd = Math.min(0.88, flipStart + 0.42);
  const flipProgress = smoothstep(flipStart, flipEnd, s);
  const flipDeg = (1 - flipProgress) * 180;

  // Only render clean upper semicircle half (no lower-half peeks at bottom corners)
  const visibleLimitDeg = isMobile ? 54 : 68;
  const absAngle = Math.abs(targetAngleDeg);
  const arcFade =
    s < 0.15
      ? 1
      : 1 - smoothstep(visibleLimitDeg - 18, visibleLimitDeg + 4, absAngle);

  // Keep active center card at razor-sharp native 1.0 scale; subtly taper flanking cards
  const centerWeight = Math.max(0, 1 - Math.abs(delta) * 0.55);
  const scale = (0.86 + centerWeight * 0.14) * (0.96 + dealEased * 0.04);
  const zIndex = s < 0.15 ? 40 - index : Math.round(50 - Math.abs(delta) * 8);

  return {
    delta,
    angleDeg: targetAngleDeg,
    x,
    y,
    rotateZ,
    scale,
    flipDeg,
    opacity: clamp01(arcFade),
    zIndex,
    visible: arcFade > 0.04,
    isCenter: Math.abs(delta) < 0.45,
  };
}

