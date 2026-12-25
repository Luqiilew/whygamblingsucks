import { describe, expect, it } from 'vitest';
import {
  calculateCumulativeSurvivalProbability,
  calculateMinesMultiplier,
  calculateNextTileSurvivalProbability,
  cashOutMines,
  MINES_RTP,
  pickMinesTile,
  startMinesRound,
} from '../src/core/mines/engine.ts';

describe('Mines engine', () => {
  it('computes exact combinatorics survival chance and 96%-RTP multiplier', () => {
    // 3 mines on 25 tiles -> 22/25 = 88% first pick survival
    expect(calculateNextTileSurvivalProbability(3, 0)).toBeCloseTo(22 / 25, 10);
    expect(calculateNextTileSurvivalProbability(3, 1)).toBeCloseTo(21 / 24, 10);

    const cum2 = calculateCumulativeSurvivalProbability(3, 2);
    expect(cum2).toBeCloseTo((22 / 25) * (21 / 24), 10);

    const mult2 = calculateMinesMultiplier(3, 2);
    expect(mult2).toBe(Math.floor((MINES_RTP / cum2) * 100) / 100);
  });

  it('places exact unique mine count and handles safe picks, cash out, and mine bust', () => {
    const board = startMinesRound(20, 5, () => 0);
    expect(board.mineIndices).toHaveLength(5);
    expect(new Set(board.mineIndices).size).toBe(5);

    const safeTile = Array.from({ length: 25 }, (_, i) => i).find(
      (i) => !board.mineIndices.includes(i),
    )!;
    const afterSafe = pickMinesTile(board, safeTile);
    expect(afterSafe.phase).toBe('playing');
    expect(afterSafe.revealedSafe).toEqual([safeTile]);
    expect(afterSafe.currentMultiplier).toBeGreaterThan(1);
    expect(afterSafe.currentCashOut).toBeGreaterThan(20);

    const cashed = cashOutMines(afterSafe);
    expect(cashed.phase).toBe('cashed-out');
    expect(cashed.currentCashOut).toBe(afterSafe.currentCashOut);

    const busted = pickMinesTile(afterSafe, board.mineIndices[0]);
    expect(busted.phase).toBe('busted');
    expect(busted.currentCashOut).toBe(0);
  });
});
