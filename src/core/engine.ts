import {
  PAYLINES,
  REEL_COUNT,
  REEL_STRIPS,
  ROW_COUNT,
  SYMBOLS,
  type SymbolId,
} from './config.ts';

/**
 * 5 columns x 3 rows grid: grid[reelIndex][rowIndex]
 */
export type ReelGrid = SymbolId[][];

export interface LineWin {
  /** 1-indexed payline number (1..5) */
  paylineNumber: number;
  /** 0-indexed payline index (0..4) */
  paylineIndex: number;
  symbol: SymbolId;
  count: 2 | 3 | 4 | 5;
  multiplier: number;
  payout: number;
  /** Winning coordinates as [reelIndex, rowIndex] */
  positions: Array<[number, number]>;
  /** True for any 5-of-a-kind on a payline */
  isFiveOfAKind: boolean;
}

export interface ScatterWin {
  symbol: 'star';
  count: 3 | 4 | 5;
  multiplier: number;
  payout: number;
  positions: Array<[number, number]>;
}

export interface SpinResult {
  stops: number[];
  grid: ReelGrid;
  lineWins: LineWin[];
  scatterWin: ScatterWin | null;
  totalMultiplier: number;
  totalPayout: number;
  /** Any 5-of-a-kind on a payline (highlights line in bright red) */
  hasFiveOfAKind: boolean;
  /** Any 5-of-a-kind OR 4 Watermelons / 4 Grapes on a payline (triggers celebratory melody + lock) */
  triggersBigWinMelody: boolean;
}

/**
 * Build a 5x3 visible symbol grid from reel stop indices.
 * Stop index corresponds to the top row (row 0); rows 1 and 2 wrap around the strip.
 */
export function buildGridFromStops(
  stops: readonly number[],
  strips: ReadonlyArray<ReadonlyArray<SymbolId>> = REEL_STRIPS,
): ReelGrid {
  const grid: ReelGrid = [];
  for (let reel = 0; reel < REEL_COUNT; reel++) {
    const strip = strips[reel];
    const len = strip.length;
    const stop = ((stops[reel] % len) + len) % len;
    const column: SymbolId[] = [];
    for (let row = 0; row < ROW_COUNT; row++) {
      column.push(strip[(stop + row) % len]);
    }
    grid.push(column);
  }
  return grid;
}

/**
 * Evaluate a 5x3 grid for all 5 paylines and Scatter wins.
 */
export function evaluateGrid(grid: ReelGrid, totalBet: number): Omit<SpinResult, 'stops'> {
  const lineWins: LineWin[] = [];

  for (let lineIdx = 0; lineIdx < PAYLINES.length; lineIdx++) {
    const line = PAYLINES[lineIdx];
    const firstSymbol = grid[0][line[0]];
    if (SYMBOLS[firstSymbol].isScatter) {
      continue;
    }

    let count = 1;
    const positions: Array<[number, number]> = [[0, line[0]]];
    for (let reel = 1; reel < REEL_COUNT; reel++) {
      const sym = grid[reel][line[reel]];
      if (sym === firstSymbol) {
        count++;
        positions.push([reel, line[reel]]);
      } else {
        break;
      }
    }

    const symDef = SYMBOLS[firstSymbol];
    const multiplier = symDef.payouts[count as 2 | 3 | 4 | 5];
    if (multiplier !== undefined && multiplier > 0) {
      const payout = roundCurrency(totalBet * multiplier);
      lineWins.push({
        paylineNumber: lineIdx + 1,
        paylineIndex: lineIdx,
        symbol: firstSymbol,
        count: count as 2 | 3 | 4 | 5,
        multiplier,
        payout,
        positions,
        isFiveOfAKind: count === 5,
      });
    }
  }

  // Evaluate Scatter (Star) anywhere on the 5x3 grid
  const starPositions: Array<[number, number]> = [];
  for (let reel = 0; reel < REEL_COUNT; reel++) {
    for (let row = 0; row < ROW_COUNT; row++) {
      if (grid[reel][row] === 'star') {
        starPositions.push([reel, row]);
      }
    }
  }

  let scatterWin: ScatterWin | null = null;
  if (starPositions.length >= 3) {
    const clampedCount = Math.min(5, starPositions.length) as 3 | 4 | 5;
    const multiplier = SYMBOLS.star.payouts[clampedCount];
    if (multiplier !== undefined && multiplier > 0) {
      scatterWin = {
        symbol: 'star',
        count: clampedCount,
        multiplier,
        payout: roundCurrency(totalBet * multiplier),
        positions: starPositions,
      };
    }
  }

  const totalMultiplier =
    lineWins.reduce((sum, w) => sum + w.multiplier, 0) + (scatterWin?.multiplier ?? 0);
  const totalPayout = roundCurrency(totalBet * totalMultiplier);

  const hasFiveOfAKind = lineWins.some((w) => w.isFiveOfAKind);
  const hasFourHighFruit = lineWins.some(
    (w) => w.count === 4 && (w.symbol === 'watermelon' || w.symbol === 'grapes'),
  );
  const triggersBigWinMelody = hasFiveOfAKind || hasFourHighFruit;

  return {
    grid,
    lineWins,
    scatterWin,
    totalMultiplier,
    totalPayout,
    hasFiveOfAKind,
    triggersBigWinMelody,
  };
}

/**
 * Execute a spin using a provided RNG function (defaults to Math.random).
 */
export function spinReels(
  totalBet: number,
  rng: () => number = Math.random,
  strips: ReadonlyArray<ReadonlyArray<SymbolId>> = REEL_STRIPS,
): SpinResult {
  const stops = strips.map((strip) => Math.floor(rng() * strip.length));
  const grid = buildGridFromStops(stops, strips);
  const evaluation = evaluateGrid(grid, totalBet);
  return {
    stops,
    ...evaluation,
  };
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
