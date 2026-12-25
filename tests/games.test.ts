import { describe, expect, it } from 'vitest';
import { canSwitchGame, GAME_LIST } from '../src/core/games.ts';

describe('Game registry & tab switching guard', () => {
  it('registers all 9 educational games in the exact requested order with Math Trap metadata', () => {
    expect(GAME_LIST.map((g) => g.id)).toEqual([
      'cases',
      'slots',
      'books',
      'jewels',
      'crash',
      'mines',
      'plinko',
      'blackjack',
      'roulette',
    ]);
    for (const g of GAME_LIST) {
      expect(g.mathTrap.houseEdgeLabel.length).toBeGreaterThan(0);
      expect(g.mathTrap.keyOdds.length).toBeGreaterThan(0);
    }
  });

  it('blocks switching tabs while a round is active and allows switching when idle', () => {
    expect(canSwitchGame('slots', 'blackjack', true)).toBe(false);
    expect(canSwitchGame('slots', 'blackjack', false)).toBe(true);
    expect(canSwitchGame('slots', 'slots', false)).toBe(false);
  });
});
