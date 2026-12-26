import { describe, expect, it } from 'vitest';
import {
  BOOKS_BET_STEPS,
  BOOKS_PAYLINES,
  evaluateBooksGrid,
  type BooksGrid,
} from '../src/core/books/engine.ts';
import {
  evaluateJewelsGrid,
  JEWELS_BET_STEPS,
  JEWELS_PAYLINES,
  JEWELS_REEL_STRIPS,
  JEWELS_REGULAR_SYMBOLS,
  type JewelsGrid,
} from '../src/core/jewels/engine.ts';

describe('Books 9-line slot engine', () => {
  it('uses 9 fixed paylines and pays Book as both Wild and Scatter + triggers Free Spins on 3+ Books', () => {
    expect(BOOKS_PAYLINES).toHaveLength(9);

    // Line 1 (middle row): explorer, book(wild), explorer, ten, jack -> 3x explorer (100x line bet)
    // Plus 3 books scattered -> 2x total bet + triggers 10 Free Spins
    const grid: BooksGrid = [
      ['book', 'explorer', 'ten'],
      ['queen', 'book', 'jack'],
      ['ten', 'explorer', 'book'],
      ['jack', 'ten', 'queen'],
      ['king', 'jack', 'ace'],
    ];

    const res = evaluateBooksGrid(grid, 9, null); // lineBet = 1
    expect(res.bookCount).toBe(3);
    expect(res.triggeredFreeSpins).toBe(true);
    expect(res.scatterPayout).toBe(18); // 2x total bet (9 * 2)
    expect(res.lineWins.some((w) => w.symbol === 'explorer' && w.count === 3 && w.payout === 100)).toBe(true);
  });

  it('expands the Special Expanding Symbol across all 9 paylines regardless of adjacency during Free Spins', () => {
    // Explorer appears on reels 0, 2, 4 (non-adjacent!) -> expands on 3 reels -> pays 100x line bet * 9 lines = 900
    const grid: BooksGrid = [
      ['explorer', 'ten', 'jack'],
      ['queen', 'king', 'ace'],
      ['ten', 'explorer', 'queen'],
      ['jack', 'king', 'ten'],
      ['ten', 'jack', 'explorer'],
    ];

    const res = evaluateBooksGrid(grid, 9, 'explorer');
    expect(res.expandWin).not.toBeNull();
    expect(res.expandWin!.expandedReels).toEqual([0, 2, 4]);
    expect(res.expandWin!.payout).toBe(900);
  });
});

describe('Jewels 9-line slot engine', () => {
  it('uses 9 fixed paylines and pays adjacent 3-5 matches starting from middle or right reels', () => {
    expect(JEWELS_PAYLINES).toHaveLength(9);

    // Middle row has Crown on reels 1, 2, 3 (Middle-3 adjacent!) -> 20x line bet
    const grid: JewelsGrid = [
      ['amethyst', 'sapphire', 'emerald'],
      ['ruby', 'crown', 'gold'],
      ['emerald', 'crown', 'cash'],
      ['sapphire', 'crown', 'ruby'],
      ['gold', 'amethyst', 'emerald'],
    ];

    const res = evaluateJewelsGrid(grid, 9); // lineBet = 1
    const midLineWin = res.lineWins.find((w) => w.paylineIndex === 0);
    expect(midLineWin).toBeDefined();
    expect(midLineWin!.symbol).toBe('crown');
    expect(midLineWin!.count).toBe(3);
    expect(midLineWin!.payout).toBe(20);
  });

  it('expands Euro Star Wild to 3x3 in center and 2x2 in a corner, with at most 1 Euro per spin', () => {
    // Center [2, 1] -> 3x3 (9 cells)
    const centerGrid: JewelsGrid = [
      ['amethyst', 'crown', 'sapphire'],
      ['ruby', 'emerald', 'amethyst'],
      ['sapphire', 'euro', 'ruby'],
      ['emerald', 'amethyst', 'sapphire'],
      ['ruby', 'crown', 'amethyst'],
    ];

    const res = evaluateJewelsGrid(centerGrid, 9); // lineBet = 1
    expect(res.euroOrigins).toEqual([[2, 1]]);
    expect(res.expandedWildPositions).toHaveLength(9);
    expect(res.expansionBounds).toEqual({ minReel: 1, maxReel: 3, minRow: 0, maxRow: 2 });
    const midLineWin = res.lineWins.find((w) => w.paylineIndex === 0);
    expect(midLineWin).toBeDefined();
    expect(midLineWin!.symbol).toBe('crown');
    expect(midLineWin!.count).toBe(5);
    expect(midLineWin!.payout).toBe(1000);

    // Corner [0, 0] -> 2x2 (4 cells: reels 0..1, rows 0..1)
    const cornerGrid: JewelsGrid = [
      ['euro', 'ruby', 'sapphire'],
      ['emerald', 'amethyst', 'gold'],
      ['crown', 'sapphire', 'ruby'],
      ['cash', 'amethyst', 'emerald'],
      ['gold', 'ruby', 'sapphire'],
    ];

    const cornerRes = evaluateJewelsGrid(cornerGrid, 9);
    expect(cornerRes.euroOrigins).toEqual([[0, 0]]);
    expect(cornerRes.expandedWildPositions).toHaveLength(4);
    expect(cornerRes.expansionBounds).toEqual({ minReel: 0, maxReel: 1, minRow: 0, maxRow: 1 });
  });

  it('supports 27 total bet (3 per line) in both Books and Jewels bet steps', () => {
    expect(BOOKS_BET_STEPS).toContain(27);
    expect(JEWELS_BET_STEPS).toContain(27);
  });

  it('stacks every regular symbol 3-high on all 5 Jewels reels so a full 15-symbol screen is possible', () => {
    for (const sym of JEWELS_REGULAR_SYMBOLS) {
      for (const strip of JEWELS_REEL_STRIPS) {
        const len = strip.length;
        const hasTripleStack = strip.some(
          (_, idx) =>
            strip[idx] === sym &&
            strip[(idx + 1) % len] === sym &&
            strip[(idx + 2) % len] === sym,
        );
        expect(hasTripleStack).toBe(true);
      }
    }
  });
});
