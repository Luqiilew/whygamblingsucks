import { describe, expect, it } from 'vitest';
import { PAYLINES, REEL_STRIPS, SYMBOLS, type SymbolId } from '../src/core/config.ts';
import { buildGridFromStops, evaluateGrid, spinReels, type ReelGrid } from '../src/core/engine.ts';

function makeGrid(rows: [SymbolId[], SymbolId[], SymbolId[]]): ReelGrid {
  // Convert 3x5 (rows x reels) into 5x3 (reels x rows)
  return Array.from({ length: 5 }, (_, reel) => [rows[0][reel], rows[1][reel], rows[2][reel]]);
}

describe('Reel strips & grid construction', () => {
  it('defines 5 non-empty reel strips with valid symbols and at most 1 seven or 1 star visible per reel', () => {
    expect(REEL_STRIPS).toHaveLength(5);
    for (const strip of REEL_STRIPS) {
      expect(strip.length).toBeGreaterThanOrEqual(20);
      for (const sym of strip) {
        expect(SYMBOLS[sym]).toBeDefined();
      }
      // Verify at most one star and at most one seven is visible in any 3-row window
      for (let stop = 0; stop < strip.length; stop++) {
        let stars = 0;
        let sevens = 0;
        for (let row = 0; row < 3; row++) {
          const sym = strip[(stop + row) % strip.length];
          if (sym === 'star') stars++;
          if (sym === 'seven') sevens++;
        }
        expect(stars).toBeLessThanOrEqual(1);
        expect(sevens).toBeLessThanOrEqual(1);
      }
    }
  });

  it('builds a 5x3 grid wrapping around reel strip boundaries', () => {
    const stops = REEL_STRIPS.map((strip) => strip.length - 1);
    const grid = buildGridFromStops(stops, REEL_STRIPS);
    expect(grid).toHaveLength(5);
    for (let r = 0; r < 5; r++) {
      expect(grid[r]).toHaveLength(3);
      expect(grid[r][0]).toBe(REEL_STRIPS[r][REEL_STRIPS[r].length - 1]);
      expect(grid[r][1]).toBe(REEL_STRIPS[r][0]);
      expect(grid[r][2]).toBe(REEL_STRIPS[r][1]);
    }
  });
});

describe('Payline and Scatter evaluation', () => {
  it('has 5 classic paylines (middle, top, bottom, V, inverted V)', () => {
    expect(PAYLINES).toEqual([
      [1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0],
      [2, 2, 2, 2, 2],
      [0, 1, 2, 1, 0],
      [2, 1, 0, 1, 2],
    ]);
  });

  it('awards 1000x bet and flags 5-of-a-kind + big win melody for 5 Sevens on middle line', () => {
    const grid = makeGrid([
      ['lemon', 'orange', 'plum', 'grapes', 'watermelon'],
      ['seven', 'seven', 'seven', 'seven', 'seven'],
      ['cherries', 'plum', 'orange', 'lemon', 'grapes'],
    ]);

    const res = evaluateGrid(grid, 2);
    expect(res.lineWins).toHaveLength(1);
    expect(res.lineWins[0].paylineNumber).toBe(1);
    expect(res.lineWins[0].symbol).toBe('seven');
    expect(res.lineWins[0].count).toBe(5);
    expect(res.lineWins[0].multiplier).toBe(1000);
    expect(res.totalPayout).toBe(2000);
    expect(res.hasFiveOfAKind).toBe(true);
    expect(res.triggersBigWinMelody).toBe(true);
  });

  it('triggers big win melody for 4 Watermelons or 4 Grapes on a payline without flagging 5-of-a-kind', () => {
    const grid = makeGrid([
      ['watermelon', 'watermelon', 'watermelon', 'watermelon', 'lemon'],
      ['orange', 'plum', 'lemon', 'cherries', 'orange'],
      ['grapes', 'lemon', 'orange', 'plum', 'cherries'],
    ]);

    const res = evaluateGrid(grid, 5);
    expect(res.lineWins).toHaveLength(1);
    expect(res.lineWins[0].symbol).toBe('watermelon');
    expect(res.lineWins[0].count).toBe(4);
    expect(res.lineWins[0].multiplier).toBe(40);
    expect(res.totalPayout).toBe(200);
    expect(res.hasFiveOfAKind).toBe(false);
    expect(res.triggersBigWinMelody).toBe(true);
  });

  it('pays 1x bet for 2 Cherries left-to-right and does not trigger big win melody', () => {
    const grid = makeGrid([
      ['lemon', 'orange', 'plum', 'grapes', 'watermelon'],
      ['cherries', 'cherries', 'lemon', 'orange', 'plum'],
      ['orange', 'plum', 'grapes', 'watermelon', 'lemon'],
    ]);

    const res = evaluateGrid(grid, 10);
    expect(res.lineWins).toHaveLength(1);
    expect(res.lineWins[0].symbol).toBe('cherries');
    expect(res.lineWins[0].count).toBe(2);
    expect(res.lineWins[0].multiplier).toBe(1);
    expect(res.totalPayout).toBe(10);
    expect(res.triggersBigWinMelody).toBe(false);
  });

  it('evaluates V-shape (line 4) and inverted-V (line 5) paylines correctly', () => {
    const grid = makeGrid([
      ['plum', 'lemon', 'orange', 'lemon', 'plum'],
      ['orange', 'plum', 'grapes', 'plum', 'orange'],
      ['lemon', 'orange', 'plum', 'orange', 'lemon'],
    ]);

    const res = evaluateGrid(grid, 1);
    const line4 = res.lineWins.find((w) => w.paylineNumber === 4);
    expect(line4).toBeDefined();
    expect(line4?.symbol).toBe('plum');
    expect(line4?.count).toBe(5);
    expect(line4?.multiplier).toBe(40);
    expect(res.hasFiveOfAKind).toBe(true);
  });

  it('awards Scatter payouts anywhere on the 5x3 grid (3x=2x, 4x=10x, 5x=50x)', () => {
    const grid3 = makeGrid([
      ['star', 'lemon', 'orange', 'plum', 'grapes'],
      ['cherries', 'plum', 'star', 'orange', 'lemon'],
      ['orange', 'grapes', 'lemon', 'plum', 'star'],
    ]);
    const res3 = evaluateGrid(grid3, 5);
    expect(res3.scatterWin?.count).toBe(3);
    expect(res3.scatterWin?.multiplier).toBe(2);
    expect(res3.totalPayout).toBe(10);

    const grid5 = makeGrid([
      ['star', 'lemon', 'orange', 'star', 'grapes'],
      ['cherries', 'star', 'plum', 'orange', 'star'],
      ['orange', 'grapes', 'star', 'plum', 'lemon'],
    ]);
    const res5 = evaluateGrid(grid5, 2);
    expect(res5.scatterWin?.count).toBe(5);
    expect(res5.scatterWin?.multiplier).toBe(50);
    expect(res5.totalPayout).toBe(100);
  });

  it('executes deterministic spins when given a custom RNG', () => {
    const result = spinReels(1, () => 0);
    expect(result.stops).toEqual([0, 0, 0, 0, 0]);
    expect(result.grid).toHaveLength(5);
  });
});
