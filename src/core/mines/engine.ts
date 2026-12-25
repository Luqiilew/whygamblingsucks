import { roundCurrency } from '../engine.ts';

export const MINES_GRID_SIZE = 25; // 5x5
export const MINES_RTP = 0.96; // 4.00% house edge
export const MINES_DEFAULT_COUNT = 3;

export type MinesPhase = 'idle' | 'playing' | 'cashed-out' | 'busted';

export interface MinesBoardState {
  phase: MinesPhase;
  bet: number;
  mineCount: number;
  /** Set of tile indices (0..24) containing mines */
  mineIndices: number[];
  /** Revealed safe tile indices */
  revealedSafe: number[];
  /** Index of the mine clicked if busted */
  hitMineIndex: number | null;
  currentMultiplier: number;
  currentCashOut: number;
}

/**
 * Exact survival probability of picking `picks` safe tiles without hitting a mine
 * on a 25-tile board with `mineCount` mines.
 */
export function calculateCumulativeSurvivalProbability(
  mineCount: number,
  picks: number,
  totalTiles = MINES_GRID_SIZE,
): number {
  const safeTotal = totalTiles - mineCount;
  if (picks <= 0) return 1;
  if (picks > safeTotal) return 0;

  let prob = 1;
  for (let i = 0; i < picks; i++) {
    prob *= (safeTotal - i) / (totalTiles - i);
  }
  return prob;
}

/**
 * Exact probability that the NEXT unrevealed tile click is safe.
 */
export function calculateNextTileSurvivalProbability(
  mineCount: number,
  revealedSafeCount: number,
  totalTiles = MINES_GRID_SIZE,
): number {
  const remainingTiles = totalTiles - revealedSafeCount;
  const remainingSafe = totalTiles - mineCount - revealedSafeCount;
  if (remainingTiles <= 0 || remainingSafe <= 0) return 0;
  return remainingSafe / remainingTiles;
}

/**
 * Exact payout multiplier after `revealedSafeCount` safe picks,
 * scaled by MINES_RTP (96% RTP -> 4% house edge).
 */
export function calculateMinesMultiplier(
  mineCount: number,
  revealedSafeCount: number,
  totalTiles = MINES_GRID_SIZE,
): number {
  if (revealedSafeCount <= 0) return 1;
  const survival = calculateCumulativeSurvivalProbability(mineCount, revealedSafeCount, totalTiles);
  if (survival <= 0) return 0;
  const raw = MINES_RTP / survival;
  return Math.floor(raw * 100) / 100;
}

/**
 * Start a new 5x5 Mines board by placing `mineCount` mines uniformly at random.
 */
export function startMinesRound(
  bet: number,
  mineCount: number,
  rng: () => number = Math.random,
): MinesBoardState {
  const clampedMines = Math.max(1, Math.min(MINES_GRID_SIZE - 1, Math.round(mineCount)));
  const pool = Array.from({ length: MINES_GRID_SIZE }, (_, i) => i);

  // Partial Fisher-Yates shuffle to select mine positions
  for (let i = 0; i < clampedMines; i++) {
    const j = i + Math.floor(rng() * (MINES_GRID_SIZE - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return {
    phase: 'playing',
    bet,
    mineCount: clampedMines,
    mineIndices: pool.slice(0, clampedMines).sort((a, b) => a - b),
    revealedSafe: [],
    hitMineIndex: null,
    currentMultiplier: 1,
    currentCashOut: 0,
  };
}

/**
 * Reveal a tile (0..24). Hitting a mine ends the round with 0 payout.
 * Revealing all safe tiles automatically cashes out.
 */
export function pickMinesTile(state: MinesBoardState, tileIndex: number): MinesBoardState {
  if (state.phase !== 'playing') return state;
  if (tileIndex < 0 || tileIndex >= MINES_GRID_SIZE) return state;
  if (state.revealedSafe.includes(tileIndex)) return state;

  if (state.mineIndices.includes(tileIndex)) {
    return {
      ...state,
      phase: 'busted',
      hitMineIndex: tileIndex,
      currentMultiplier: 0,
      currentCashOut: 0,
    };
  }

  const nextRevealed = [...state.revealedSafe, tileIndex];
  const nextMultiplier = calculateMinesMultiplier(state.mineCount, nextRevealed.length);
  const nextCashOut = roundCurrency(state.bet * nextMultiplier);
  const allSafeCleared = nextRevealed.length >= MINES_GRID_SIZE - state.mineCount;

  return {
    ...state,
    phase: allSafeCleared ? 'cashed-out' : 'playing',
    revealedSafe: nextRevealed,
    currentMultiplier: nextMultiplier,
    currentCashOut: nextCashOut,
  };
}

/**
 * Cash out early after at least 1 safe pick.
 */
export function cashOutMines(state: MinesBoardState): MinesBoardState {
  if (state.phase !== 'playing' || state.revealedSafe.length === 0) {
    return state;
  }
  return {
    ...state,
    phase: 'cashed-out',
  };
}
