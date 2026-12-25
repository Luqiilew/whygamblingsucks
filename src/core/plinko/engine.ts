import { roundCurrency } from '../engine.ts';

export type PlinkoRisk = 'low' | 'medium' | 'high';

export const PLINKO_ROWS = 12;

/**
 * Symmetric bottom multipliers for 12 rows (13 slots: indices 0..12).
 * Each risk profile is mathematically calibrated to ~95.8% RTP (~4.2% house edge)
 * under an exact 50/50 binomial bounce at every peg.
 */
export const PLINKO_MULTIPLIERS: Record<PlinkoRisk, readonly number[]> = {
  low: [9, 3, 1.6, 1.4, 1.1, 0.92, 0.5, 0.92, 1.1, 1.4, 1.6, 3, 9],
  medium: [32, 10, 3.8, 2, 1.1, 0.55, 0.3, 0.55, 1.1, 2, 3.8, 10, 32],
  high: [160, 23, 7.8, 2, 0.65, 0.2, 0.2, 0.2, 0.65, 2, 7.8, 23, 160],
};

export interface PlinkoDropResult {
  risk: PlinkoRisk;
  /** Length PLINKO_ROWS array of 0 (left) or 1 (right) bounces */
  decisions: Array<0 | 1>;
  /** Final landing slot index 0..PLINKO_ROWS */
  slotIndex: number;
  multiplier: number;
  payout: number;
}

/**
 * Compute binomial coefficient C(n, k).
 */
export function binomialCoefficient(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const r = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= r; i++) {
    result = (result * (n - r + i)) / i;
  }
  return Math.round(result);
}

/**
 * Exact probability of landing in each slot 0..PLINKO_ROWS under 50/50 bounces.
 */
export function getPlinkoSlotProbabilities(rows = PLINKO_ROWS): number[] {
  const totalPaths = 2 ** rows;
  const probs: number[] = [];
  for (let k = 0; k <= rows; k++) {
    probs.push(binomialCoefficient(rows, k) / totalPaths);
  }
  return probs;
}

/**
 * Exact theoretical RTP for a Plinko risk level.
 */
export function calculatePlinkoRtp(risk: PlinkoRisk): number {
  const mults = PLINKO_MULTIPLIERS[risk];
  const probs = getPlinkoSlotProbabilities(PLINKO_ROWS);
  let rtp = 0;
  for (let i = 0; i < mults.length; i++) {
    rtp += probs[i] * mults[i];
  }
  return rtp;
}

/**
 * Simulate one ball drop with independent 50/50 bounces at each of the 12 rows.
 */
export function dropPlinkoBall(
  bet: number,
  risk: PlinkoRisk,
  rng: () => number = Math.random,
): PlinkoDropResult {
  const decisions: Array<0 | 1> = [];
  let rightMoves = 0;

  for (let row = 0; row < PLINKO_ROWS; row++) {
    const goRight: 0 | 1 = rng() < 0.5 ? 0 : 1;
    decisions.push(goRight);
    rightMoves += goRight;
  }

  const multiplier = PLINKO_MULTIPLIERS[risk][rightMoves];
  return {
    risk,
    decisions,
    slotIndex: rightMoves,
    multiplier,
    payout: roundCurrency(bet * multiplier),
  };
}
