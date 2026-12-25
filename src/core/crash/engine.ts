import { roundCurrency } from '../engine.ts';

/**
 * House edge fraction (3.5% -> ~3.5% probability of an instant 1.00x crash).
 */
export const CRASH_HOUSE_EDGE = 0.035;
export const CRASH_MAX_MULTIPLIER = 1000;

/**
 * Generate an authentic crash multiplier with a ~3.5% instant 1.00x crash probability.
 * Standard Pareto-like inverse distribution:
 *   - With probability CRASH_HOUSE_EDGE, crashes immediately at 1.00x
 *   - Otherwise, M = floor((1 / (1 - u)) * 100) / 100
 * For any target cash-out multiplier T >= 1.01:
 *   P(M >= T) = (1 - CRASH_HOUSE_EDGE) / T
 *   Expected return = T * P(M >= T) = 1 - CRASH_HOUSE_EDGE = 96.5% RTP (3.5% house edge).
 */
export function generateCrashPoint(rng: () => number = Math.random): number {
  const u = Math.max(0, Math.min(0.999999999, rng()));
  if (u < CRASH_HOUSE_EDGE) {
    return 1.0;
  }

  // Rescale u from [CRASH_HOUSE_EDGE, 1) to [0, 1)
  const scaled = (u - CRASH_HOUSE_EDGE) / (1 - CRASH_HOUSE_EDGE);
  const raw = 1 / (1 - scaled);
  const floored = Math.floor(raw * 100) / 100;
  if (floored <= 1.0) {
    return 1.0;
  }
  return Math.min(CRASH_MAX_MULTIPLIER, floored);
}

/**
 * Smooth exponential growth curve: multiplier as a function of elapsed seconds.
 * Starts at 1.00x at t = 0, reaches ~2.00x around 8.7s, ~5.00x around 20s.
 */
export function multiplierAtTime(elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 1.0;
  const val = Math.exp(0.08 * elapsedSeconds);
  return Math.floor(val * 100) / 100;
}

/**
 * Inverse of multiplierAtTime: elapsed seconds needed to reach a given multiplier.
 */
export function timeForMultiplier(multiplier: number): number {
  if (multiplier <= 1.0) return 0;
  return Math.log(multiplier) / 0.08;
}

/**
 * Exact survival probability of reaching target multiplier T.
 */
export function probabilityOfReaching(targetMultiplier: number): number {
  if (targetMultiplier <= 1.0) return 1;
  return (1 - CRASH_HOUSE_EDGE) / targetMultiplier;
}

/**
 * Calculate cash-out payout if the player cashed out before crashPoint.
 */
export function calculateCrashPayout(
  bet: number,
  cashOutMultiplier: number,
  crashPoint: number,
): number {
  if (cashOutMultiplier <= 1.0 || cashOutMultiplier > crashPoint) {
    return 0;
  }
  return roundCurrency(bet * cashOutMultiplier);
}
