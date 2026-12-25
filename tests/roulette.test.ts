import { describe, expect, it } from 'vitest';
import {
  AMERICAN_WHEEL_ORDER,
  computeMartingaleBet,
  EUROPEAN_WHEEL_ORDER,
  getPocketInfo,
  getRouletteHouseEdgePercent,
  isBetWinner,
  MAX_CHIPS_PER_SPOT,
  ROULETTE_NUMBER_ROWS,
  spinRoulette,
  spinRouletteMulti,
} from '../src/core/roulette/engine.ts';

describe('Roulette engine', () => {
  it('has 37 pockets for European (2.70% edge) and 38 for American (5.26% edge)', () => {
    expect(EUROPEAN_WHEEL_ORDER).toHaveLength(37);
    expect(AMERICAN_WHEEL_ORDER).toHaveLength(38);
    expect(getRouletteHouseEdgePercent('european')).toBeCloseTo(2.7027, 3);
    expect(getRouletteHouseEdgePercent('american')).toBeCloseTo(5.2632, 3);
  });

  it('0 and 00 lose all outside bets but win straight bets', () => {
    const zero = getPocketInfo('0');
    const doubleZero = getPocketInfo('00');
    expect(zero.color).toBe('green');
    expect(doubleZero.color).toBe('green');

    expect(isBetWinner({ type: 'red', amount: 10 }, zero)).toBe(false);
    expect(isBetWinner({ type: 'even', amount: 10 }, zero)).toBe(false);
    expect(isBetWinner({ type: 'dozen1', amount: 10 }, doubleZero)).toBe(false);
    expect(isBetWinner({ type: 'straight', number: '00', amount: 10 }, doubleZero)).toBe(true);
  });

  it('pays 1:1 on outside bets, 2:1 on dozens, and 35:1 on straight numbers', () => {
    // Index 1 on EUROPEAN_WHEEL_ORDER is '32' (Red, Even, High, Dozen 3)
    const rngIdx1 = () => 1 / 37;
    const redWin = spinRoulette('european', { type: 'red', amount: 10 }, rngIdx1);
    expect(redWin.pocket.label).toBe('32');
    expect(redWin.won).toBe(true);
    expect(redWin.payout).toBe(20);

    const dozenWin = spinRoulette('european', { type: 'dozen3', amount: 10 }, rngIdx1);
    expect(dozenWin.won).toBe(true);
    expect(dozenWin.payout).toBe(30);

    const straightWin = spinRoulette(
      'european',
      { type: 'straight', number: '32', amount: 10 },
      rngIdx1,
    );
    expect(straightWin.won).toBe(true);
    expect(straightWin.payout).toBe(360);
  });

  it('doubles bet for Martingale capped by available balance', () => {
    expect(computeMartingaleBet(10, 500)).toBe(20);
    expect(computeMartingaleBet(100, 150)).toBe(150);
  });

  it('supports multi-bet table spins across multiple numbers and outside bets', () => {
    expect(MAX_CHIPS_PER_SPOT).toBe(10);
    const allTableNumbers = ROULETTE_NUMBER_ROWS.flat();
    expect(allTableNumbers).toHaveLength(36);
    expect(new Set(allTableNumbers).size).toBe(36);

    // Index 1 on EUROPEAN_WHEEL_ORDER is '32' (Red, Even, High, Dozen 3)
    const rngIdx1 = () => 1 / 37;
    const result = spinRouletteMulti(
      'european',
      [
        { type: 'straight', number: '32', amount: 20 }, // wins 20 * 36 = 720
        { type: 'straight', number: '7', amount: 10 },  // loses
        { type: 'red', amount: 30 },                    // wins 30 * 2 = 60
        { type: 'odd', amount: 10 },                    // loses
      ],
      rngIdx1,
    );

    expect(result.pocket.label).toBe('32');
    expect(result.totalWager).toBe(70);
    expect(result.totalPayout).toBe(780);
    expect(result.netProfit).toBe(710);
    expect(result.winningBets).toHaveLength(2);
  });
});
