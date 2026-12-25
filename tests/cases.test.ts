import { describe, expect, it } from 'vitest';
import {
  calculateCaseExpectedValue,
  calculateCaseRtp,
  CASE_DEFINITIONS,
  CASE_TIERS,
  openCase,
} from '../src/core/cases/engine.ts';

describe('Cases engine', () => {
  it('has drop rates summing to 1.0 and RTP calibrated to ~90–93%', () => {
    const probSum = CASE_TIERS.reduce((sum, t) => sum + t.probability, 0);
    expect(probSum).toBeCloseTo(1.0, 10);

    const rtp = calculateCaseRtp();
    expect(rtp).toBeGreaterThanOrEqual(0.9);
    expect(rtp).toBeLessThanOrEqual(0.93);
    expect(calculateCaseExpectedValue(100)).toBeCloseTo(rtp * 100, 2);
  });

  it('pre-determines the winning tier at winningIndex and fills surrounding slots honestly from drop rates', () => {
    // rng = 0.01 -> Common drop for winning tier and filler slots (no artificial Legendary injection)
    const res = openCase(CASE_DEFINITIONS[0], () => 0.01);
    expect(res.tier.id).toBe('common');
    expect(res.reelStrip[res.winningIndex].id).toBe('common');
    expect(res.payout).toBe(3.5);
    expect(res.reelStrip[res.winningIndex - 1].id).toBe('common');
    expect(res.reelStrip[res.winningIndex + 1].id).toBe('common');
  });
});
