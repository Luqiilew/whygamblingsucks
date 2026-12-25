import { describe, expect, it } from 'vitest';
import { REEL_STRIPS } from '../src/core/config.ts';
import { getTotalJackpotContributionRate } from '../src/core/jackpots.ts';
import {
  calculateAllOdds,
  calculateExactBaseRtp,
  formatOneInSpins,
  formatProbabilityPercent,
} from '../src/core/odds.ts';

describe('Exact odds calculator & RTP', () => {
  it('computes exact 5-of-a-kind Seven probability directly from the reel strips', () => {
    const odds = calculateAllOdds(REEL_STRIPS);
    const sevenRow = odds.find((r) => r.symbol === 'seven');
    expect(sevenRow).toBeDefined();

    const fiveSevens = sevenRow!.combinations.find((c) => c.count === 5);
    expect(fiveSevens).toBeDefined();

    // Expected single-line probability = product of (count of sevens / strip length) across 5 reels
    const expectedSingleLine = REEL_STRIPS.reduce((prod, strip) => {
      const count = strip.filter((s) => s === 'seven').length;
      return prod * (count / strip.length);
    }, 1);

    expect(fiveSevens!.singleLineProbability).toBeCloseTo(expectedSingleLine, 12);
    expect(fiveSevens!.spinProbability).toBeCloseTo(5 * expectedSingleLine, 12);
    expect(fiveSevens!.oneInSpins).toBeCloseTo(1 / (5 * expectedSingleLine), 6);
  });

  it('computes exact scatter probabilities summing to <= 1', () => {
    const odds = calculateAllOdds(REEL_STRIPS);
    const starRow = odds.find((r) => r.symbol === 'star');
    expect(starRow).toBeDefined();

    const totalScatterWinProb = starRow!.combinations.reduce(
      (sum, c) => sum + c.spinProbability,
      0,
    );
    expect(totalScatterWinProb).toBeGreaterThan(0);
    expect(totalScatterWinProb).toBeLessThan(1);
  });

  it('achieves a realistic ~95% theoretical total RTP (base + progressive jackpots)', () => {
    const baseRtp = calculateExactBaseRtp(REEL_STRIPS);
    const totalRtp = baseRtp + getTotalJackpotContributionRate();
    expect(totalRtp).toBeGreaterThanOrEqual(0.935);
    expect(totalRtp).toBeLessThanOrEqual(0.965);
  });

  it('formats odds and percentages cleanly', () => {
    expect(formatOneInSpins(209715.2)).toBe('1 in 209,715 spins');
    expect(formatOneInSpins(4.25)).toBe('1 in 4.3 spins');
    expect(formatOneInSpins(Infinity)).toBe('Impossible');
    expect(formatProbabilityPercent(0.05)).toBe('5.00%');
    expect(formatProbabilityPercent(0.0005)).toBe('0.050%');
  });
});
