import { describe, expect, it } from 'vitest';
import {
  calculateCrashPayout,
  CRASH_HOUSE_EDGE,
  generateCrashPoint,
  multiplierAtTime,
  probabilityOfReaching,
  timeForMultiplier,
} from '../src/core/crash/engine.ts';

describe('Crash engine', () => {
  it('crashes instantly at 1.00x when rng < CRASH_HOUSE_EDGE (~3.5%)', () => {
    expect(generateCrashPoint(() => 0)).toBe(1.0);
    expect(generateCrashPoint(() => CRASH_HOUSE_EDGE - 0.001)).toBe(1.0);
    expect(generateCrashPoint(() => CRASH_HOUSE_EDGE + 0.01)).toBeGreaterThanOrEqual(1.01);
  });

  it('maintains constant 96.5% RTP across target multipliers', () => {
    for (const target of [1.5, 2, 5, 10, 50]) {
      const ev = target * probabilityOfReaching(target);
      expect(ev).toBeCloseTo(1 - CRASH_HOUSE_EDGE, 6);
    }
  });

  it('has consistent monotonic curve and inverse time mapping', () => {
    expect(multiplierAtTime(0)).toBe(1.0);
    const t2 = timeForMultiplier(2.0);
    expect(multiplierAtTime(t2)).toBeCloseTo(2.0, 1);
    expect(multiplierAtTime(t2 + 2)).toBeGreaterThan(2.0);
  });

  it('pays out only when cashing out strictly above 1.00x and at or before crashPoint', () => {
    expect(calculateCrashPayout(20, 2.5, 3.0)).toBe(50);
    expect(calculateCrashPayout(20, 1.0, 1.0)).toBe(0);
    expect(calculateCrashPayout(20, 3.5, 3.0)).toBe(0);
  });
});
