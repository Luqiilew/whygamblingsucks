import { roundCurrency } from '../engine.ts';

export type JewelsSymbolId =
  | 'euro'
  | 'crown'
  | 'gold'
  | 'cash'
  | 'ruby'
  | 'sapphire'
  | 'amethyst'
  | 'emerald';

export type JewelsRegularSymbolId = Exclude<JewelsSymbolId, 'euro'>;

export interface JewelsSymbolDef {
  id: JewelsSymbolId;
  name: string;
  isWild: boolean;
  /** Line-bet multipliers (totalBet / 9) for 3, 4, or 5 adjacent symbols on a payline */
  payouts: Partial<Record<3 | 4 | 5, number>>;
}

export const JEWELS_PAYLINES: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [1, 1, 1, 1, 1], // Line 1: Middle
  [0, 0, 0, 0, 0], // Line 2: Top
  [2, 2, 2, 2, 2], // Line 3: Bottom
  [0, 1, 2, 1, 0], // Line 4: V
  [2, 1, 0, 1, 2], // Line 5: Inverted V
  [0, 0, 1, 2, 2], // Line 6: Step down
  [2, 2, 1, 0, 0], // Line 7: Step up
  [1, 0, 0, 0, 1], // Line 8: Top arch
  [1, 2, 2, 2, 1], // Line 9: Bottom arch
];

export const JEWELS_BET_STEPS: readonly number[] = [0.9, 1.8, 4.5, 9, 18, 27, 45, 90];
export const JEWELS_DEFAULT_BET = 1.8;

/**
 * Classic 9-line jewel slot paytable ratios (line-bet multipliers):
 * Crown: 20 / 100 / 1000
 * Gold & Cash: 10 / 60 / 500
 * Ruby & Sapphire: 5 / 40 / 200
 * Amethyst & Emerald: 5 / 20 / 100
 */
export const JEWELS_SYMBOLS: Record<JewelsSymbolId, JewelsSymbolDef> = {
  euro: {
    id: 'euro',
    name: 'Euro Star (Expanding Wild)',
    isWild: true,
    payouts: {},
  },
  crown: {
    id: 'crown',
    name: 'Royal Crown',
    isWild: false,
    payouts: { 3: 20, 4: 100, 5: 1000 },
  },
  gold: {
    id: 'gold',
    name: 'Gold Bars',
    isWild: false,
    payouts: { 3: 10, 4: 60, 5: 500 },
  },
  cash: {
    id: 'cash',
    name: 'Cash Stack',
    isWild: false,
    payouts: { 3: 10, 4: 60, 5: 500 },
  },
  ruby: {
    id: 'ruby',
    name: 'Ruby',
    isWild: false,
    payouts: { 3: 5, 4: 40, 5: 200 },
  },
  sapphire: {
    id: 'sapphire',
    name: 'Sapphire',
    isWild: false,
    payouts: { 3: 5, 4: 40, 5: 200 },
  },
  amethyst: {
    id: 'amethyst',
    name: 'Amethyst',
    isWild: false,
    payouts: { 3: 5, 4: 20, 5: 100 },
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    isWild: false,
    payouts: { 3: 5, 4: 20, 5: 100 },
  },
};

export const JEWELS_REGULAR_SYMBOLS: readonly JewelsRegularSymbolId[] = [
  'crown',
  'gold',
  'cash',
  'ruby',
  'sapphire',
  'amethyst',
  'emerald',
];

/**
 * Base 47-stop strips per reel with authentic 2-3 high symbol stacks (so every symbol can land 3-high on a reel
 * and a full 15-symbol screen is genuinely possible, matching classic Jewels 4 All).
 * Exact symbol counts per reel: 9 amethyst, 9 emerald, 8 sapphire, 8 ruby, 5 cash, 5 gold, 3 crown.
 * Exact base RTP = 70.41% + single-Euro Wild (~24.1% RTP) + 0.50% shared jackpots -> ~95.0% total RTP (~5.0% house edge).
 */
const BASE_JEWELS_STRIP: readonly JewelsRegularSymbolId[] = [
  'amethyst', 'amethyst', 'amethyst',
  'emerald', 'emerald', 'emerald',
  'sapphire', 'sapphire', 'sapphire',
  'ruby', 'ruby', 'ruby',
  'gold', 'gold', 'gold',
  'amethyst', 'amethyst', 'amethyst',
  'cash', 'cash', 'cash',
  'emerald', 'emerald', 'emerald',
  'crown', 'crown', 'crown',
  'sapphire', 'sapphire', 'sapphire',
  'ruby', 'ruby', 'ruby',
  'gold', 'gold',
  'amethyst', 'amethyst', 'amethyst',
  'cash', 'cash',
  'emerald', 'emerald', 'emerald',
  'sapphire', 'sapphire',
  'ruby', 'ruby',
];

export const JEWELS_REEL_STRIPS: ReadonlyArray<ReadonlyArray<JewelsSymbolId>> = [
  BASE_JEWELS_STRIP,
  [...BASE_JEWELS_STRIP.slice(9), ...BASE_JEWELS_STRIP.slice(0, 9)],
  [...BASE_JEWELS_STRIP.slice(19), ...BASE_JEWELS_STRIP.slice(0, 19)],
  [...BASE_JEWELS_STRIP.slice(28), ...BASE_JEWELS_STRIP.slice(0, 28)],
  [...BASE_JEWELS_STRIP.slice(37), ...BASE_JEWELS_STRIP.slice(0, 37)],
];

/**
 * Probability per spin that ONE Euro Star Wild lands on a random cell (any reel 0..4, any row 0..2).
 * At most one Euro Star ever lands in a single spin, and it expands to all adjacent positions
 * (2x2 in corners, 2x3 or 3x2 on edges, 3x3 in center positions).
 */
export const JEWELS_EURO_TRIGGER_PROBABILITY = 1 / 142;

export type JewelsGrid = JewelsSymbolId[][];

export interface JewelsLineWin {
  paylineIndex: number;
  paylineNumber: number;
  symbol: JewelsRegularSymbolId;
  count: 3 | 4 | 5;
  lineMultiplier: number;
  payout: number;
  positions: Array<[number, number]>;
}

export interface JewelsExpansionBounds {
  minReel: number;
  maxReel: number;
  minRow: number;
  maxRow: number;
}

export interface JewelsSpinResult {
  /** Raw landed 5x3 grid before Euro expansion */
  grid: JewelsGrid;
  /** Effective 5x3 grid after Euro adjacent wild expansion */
  expandedGrid: JewelsGrid;
  /** Coordinate of the Euro Wild trigger (at most 1 per spin, on any reel & row) */
  euroOrigins: Array<[number, number]>;
  /** Bounding box of the expanded giant Euro Wild overlay (2x2, 2x3, 3x2, or 3x3) */
  expansionBounds: JewelsExpansionBounds | null;
  /** All coordinates turned Wild by Euro expansion */
  expandedWildPositions: Array<[number, number]>;
  lineWins: JewelsLineWin[];
  totalPayout: number;
}

export function buildJewelsGrid(
  stops: readonly number[],
  strips: ReadonlyArray<ReadonlyArray<JewelsSymbolId>> = JEWELS_REEL_STRIPS,
): JewelsGrid {
  const grid: JewelsGrid = [];
  for (let reel = 0; reel < 5; reel++) {
    const strip = strips[reel];
    const len = strip.length;
    const stop = ((stops[reel] % len) + len) % len;
    grid.push([
      strip[stop % len],
      strip[(stop + 1) % len],
      strip[(stop + 2) % len],
    ]);
  }
  return grid;
}

/**
 * Evaluate a 5x3 Jewels grid:
 * 1. Any landed Euro Star expands to all adjacent cells (up to 3x3, clipped at board edges/corners).
 * 2. Each of the 9 fixed paylines pays the highest adjacent 3-, 4-, or 5-of-a-kind run
 *    starting on ANY reel (left-to-right, middle-3, or right-to-left).
 */
export function evaluateJewelsGrid(grid: JewelsGrid, totalBet: number): JewelsSpinResult {
  const lineBet = totalBet / JEWELS_PAYLINES.length;

  const euroOrigins: Array<[number, number]> = [];
  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      if (grid[r][row] === 'euro') {
        euroOrigins.push([r, row]);
      }
    }
  }

  const expandedGrid: JewelsGrid = grid.map((col) => [...col]);
  const wildSet = new Set<string>();
  let expansionBounds: JewelsExpansionBounds | null = null;

  for (const [er, erow] of euroOrigins) {
    const minReel = Math.max(0, er - 1);
    const maxReel = Math.min(4, er + 1);
    const minRow = Math.max(0, erow - 1);
    const maxRow = Math.min(2, erow + 1);
    expansionBounds = { minReel, maxReel, minRow, maxRow };

    for (let nr = minReel; nr <= maxReel; nr++) {
      for (let nrow = minRow; nrow <= maxRow; nrow++) {
        expandedGrid[nr][nrow] = 'euro';
        wildSet.add(`${nr},${nrow}`);
      }
    }
  }

  const expandedWildPositions: Array<[number, number]> = Array.from(wildSet).map((k) => {
    const [r, row] = k.split(',').map(Number);
    return [r, row];
  });

  const lineWins: JewelsLineWin[] = [];

  for (let lineIdx = 0; lineIdx < JEWELS_PAYLINES.length; lineIdx++) {
    const line = JEWELS_PAYLINES[lineIdx];
    const syms: JewelsSymbolId[] = [0, 1, 2, 3, 4].map((r) => expandedGrid[r][line[r]]);

    let bestWin: JewelsLineWin | null = null;

    // Check every regular symbol for the longest consecutive adjacent run (length >= 3) anywhere on the 5 reels
    for (const candidate of JEWELS_REGULAR_SYMBOLS) {
      let bestRunLen = 0;
      let bestRunStart = 0;

      let curStart = 0;
      let curLen = 0;
      let curRealCount = 0;
      for (let r = 0; r < 5; r++) {
        if (syms[r] === candidate || syms[r] === 'euro') {
          if (curLen === 0) {
            curStart = r;
            curRealCount = 0;
          }
          curLen++;
          if (syms[r] === candidate) curRealCount++;
          if (curRealCount > 0 && curLen > bestRunLen) {
            bestRunLen = curLen;
            bestRunStart = curStart;
          }
        } else {
          curLen = 0;
          curRealCount = 0;
        }
      }

      if (bestRunLen >= 3) {
        const count = Math.min(5, bestRunLen) as 3 | 4 | 5;
        const mult = JEWELS_SYMBOLS[candidate].payouts[count];
        if (mult !== undefined && mult > 0) {
          const payout = roundCurrency(lineBet * mult);
          if (!bestWin || payout > bestWin.payout) {
            const positions: Array<[number, number]> = [];
            for (let r = bestRunStart; r < bestRunStart + count; r++) {
              positions.push([r, line[r]]);
            }
            bestWin = {
              paylineIndex: lineIdx,
              paylineNumber: lineIdx + 1,
              symbol: candidate,
              count,
              lineMultiplier: mult,
              payout,
              positions,
            };
          }
        }
      }
    }

    if (bestWin) {
      lineWins.push(bestWin);
    }
  }

  const totalPayout = roundCurrency(lineWins.reduce((s, w) => s + w.payout, 0));

  return {
    grid,
    expandedGrid,
    euroOrigins,
    expansionBounds,
    expandedWildPositions,
    lineWins,
    totalPayout,
  };
}

export function spinJewels(
  totalBet: number,
  rng: () => number = Math.random,
  strips: ReadonlyArray<ReadonlyArray<JewelsSymbolId>> = JEWELS_REEL_STRIPS,
): JewelsSpinResult {
  const stops = strips.map((strip) => Math.floor(rng() * strip.length));
  const grid = buildJewelsGrid(stops, strips);

  // At most ONE Euro Star Wild can land per spin, on ANY reel (0..4) and ANY row (0..2)
  if (rng() < JEWELS_EURO_TRIGGER_PROBABILITY) {
    const euroReel = Math.floor(rng() * 5);
    const euroRow = Math.floor(rng() * 3);
    grid[euroReel][euroRow] = 'euro';
  }

  return evaluateJewelsGrid(grid, totalBet);
}
