export type SymbolId =
  | 'seven'
  | 'watermelon'
  | 'grapes'
  | 'plum'
  | 'orange'
  | 'lemon'
  | 'cherries'
  | 'star';

export interface SymbolDefinition {
  id: SymbolId;
  name: string;
  isScatter: boolean;
  /** Multipliers of TOTAL BET (1x = total bet across all 5 paylines) */
  payouts: Partial<Record<2 | 3 | 4 | 5, number>>;
}

export const SYMBOLS: Record<SymbolId, SymbolDefinition> = {
  seven: {
    id: 'seven',
    name: 'Lucky 7',
    isScatter: false,
    payouts: { 5: 1000, 4: 200, 3: 20 },
  },
  watermelon: {
    id: 'watermelon',
    name: 'Watermelon',
    isScatter: false,
    payouts: { 5: 100, 4: 40, 3: 10 },
  },
  grapes: {
    id: 'grapes',
    name: 'Grapes',
    isScatter: false,
    payouts: { 5: 100, 4: 40, 3: 10 },
  },
  plum: {
    id: 'plum',
    name: 'Plum',
    isScatter: false,
    payouts: { 5: 40, 4: 10, 3: 4 },
  },
  orange: {
    id: 'orange',
    name: 'Orange',
    isScatter: false,
    payouts: { 5: 40, 4: 10, 3: 4 },
  },
  lemon: {
    id: 'lemon',
    name: 'Lemon',
    isScatter: false,
    payouts: { 5: 40, 4: 10, 3: 4 },
  },
  cherries: {
    id: 'cherries',
    name: 'Cherries',
    isScatter: false,
    payouts: { 5: 40, 4: 10, 3: 4, 2: 1 },
  },
  star: {
    id: 'star',
    name: 'Star (Scatter)',
    isScatter: true,
    payouts: { 5: 50, 4: 10, 3: 2 },
  },
};

export const SYMBOL_ORDER: SymbolId[] = [
  'seven',
  'watermelon',
  'grapes',
  'plum',
  'orange',
  'lemon',
  'cherries',
  'star',
];

export const REEL_COUNT = 5;
export const ROW_COUNT = 3;

/**
 * 5 classic paylines on a 5x3 grid (row indices 0 = top, 1 = middle, 2 = bottom).
 * Line 1: Middle row
 * Line 2: Top row
 * Line 3: Bottom row
 * Line 4: V shape
 * Line 5: Inverted V shape
 */
export const PAYLINES: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
];

/**
 * Explicit reel strips (length 32 per reel).
 * Counts per reel:
 *   seven: 2, watermelon: 3, grapes: 3, plum: 5, orange: 5, lemon: 5, cherries: 6, star: 2 (reels 0-2),
 *   plus 1 extra symbol per reel to calibrate base RTP cleanly to ~95.36% (total ~95.86% with progressive jackpots).
 * Both 'seven' and 'star' are spaced >= 3 stops apart on every reel so at most one is ever visible per reel.
 */
export const REEL_STRIPS: ReadonlyArray<ReadonlyArray<SymbolId>> = [
  // Reel 1 (32 stops)
  [
    'cherries', 'lemon', 'orange', 'plum', 'watermelon', 'cherries', 'star', 'orange',
    'lemon', 'grapes', 'cherries', 'plum', 'seven', 'lemon', 'orange', 'watermelon',
    'cherries', 'plum', 'grapes', 'lemon', 'orange', 'cherries', 'star', 'plum',
    'watermelon', 'lemon', 'cherries', 'seven', 'orange', 'grapes', 'plum', 'lemon',
  ],
  // Reel 2 (32 stops)
  [
    'orange', 'cherries', 'plum', 'lemon', 'grapes', 'orange', 'star', 'cherries',
    'plum', 'watermelon', 'orange', 'lemon', 'seven', 'cherries', 'plum', 'grapes',
    'lemon', 'orange', 'watermelon', 'cherries', 'plum', 'lemon', 'star', 'orange',
    'grapes', 'cherries', 'plum', 'seven', 'lemon', 'watermelon', 'orange', 'plum',
  ],
  // Reel 3 (32 stops)
  [
    'plum', 'orange', 'cherries', 'lemon', 'watermelon', 'plum', 'star', 'lemon',
    'cherries', 'grapes', 'plum', 'orange', 'seven', 'lemon', 'cherries', 'watermelon',
    'orange', 'plum', 'grapes', 'cherries', 'lemon', 'orange', 'star', 'plum',
    'watermelon', 'cherries', 'lemon', 'seven', 'plum', 'grapes', 'orange', 'lemon',
  ],
  // Reel 4 (32 stops)
  [
    'lemon', 'plum', 'cherries', 'orange', 'grapes', 'lemon', 'star', 'plum',
    'orange', 'watermelon', 'lemon', 'cherries', 'seven', 'plum', 'orange', 'grapes',
    'cherries', 'lemon', 'watermelon', 'plum', 'orange', 'cherries', 'plum', 'lemon',
    'grapes', 'orange', 'cherries', 'seven', 'plum', 'watermelon', 'lemon', 'orange',
  ],
  // Reel 5 (32 stops)
  [
    'cherries', 'orange', 'plum', 'lemon', 'watermelon', 'cherries', 'star', 'plum',
    'lemon', 'grapes', 'orange', 'cherries', 'seven', 'plum', 'lemon', 'watermelon',
    'orange', 'cherries', 'grapes', 'plum', 'lemon', 'orange', 'cherries', 'plum',
    'watermelon', 'lemon', 'orange', 'seven', 'cherries', 'grapes', 'plum', 'lemon',
  ],
];

export const BET_STEPS: readonly number[] = [
  0.5, 1, 2, 5, 10, 20, 50,
];

export const DEFAULT_BET = 1;

export const DEPOSIT_AMOUNTS: readonly number[] = [100, 500, 1000];

export type JackpotTier = 'mini' | 'medium' | 'grand';

export interface JackpotConfig {
  tier: JackpotTier;
  label: string;
  baseAmount: number;
  /** Fraction of each spin's bet added to this pool */
  contributionRate: number;
  /**
   * Probability per unit bet (bet = 1.00) of triggering this jackpot.
   * Actual trigger chance scales linearly with bet (hitProbability * bet),
   * keeping seed EV constant across all bet sizes so total Slots RTP stays ~95.86%.
   */
  hitProbability: number;
}

export const JACKPOT_CONFIGS: Record<JackpotTier, JackpotConfig> = {
  mini: {
    tier: 'mini',
    label: 'MINI',
    baseAmount: 100,
    contributionRate: 0.0015,
    hitProbability: 1 / 100_000, // 0.10% seed RTP + 0.15% contrib = 0.25%
  },
  medium: {
    tier: 'medium',
    label: 'MEDIUM',
    baseAmount: 500,
    contributionRate: 0.0008,
    hitProbability: 1 / 1_000_000, // 0.05% seed RTP + 0.08% contrib = 0.13%
  },
  grand: {
    tier: 'grand',
    label: 'GRAND',
    baseAmount: 10000,
    contributionRate: 0.0008,
    hitProbability: 1 / 25_000_000, // 0.04% seed RTP + 0.08% contrib = 0.12%
  },
};

export const JACKPOT_TIERS: readonly JackpotTier[] = ['grand', 'medium', 'mini'];
