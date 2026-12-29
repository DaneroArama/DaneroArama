import { type MajorArcanaCard } from '../content/majorArcana.ts';

export type SpreadPosition = 'path' | 'trial' | 'horizon';

export const SPREAD_SLOTS: Array<{
  key: SpreadPosition;
  roman: string;
  label: string;
  hint: string;
}> = [
  { key: 'path', roman: 'I', label: 'The Path', hint: 'Where you currently stand' },
  { key: 'trial', roman: 'II', label: 'The Trial', hint: 'What you may need to overcome' },
  { key: 'horizon', roman: 'III', label: 'The Horizon', hint: 'What possibilities lie ahead' },
];

export interface FanCardPose {
  x: number;
  y: number;
  rotateDeg: number;
  zIndex: number;
}

export interface ThreeCardReading {
  threads: Array<{
    slot: SpreadPosition;
    roman: string;
    label: string;
    hint: string;
    card: MajorArcanaCard;
    line: string;
  }>;
  synthesis: string;
}

/**
 * Fisher-Yates shuffle returning a new array without mutating the source deck.
 * Accepts an optional RNG for deterministic unit testing.
 */
export function shuffleDeck<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Computes sweeping symmetric fan positions for all 22 Major Arcana cards.
 * Scales smoothly for mobile vs desktop while keeping every card selectable.
 */
export function computeFanCardPose(
  index: number,
  total: number,
  spreadFactor: number,
  isMobile: boolean
): FanCardPose {
  const safeTotal = Math.max(2, total);
  const t = index / (safeTotal - 1); // 0..1
  const centered = t * 2 - 1; // -1..1

  const maxAngle = isMobile ? 25 : 42;
  const maxX = isMobile ? 132 : 470;
  const arcDrop = isMobile ? 46 : 118;

  const s = Math.max(0, Math.min(1, spreadFactor));

  return {
    x: centered * maxX * s || 0,
    y: centered * centered * arcDrop * s || 0,
    rotateDeg: centered * maxAngle * s || 0,
    zIndex: index + 1,
  };
}

/**
 * Builds a clear, plain-English reading for the 3-card future spread:
 * I — The Path (where you stand), II — The Trial (what to overcome),
 * III — The Horizon (what lies ahead). The synthesis ties the three together
 * into one direct takeaway.
 */
export function buildThreeCardReading(
  drawn: readonly [MajorArcanaCard, MajorArcanaCard, MajorArcanaCard]
): ThreeCardReading {
  const [path, trial, horizon] = drawn;

  return {
    threads: [
      {
        slot: 'path',
        roman: 'I',
        label: 'The Path',
        hint: 'Where you currently stand',
        card: path,
        line: path.pathNote,
      },
      {
        slot: 'trial',
        roman: 'II',
        label: 'The Trial',
        hint: 'What you may need to overcome',
        card: trial,
        line: trial.trialNote,
      },
      {
        slot: 'horizon',
        roman: 'III',
        label: 'The Horizon',
        hint: 'What possibilities lie ahead',
        card: horizon,
        line: horizon.horizonNote,
      },
    ],
    synthesis: `Where you stand: ${path.name} — ${path.meaning} What may need overcoming: ${trial.name} — ${trial.meaning} What lies ahead: ${horizon.name} — ${horizon.meaning}`,
  };
}
