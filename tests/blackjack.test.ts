import { describe, expect, it } from 'vitest';
import {
  createShoe,
  doubleDownPlayer,
  evaluateHand,
  getBlackjackReturnMultiplier,
  hitPlayer,
  standPlayer,
  startRound,
  type Card,
} from '../src/core/blackjack/engine.ts';

describe('Blackjack engine', () => {
  it('creates a 6-deck shoe with 312 cards', () => {
    const shoe = createShoe(6);
    expect(shoe).toHaveLength(312);
  });

  it('handles soft Aces and busts accurately', () => {
    const soft17 = evaluateHand([
      { suit: 'spades', rank: 'A' },
      { suit: 'hearts', rank: '6' },
    ]);
    expect(soft17.total).toBe(17);
    expect(soft17.soft).toBe(true);
    expect(soft17.display).toBe('7 / 17');

    const hard16 = evaluateHand([
      { suit: 'spades', rank: 'A' },
      { suit: 'hearts', rank: '6' },
      { suit: 'clubs', rank: '9' },
    ]);
    expect(hard16.total).toBe(16);
    expect(hard16.soft).toBe(false);
    expect(hard16.isBust).toBe(false);

    const blackjack = evaluateHand([
      { suit: 'spades', rank: 'A' },
      { suit: 'diamonds', rank: 'K' },
    ]);
    expect(blackjack.isBlackjack).toBe(true);
    expect(blackjack.total).toBe(21);
  });

  it('pays 3:2 (2.5x return) vs 6:5 (2.2x return) on natural Blackjack', () => {
    expect(getBlackjackReturnMultiplier('3:2')).toBe(2.5);
    expect(getBlackjackReturnMultiplier('6:5')).toBe(2.2);

    // Remember drawCard pops from the end of the shoe:
    // player gets shoe[len-1], shoe[len-2]; dealer gets shoe[len-3], shoe[len-4]
    const makeShoeForNatural = (): Card[] => {
      const filler = createShoe(2);
      return [
        ...filler,
        { suit: 'clubs', rank: '8' },   // dealer card 2
        { suit: 'hearts', rank: '9' },  // dealer card 1
        { suit: 'diamonds', rank: 'K' }, // player card 2
        { suit: 'spades', rank: 'A' },   // player card 1
      ];
    };

    const r32 = startRound(makeShoeForNatural(), 100, '3:2');
    expect(r32.phase).toBe('finished');
    expect(r32.outcome).toBe('blackjack');
    expect(r32.payout).toBe(250);

    const r65 = startRound(makeShoeForNatural(), 100, '6:5');
    expect(r65.phase).toBe('finished');
    expect(r65.outcome).toBe('blackjack');
    expect(r65.payout).toBe(220);
  });

  it('dealer draws to 16 and stands on all 17s (including soft 17)', () => {
    const shoe: Card[] = [
      ...createShoe(2),
      { suit: 'clubs', rank: '6' },   // dealer card 2 -> soft 17 (A+6)
      { suit: 'spades', rank: 'A' },  // dealer card 1
      { suit: 'hearts', rank: '9' },  // player card 2 -> 19
      { suit: 'diamonds', rank: '10' }, // player card 1
    ];

    const started = startRound(shoe, 10, '3:2');
    expect(started.phase).toBe('player-turn');

    const stood = standPlayer(started, shoe);
    expect(stood.phase).toBe('finished');
    expect(stood.dealerHand).toHaveLength(2); // Stood on soft 17
    expect(stood.outcome).toBe('win');
    expect(stood.payout).toBe(20);
  });

  it('supports Hit busting and Double Down', () => {
    const shoeBust: Card[] = [
      ...createShoe(2),
      { suit: 'clubs', rank: '10' }, // hit card -> 22 bust
      { suit: 'hearts', rank: '7' },
      { suit: 'spades', rank: '8' },
      { suit: 'diamonds', rank: '6' },
      { suit: 'clubs', rank: '6' },
    ];
    const r = startRound(shoeBust, 10, '3:2');
    const busted = hitPlayer(r, shoeBust);
    expect(busted.phase).toBe('finished');
    expect(busted.outcome).toBe('bust');
    expect(busted.payout).toBe(0);

    const shoeDouble: Card[] = [
      ...createShoe(2),
      { suit: 'spades', rank: '10' }, // double card -> 21
      { suit: 'hearts', rank: '9' },  // dealer 18
      { suit: 'clubs', rank: '9' },
      { suit: 'diamonds', rank: '5' }, // player 11
      { suit: 'clubs', rank: '6' },
    ];
    const r2 = startRound(shoeDouble, 10, '3:2');
    const doubled = doubleDownPlayer(r2, shoeDouble);
    expect(doubled.doubled).toBe(true);
    expect(doubled.bet).toBe(20);
    expect(doubled.outcome).toBe('win');
    expect(doubled.payout).toBe(40);
  });
});
