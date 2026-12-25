import { describe, expect, it } from 'vitest';
import { BET_STEPS, JACKPOT_CONFIGS } from '../src/core/config.ts';
import {
  calculateTotalJackpotRtp,
  createInitialJackpots,
  getEffectiveJackpotHitProbability,
  incrementJackpots,
  resetJackpotPool,
  rollJackpotHit,
} from '../src/core/jackpots.ts';
import { calculateExactBaseRtp } from '../src/core/odds.ts';

describe('Progressive jackpots', () => {
  it('initializes Mini ($100), Medium ($500), and Grand ($10,000)', () => {
    const pools = createInitialJackpots();
    expect(pools.mini).toBe(100);
    expect(pools.medium).toBe(500);
    expect(pools.grand).toBe(10000);
  });

  it('increments all pools on each spin proportionally to bet', () => {
    const initial = createInitialJackpots();
    const after = incrementJackpots(initial, 100);
    expect(after.mini).toBeCloseTo(100 + 100 * JACKPOT_CONFIGS.mini.contributionRate, 2);
    expect(after.medium).toBeCloseTo(500 + 100 * JACKPOT_CONFIGS.medium.contributionRate, 2);
    expect(after.grand).toBeCloseTo(10000 + 100 * JACKPOT_CONFIGS.grand.contributionRate, 2);
  });

  it('triggers a jackpot when RNG falls below effective hitProbability and resets only that tier', () => {
    const pools = { mini: 142.5, medium: 612.75, grand: 10550.25 };

    // Grand is checked first; 0 triggers Grand
    const grandHit = rollJackpotHit(pools, 1, () => 0);
    expect(grandHit).toEqual({ tier: 'grand', label: 'GRAND', amount: 10550.25 });

    const afterReset = resetJackpotPool(pools, 'grand');
    expect(afterReset.grand).toBe(JACKPOT_CONFIGS.grand.baseAmount);
    expect(afterReset.medium).toBe(612.75);
    expect(afterReset.mini).toBe(142.5);
  });

  it('returns null when RNG misses all jackpot probabilities', () => {
    const pools = createInitialJackpots();
    expect(rollJackpotHit(pools, 1, () => 0.9999)).toBeNull();
  });

  it('scales hit probability linearly with bet so total Slots RTP stays ~95.86% (< 100%) for EVERY bet size', () => {
    const baseRtp = calculateExactBaseRtp();

    expect(getEffectiveJackpotHitProbability('mini', 10)).toBeCloseTo(
      getEffectiveJackpotHitProbability('mini', 1) * 10,
      10,
    );

    for (const bet of BET_STEPS) {
      const jpRtp = calculateTotalJackpotRtp(bet);
      const totalRtp = baseRtp + jpRtp;
      expect(jpRtp).toBeCloseTo(0.005, 3);
      expect(totalRtp).toBeLessThan(0.97);
      expect(totalRtp).toBeGreaterThan(0.95);
    }
  });
});
