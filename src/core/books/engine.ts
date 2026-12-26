import { roundCurrency } from '../engine.ts';

export type BooksSymbolId =
  | 'book'
  | 'explorer'
  | 'pharaoh'
  | 'statue'
  | 'scarab'
  | 'ace'
  | 'king'
  | 'queen'
  | 'jack'
  | 'ten';

export type BooksRegularSymbolId = Exclude<BooksSymbolId, 'book'>;

export interface BooksSymbolDef {
  id: BooksSymbolId;
  name: string;
  isBook: boolean;
  /** Line-bet multipliers (totalBet / 9) for 2..5 on a payline (or totalBet multipliers for Book scatter) */
  payouts: Partial<Record<2 | 3 | 4 | 5, number>>;
  /** Minimum reel matches required for Special Expanding Symbol during Free Spins */
  minExpandReels: number;
}

export const BOOKS_PAYLINES: ReadonlyArray<readonly [number, number, number, number, number]> = [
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

export const BOOKS_BET_STEPS: readonly number[] = [0.9, 1.8, 4.5, 9, 18, 27, 45, 90];
export const BOOKS_DEFAULT_BET = 1.8;
export const BOOKS_FREE_SPINS_AWARD = 10;

export const BOOKS_SYMBOLS: Record<BooksSymbolId, BooksSymbolDef> = {
  book: {
    id: 'book',
    name: 'Golden Book (Wild & Scatter)',
    isBook: true,
    // Total-bet scatter multipliers (3: 2x, 4: 20x, 5: 200x total bet = 18/180/1800x line bet)
    payouts: { 3: 2, 4: 20, 5: 200 },
    minExpandReels: 99,
  },
  explorer: {
    id: 'explorer',
    name: 'Explorer',
    isBook: false,
    payouts: { 2: 10, 3: 100, 4: 1000, 5: 5000 },
    minExpandReels: 2,
  },
  pharaoh: {
    id: 'pharaoh',
    name: 'Pharaoh Mask',
    isBook: false,
    payouts: { 2: 5, 3: 40, 4: 400, 5: 2000 },
    minExpandReels: 2,
  },
  statue: {
    id: 'statue',
    name: 'Winged Statue',
    isBook: false,
    payouts: { 2: 5, 3: 30, 4: 100, 5: 750 },
    minExpandReels: 2,
  },
  scarab: {
    id: 'scarab',
    name: 'Golden Scarab',
    isBook: false,
    payouts: { 2: 5, 3: 30, 4: 100, 5: 750 },
    minExpandReels: 2,
  },
  ace: {
    id: 'ace',
    name: 'Ace',
    isBook: false,
    payouts: { 3: 5, 4: 40, 5: 150 },
    minExpandReels: 3,
  },
  king: {
    id: 'king',
    name: 'King',
    isBook: false,
    payouts: { 3: 5, 4: 40, 5: 150 },
    minExpandReels: 3,
  },
  queen: {
    id: 'queen',
    name: 'Queen',
    isBook: false,
    payouts: { 3: 5, 4: 25, 5: 100 },
    minExpandReels: 3,
  },
  jack: {
    id: 'jack',
    name: 'Jack',
    isBook: false,
    payouts: { 3: 5, 4: 25, 5: 100 },
    minExpandReels: 3,
  },
  ten: {
    id: 'ten',
    name: 'Ten',
    isBook: false,
    payouts: { 3: 5, 4: 25, 5: 100 },
    minExpandReels: 3,
  },
};

export const BOOKS_REGULAR_SYMBOLS: readonly BooksRegularSymbolId[] = [
  'explorer',
  'pharaoh',
  'statue',
  'scarab',
  'ace',
  'king',
  'queen',
  'jack',
  'ten',
];

/**
 * Explicit 38-stop reel strips per reel (Books spaced >= 4 stops apart so at most 1 per reel window).
 * Calibrated for classic high-volatility ~95.0% total RTP including 10 retriggerable Free Spins
 * with Special Expanding Symbol.
 */
export const BOOKS_REEL_STRIPS: ReadonlyArray<ReadonlyArray<BooksSymbolId>> = [
  // Reel 1 (38 stops)
  [
    'ten', 'jack', 'queen', 'king', 'ace', 'scarab', 'ten', 'queen', 'jack', 'book',
    'ten', 'king', 'pharaoh', 'queen', 'jack', 'ace', 'ten', 'statue', 'queen', 'king',
    'jack', 'ten', 'ace', 'explorer', 'queen', 'king', 'scarab', 'ten', 'jack', 'pharaoh',
    'queen', 'king', 'statue', 'jack', 'ten', 'ace', 'queen', 'jack',
  ],
  // Reel 2 (38 stops)
  [
    'queen', 'ten', 'king', 'jack', 'ace', 'statue', 'ten', 'king', 'queen', 'book',
    'jack', 'ten', 'scarab', 'king', 'ace', 'jack', 'pharaoh', 'ten', 'queen', 'king',
    'jack', 'ace', 'explorer', 'ten', 'queen', 'king', 'statue', 'jack', 'ten', 'scarab',
    'queen', 'ten', 'pharaoh', 'jack', 'queen', 'ace', 'ten', 'king',
  ],
  // Reel 3 (38 stops)
  [
    'jack', 'queen', 'ten', 'ace', 'king', 'pharaoh', 'queen', 'ten', 'jack', 'book',
    'king', 'queen', 'statue', 'ten', 'ace', 'king', 'scarab', 'queen', 'jack', 'ten',
    'king', 'ace', 'explorer', 'jack', 'queen', 'ten', 'pharaoh', 'king', 'ten', 'statue',
    'jack', 'queen', 'scarab', 'ten', 'jack', 'ace', 'king', 'ten',
  ],
  // Reel 4 (38 stops)
  [
    'king', 'ten', 'jack', 'queen', 'ace', 'scarab', 'ten', 'jack', 'queen', 'book',
    'king', 'ten', 'statue', 'jack', 'ace', 'queen', 'pharaoh', 'ten', 'king', 'jack',
    'queen', 'ace', 'explorer', 'ten', 'king', 'jack', 'scarab', 'queen', 'ten', 'statue',
    'jack', 'ten', 'pharaoh', 'queen', 'jack', 'ace', 'ten', 'queen',
  ],
  // Reel 5 (38 stops)
  [
    'ten', 'queen', 'king', 'jack', 'ace', 'statue', 'queen', 'king', 'ten', 'book',
    'jack', 'ten', 'pharaoh', 'king', 'queen', 'ace', 'scarab', 'jack', 'king', 'ten',
    'queen', 'ace', 'explorer', 'jack', 'king', 'ten', 'statue', 'queen', 'ten', 'pharaoh',
    'king', 'jack', 'scarab', 'ten', 'queen', 'ace', 'jack', 'ten',
  ],
];

export type BooksGrid = BooksSymbolId[][];

export interface BooksLineWin {
  paylineIndex: number;
  paylineNumber: number;
  symbol: BooksRegularSymbolId;
  count: 2 | 3 | 4 | 5;
  lineMultiplier: number;
  payout: number;
  positions: Array<[number, number]>;
}

export interface BooksExpandWin {
  symbol: BooksRegularSymbolId;
  expandedReels: number[];
  lineMultiplier: number;
  payout: number;
}

export interface BooksSpinResult {
  grid: BooksGrid;
  lineWins: BooksLineWin[];
  bookCount: number;
  bookPositions: Array<[number, number]>;
  scatterPayout: number;
  triggeredFreeSpins: boolean;
  expandWin: BooksExpandWin | null;
  totalPayout: number;
}

export function buildBooksGrid(
  stops: readonly number[],
  strips: ReadonlyArray<ReadonlyArray<BooksSymbolId>> = BOOKS_REEL_STRIPS,
): BooksGrid {
  const grid: BooksGrid = [];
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
 * Pick a random regular symbol to act as the Special Expanding Symbol for Free Spins.
 */
export function pickExpandingSymbol(rng: () => number = Math.random): BooksRegularSymbolId {
  return BOOKS_REGULAR_SYMBOLS[Math.floor(rng() * BOOKS_REGULAR_SYMBOLS.length)];
}

/**
 * Evaluate a 5x3 Books grid across all 9 fixed paylines, Book scatter/wild,
 * and optional Special Expanding Symbol (during Free Spins).
 */
export function evaluateBooksGrid(
  grid: BooksGrid,
  totalBet: number,
  expandingSymbol: BooksRegularSymbolId | null = null,
): BooksSpinResult {
  const lineBet = totalBet / BOOKS_PAYLINES.length;
  const lineWins: BooksLineWin[] = [];

  for (let lineIdx = 0; lineIdx < BOOKS_PAYLINES.length; lineIdx++) {
    const line = BOOKS_PAYLINES[lineIdx];
    const syms: BooksSymbolId[] = [0, 1, 2, 3, 4].map((r) => grid[r][line[r]]);

    // Book acts as Wild for all regular symbols; find highest-paying left-to-right match
    let bestWin: BooksLineWin | null = null;
    for (const candidate of BOOKS_REGULAR_SYMBOLS) {
      let count = 0;
      const positions: Array<[number, number]> = [];
      for (let r = 0; r < 5; r++) {
        if (syms[r] === candidate || syms[r] === 'book') {
          count++;
          positions.push([r, line[r]]);
        } else {
          break;
        }
      }

      if (count >= 2) {
        const mult = BOOKS_SYMBOLS[candidate].payouts[count as 2 | 3 | 4 | 5];
        if (mult !== undefined && mult > 0) {
          const payout = roundCurrency(lineBet * mult);
          if (!bestWin || payout > bestWin.payout) {
            bestWin = {
              paylineIndex: lineIdx,
              paylineNumber: lineIdx + 1,
              symbol: candidate,
              count: count as 2 | 3 | 4 | 5,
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

  // Book Scatter anywhere on 5x3 grid
  const bookPositions: Array<[number, number]> = [];
  for (let r = 0; r < 5; r++) {
    for (let row = 0; row < 3; row++) {
      if (grid[r][row] === 'book') {
        bookPositions.push([r, row]);
      }
    }
  }

  const bookCount = bookPositions.length;
  let scatterPayout = 0;
  if (bookCount >= 3) {
    const clamped = Math.min(5, bookCount) as 3 | 4 | 5;
    const mult = BOOKS_SYMBOLS.book.payouts[clamped] ?? 0;
    scatterPayout = roundCurrency(totalBet * mult);
  }
  const triggeredFreeSpins = bookCount >= 3;

  // Special Expanding Symbol (Free Spins only — pays scattered across all 9 lines!)
  let expandWin: BooksExpandWin | null = null;
  if (expandingSymbol) {
    const expandedReels: number[] = [];
    for (let r = 0; r < 5; r++) {
      if (grid[r].includes(expandingSymbol)) {
        expandedReels.push(r);
      }
    }
    const def = BOOKS_SYMBOLS[expandingSymbol];
    if (expandedReels.length >= def.minExpandReels) {
      const mult = def.payouts[expandedReels.length as 2 | 3 | 4 | 5] ?? 0;
      if (mult > 0) {
        // Expanded reels cover all 3 rows -> wins on ALL 9 paylines
        const payout = roundCurrency(lineBet * mult * BOOKS_PAYLINES.length);
        expandWin = {
          symbol: expandingSymbol,
          expandedReels,
          lineMultiplier: mult,
          payout,
        };
      }
    }
  }

  const totalPayout = roundCurrency(
    lineWins.reduce((s, w) => s + w.payout, 0) + scatterPayout + (expandWin?.payout ?? 0),
  );

  return {
    grid,
    lineWins,
    bookCount,
    bookPositions,
    scatterPayout,
    triggeredFreeSpins,
    expandWin,
    totalPayout,
  };
}

export function spinBooks(
  totalBet: number,
  expandingSymbol: BooksRegularSymbolId | null = null,
  rng: () => number = Math.random,
  strips: ReadonlyArray<ReadonlyArray<BooksSymbolId>> = BOOKS_REEL_STRIPS,
): BooksSpinResult {
  const stops = strips.map((strip) => Math.floor(rng() * strip.length));
  const grid = buildBooksGrid(stops, strips);
  return evaluateBooksGrid(grid, totalBet, expandingSymbol);
}
