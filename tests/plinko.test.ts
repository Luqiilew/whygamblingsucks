import { describe, expect, it } from 'vitest';
import {
  calculatePlinkoRtp,
  dropPlinkoBall,
  getPlinkoSlotProbabilities,
  PLINKO_MULTIPLIERS,
  PLINKO_ROWS,
} from '../src/core/plinko/engine.ts';

describe('Plinko engine', () => {
  it('produces 13 binomial slot probabilities summing to 1.0', () => {
    const probs = getPlinkoSlotProbabilities(PLINKO_ROWS);
    expect(probs).toHaveLength(13);
    const sum = probs.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 12);
    // Symmetry
    expect(probs[0]).toBeCloseTo(probs[12], 12);
    expect(probs[6]).toBeCloseTo(924 / 4096, 12);
  });

  it('calibrates Low, Medium, and High risk levels to ~95–97% RTP', () => {
    for (const risk of ['low', 'medium', 'high'] as const) {
      const rtp = calculatePlinkoRtp(risk);
      expect(rtp).toBeGreaterThanOrEqual(0.95);
      expect(rtp).toBeLessThanOrEqual(0.97);
    }
  });

  it('routes deterministic all-left and all-right drops to edge jackpots', () => {
    const left = dropPlinkoBall(10, 'high', () => 0.1);
    expect(left.slotIndex).toBe(0);
    expect(left.multiplier).toBe(PLINKO_MULTIPLIERS.high[0]);
    expect(left.payout).toBe(10 * PLINKO_MULTIPLIERS.high[0]);

    const right = dropPlinkoBall(10, 'high', () => 0.9);
    expect(right.slotIndex).toBe(12);
    expect(right.multiplier).toBe(PLINKO_MULTIPLIERS.high[12]);
  });
});
