import type { SymbolId } from '../core/config.ts';

/**
 * 100% original inline SVG artwork for all 8 slot symbols.
 * Clean geometric vector illustrations with zero external images.
 */
const SYMBOL_SVGS: Record<SymbolId, string> = {
  seven: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <defs>
      <linearGradient id="sevGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ff5a36"/>
        <stop offset="55%" stop-color="#e01e2b"/>
        <stop offset="100%" stop-color="#990d1a"/>
      </linearGradient>
    </defs>
    <path d="M18 18 H82 L82 32 L49 86 H31 L62 34 H18 Z" fill="url(#sevGrad)" stroke="#ffd166" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M24 24 H74" stroke="#ffb3a7" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
  </svg>`,

  watermelon: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M12 58 A38 38 0 0 0 88 58 Z" fill="#1e824c" stroke="#114b2c" stroke-width="3"/>
    <path d="M17 58 A33 33 0 0 0 83 58 Z" fill="#d9f2d0"/>
    <path d="M21 58 A29 29 0 0 0 79 58 Z" fill="#ef3b4e"/>
    <ellipse cx="38" cy="67" rx="2.5" ry="4.5" fill="#1f1b24" transform="rotate(-18 38 67)"/>
    <ellipse cx="50" cy="72" rx="2.5" ry="4.5" fill="#1f1b24"/>
    <ellipse cx="62" cy="67" rx="2.5" ry="4.5" fill="#1f1b24" transform="rotate(18 62 67)"/>
    <ellipse cx="44" cy="62" rx="2" ry="3.8" fill="#1f1b24" transform="rotate(-10 44 62)"/>
    <ellipse cx="56" cy="62" rx="2" ry="3.8" fill="#1f1b24" transform="rotate(10 56 62)"/>
    <path d="M20 56 H80" stroke="#ff8fa3" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
  </svg>`,

  grapes: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M50 14 C50 22 46 28 46 30" stroke="#5c3d2e" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M52 20 C62 12 72 16 70 26 C62 28 55 25 52 20 Z" fill="#38a169" stroke="#22543d" stroke-width="2"/>
    <g fill="#7c3aed" stroke="#4c1d95" stroke-width="2.5">
      <circle cx="38" cy="38" r="11"/>
      <circle cx="52" cy="36" r="11"/>
      <circle cx="64" cy="40" r="11"/>
      <circle cx="34" cy="53" r="11"/>
      <circle cx="48" cy="52" r="11"/>
      <circle cx="62" cy="54" r="11"/>
      <circle cx="42" cy="67" r="11"/>
      <circle cx="56" cy="67" r="11"/>
      <circle cx="49" cy="80" r="10.5"/>
    </g>
    <g fill="#c4b5fd" opacity="0.55">
      <circle cx="35" cy="34" r="3"/>
      <circle cx="49" cy="32" r="3"/>
      <circle cx="45" cy="48" r="3"/>
      <circle cx="46" cy="76" r="2.8"/>
    </g>
  </svg>`,

  plum: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M50 16 L54 28" stroke="#5c3d2e" stroke-width="4" stroke-linecap="round"/>
    <path d="M54 22 C65 14 75 19 71 29 C63 30 57 27 54 22 Z" fill="#2f9e44" stroke="#1b5e20" stroke-width="2"/>
    <ellipse cx="50" cy="57" rx="28" ry="31" fill="#6b21a8" stroke="#3b0764" stroke-width="3"/>
    <path d="M50 28 C44 45 44 68 50 86" stroke="#4c1d95" stroke-width="3" fill="none" opacity="0.7"/>
    <ellipse cx="38" cy="46" rx="6" ry="12" fill="#d8b4fe" opacity="0.4" transform="rotate(-15 38 46)"/>
  </svg>`,

  orange: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M50 15 L50 25" stroke="#5c3d2e" stroke-width="4" stroke-linecap="round"/>
    <path d="M51 20 C62 12 72 18 67 27 C59 28 54 25 51 20 Z" fill="#2f9e44" stroke="#1b5e20" stroke-width="2"/>
    <circle cx="50" cy="56" r="31" fill="#f97316" stroke="#9a3412" stroke-width="3"/>
    <circle cx="39" cy="44" r="9" fill="#fed7aa" opacity="0.45"/>
    <circle cx="62" cy="64" r="2" fill="#c2410c" opacity="0.6"/>
    <circle cx="54" cy="72" r="1.8" fill="#c2410c" opacity="0.6"/>
    <circle cx="67" cy="54" r="1.8" fill="#c2410c" opacity="0.6"/>
  </svg>`,

  lemon: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M22 68 C16 62 18 46 32 34 C46 22 64 18 76 24 C84 28 84 44 70 60 C56 76 34 78 22 68 Z" fill="#facc15" stroke="#a16207" stroke-width="3"/>
    <path d="M36 42 C46 32 58 28 66 30" stroke="#fef9c3" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.75"/>
    <path d="M74 23 C80 16 86 19 82 26" fill="#2f9e44" stroke="#1b5e20" stroke-width="2"/>
  </svg>`,

  cherries: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M34 58 C38 36 48 22 58 16 C56 30 62 44 68 58" stroke="#3f6212" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M58 18 C70 12 80 18 76 28 C67 29 61 25 58 18 Z" fill="#22c55e" stroke="#14532d" stroke-width="2"/>
    <circle cx="34" cy="68" r="18" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
    <circle cx="66" cy="70" r="18" fill="#e11d48" stroke="#881337" stroke-width="3"/>
    <circle cx="28" cy="62" r="4.5" fill="#fecaca" opacity="0.65"/>
    <circle cx="60" cy="64" r="4.5" fill="#fecdd3" opacity="0.65"/>
  </svg>`,

  star: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <defs>
      <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="50%" stop-color="#facc15"/>
        <stop offset="100%" stop-color="#d97706"/>
      </linearGradient>
    </defs>
    <polygon points="50,10 61,36 90,38 68,57 75,85 50,70 25,85 32,57 10,38 39,36" fill="url(#starGrad)" stroke="#92400e" stroke-width="3.5" stroke-linejoin="round"/>
    <polygon points="50,24 56,41 74,42 60,53 64,70 50,61 36,70 40,53 26,42 44,41" fill="#fef9c3" opacity="0.45"/>
  </svg>`,
};

export function renderSymbolSvg(symbolId: SymbolId): string {
  return SYMBOL_SVGS[symbolId];
}
