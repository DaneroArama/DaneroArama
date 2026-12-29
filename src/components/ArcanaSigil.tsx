import type { ArcanaSigilKey } from '../content/majorArcana';

interface ArcanaSigilProps {
  sigil: ArcanaSigilKey;
  className?: string;
}

/**
 * Hairline monochrome geometric emblems for all 22 Major Arcana cards.
 * Drawn strictly with fine 1.1–1.4px strokes to match the editorial poster style.
 */
export function ArcanaSigil({ sigil, className = 'w-20 h-20' }: ArcanaSigilProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {sigil === 'fool' && (
        <>
          <circle cx="50" cy="50" r="34" strokeDasharray="3 5" />
          <path d="M22 72 L50 22 L78 72" />
          <circle cx="50" cy="22" r="5" fill="currentColor" />
          <path d="M50 54 L66 70" />
        </>
      )}
      {sigil === 'magician' && (
        <>
          <path d="M32 30 C32 22 44 22 50 30 C56 38 68 38 68 30 C68 22 56 22 50 30 C44 38 32 38 32 30 Z" />
          <line x1="50" y1="42" x2="50" y2="82" />
          <polygon points="50,44 58,56 50,68 42,56" />
          <circle cx="30" cy="68" r="3" />
          <circle cx="70" cy="68" r="3" />
        </>
      )}
      {sigil === 'priestess' && (
        <>
          <line x1="28" y1="22" x2="28" y2="82" />
          <line x1="72" y1="22" x2="72" y2="82" />
          <path d="M58 26 A20 20 0 1 0 58 62 A15 15 0 1 1 58 26 Z" fill="currentColor" />
          <circle cx="50" cy="76" r="6" />
        </>
      )}
      {sigil === 'empress' && (
        <>
          <circle cx="50" cy="40" r="20" />
          <line x1="50" y1="60" x2="50" y2="84" />
          <line x1="36" y1="74" x2="64" y2="74" />
          <path d="M50 26 L54 36 L64 40 L54 44 L50 54 L46 44 L36 40 L46 36 Z" fill="currentColor" />
        </>
      )}
      {sigil === 'emperor' && (
        <>
          <rect x="26" y="26" width="48" height="48" />
          <polygon points="50,14 86,50 50,86 14,50" />
          <circle cx="50" cy="50" r="9" />
          <line x1="50" y1="26" x2="50" y2="74" />
        </>
      )}
      {sigil === 'hierophant' && (
        <>
          <line x1="50" y1="16" x2="50" y2="84" />
          <line x1="28" y1="30" x2="72" y2="30" />
          <line x1="22" y1="46" x2="78" y2="46" />
          <line x1="34" y1="62" x2="66" y2="62" />
          <circle cx="50" cy="18" r="4" fill="currentColor" />
        </>
      )}
      {sigil === 'lovers' && (
        <>
          <circle cx="38" cy="52" r="22" />
          <circle cx="62" cy="52" r="22" />
          <polygon points="50,16 56,28 50,34 44,28" fill="currentColor" />
          <line x1="50" y1="34" x2="50" y2="80" />
        </>
      )}
      {sigil === 'chariot' && (
        <>
          <path d="M22 44 L50 18 L78 44 L70 76 L30 76 Z" />
          <circle cx="36" cy="76" r="9" />
          <circle cx="64" cy="76" r="9" />
          <path d="M40 38 L60 38 M50 28 L50 58" />
        </>
      )}
      {sigil === 'strength' && (
        <>
          <circle cx="50" cy="54" r="24" />
          <path d="M36 22 C36 16 45 16 50 22 C55 28 64 28 64 22 C64 16 55 16 50 22 C45 28 36 28 36 22 Z" />
          <polygon points="50,38 58,54 50,70 42,54" />
        </>
      )}
      {sigil === 'hermit' && (
        <>
          <path d="M50 16 L70 80 L30 80 Z" />
          <polygon points="50,34 59,48 50,62 41,48" fill="currentColor" />
          <line x1="50" y1="16" x2="50" y2="8" />
          <line x1="34" y1="48" x2="18" y2="48" strokeDasharray="2 4" />
          <line x1="66" y1="48" x2="82" y2="48" strokeDasharray="2 4" />
        </>
      )}
      {sigil === 'wheel' && (
        <>
          <circle cx="50" cy="50" r="34" />
          <circle cx="50" cy="50" r="22" />
          <circle cx="50" cy="50" r="5" fill="currentColor" />
          <line x1="50" y1="16" x2="50" y2="84" />
          <line x1="16" y1="50" x2="84" y2="50" />
          <line x1="26" y1="26" x2="74" y2="74" />
          <line x1="74" y1="26" x2="26" y2="74" />
        </>
      )}
      {sigil === 'justice' && (
        <>
          <line x1="50" y1="16" x2="50" y2="84" />
          <line x1="20" y1="34" x2="80" y2="34" />
          <path d="M20 34 L12 58 L28 58 Z" />
          <path d="M80 34 L72 58 L88 58 Z" />
          <line x1="36" y1="84" x2="64" y2="84" />
        </>
      )}
      {sigil === 'hanged' && (
        <>
          <line x1="22" y1="20" x2="78" y2="20" />
          <line x1="50" y1="20" x2="50" y2="46" />
          <polygon points="28,46 72,46 50,82" />
          <circle cx="50" cy="64" r="10" strokeDasharray="2 3" />
        </>
      )}
      {sigil === 'death' && (
        <>
          <circle cx="50" cy="50" r="30" />
          <path d="M50 20 A30 30 0 0 1 50 80 Z" fill="currentColor" />
          <line x1="18" y1="82" x2="82" y2="18" />
        </>
      )}
      {sigil === 'temperance' && (
        <>
          <polygon points="50,18 76,68 24,68" />
          <polygon points="50,82 76,32 24,32" />
          <circle cx="50" cy="50" r="10" />
        </>
      )}
      {sigil === 'devil' && (
        <>
          <polygon points="50,78 20,26 80,26" />
          <polygon points="50,24 64,54 36,54" />
          <circle cx="50" cy="54" r="28" strokeDasharray="3 5" />
        </>
      )}
      {sigil === 'tower' && (
        <>
          <rect x="34" y="34" width="32" height="50" />
          <path d="M28 34 L38 22 L50 30 L62 20 L72 34" />
          <path d="M74 14 L52 44 L62 44 L38 72" />
        </>
      )}
      {sigil === 'star' && (
        <>
          <path
            d="M50 10 L57 38 L86 30 L64 50 L86 70 L57 62 L50 90 L43 62 L14 70 L36 50 L14 30 L43 38 Z"
            fill="currentColor"
          />
          <circle cx="50" cy="50" r="34" strokeDasharray="2 6" />
        </>
      )}
      {sigil === 'moon' && (
        <>
          <path d="M62 22 A28 28 0 1 0 62 78 A21 21 0 1 1 62 22 Z" fill="currentColor" />
          <circle cx="72" cy="34" r="2.5" fill="currentColor" />
          <circle cx="78" cy="50" r="1.8" fill="currentColor" />
          <path d="M16 84 Q34 76 50 84 T84 84" />
        </>
      )}
      {sigil === 'sun' && (
        <>
          <circle cx="50" cy="50" r="18" fill="currentColor" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            const x1 = 50 + Math.cos(angle) * 24;
            const y1 = 50 + Math.sin(angle) * 24;
            const x2 = 50 + Math.cos(angle) * (i % 2 === 0 ? 40 : 33);
            const y2 = 50 + Math.sin(angle) * (i % 2 === 0 ? 40 : 33);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </>
      )}
      {sigil === 'judgement' && (
        <>
          <circle cx="50" cy="34" r="16" />
          <line x1="50" y1="18" x2="50" y2="50" />
          <line x1="34" y1="34" x2="66" y2="34" />
          <path d="M22 76 L50 54 L78 76" />
          <line x1="20" y1="84" x2="80" y2="84" />
        </>
      )}
      {sigil === 'world' && (
        <>
          <ellipse cx="50" cy="50" rx="34" ry="20" />
          <ellipse cx="50" cy="50" rx="18" ry="34" />
          <circle cx="50" cy="50" r="34" />
          <line x1="16" y1="50" x2="84" y2="50" />
          <circle cx="50" cy="50" r="5" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
