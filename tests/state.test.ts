import { describe, expect, it } from 'vitest';
import {
  applyCashOut,
  applyDeposit,
  applyPayout,
  applyWager,
  calculateMoneyLost,
  createDefaultState,
  loadState,
  saveState,
  STORAGE_KEY,
} from '../src/core/state.ts';

describe('Accounting & persistent state', () => {
  it('computes Money Lost strictly as Total Deposited - Total Cashed Out', () => {
    let state = createDefaultState();
    expect(calculateMoneyLost(state)).toBe(0);

    // Depositing $500 immediately shows $500 lost
    state = applyDeposit(state, 500);
    expect(state.balance).toBe(500);
    expect(state.totalDeposited).toBe(500);
    expect(calculateMoneyLost(state)).toBe(500);

    // Wager $300 and lose it -> balance $200, Money Lost still $500
    state = applyWager(state, 300);
    expect(state.balance).toBe(200);
    expect(state.totalWagered).toBe(300);
    expect(calculateMoneyLost(state)).toBe(500);

    // Cash out remaining $200 -> balance $0, Total Cashed Out $200, Money Lost drops to $300
    state = applyCashOut(state);
    expect(state.balance).toBe(0);
    expect(state.totalCashedOut).toBe(200);
    expect(calculateMoneyLost(state)).toBe(300);
  });

  it('represents net gain as a negative Money Lost when Total Cashed Out > Total Deposited', () => {
    let state = createDefaultState();
    state = applyDeposit(state, 100);
    state = applyPayout(state, 250);
    state = applyCashOut(state);

    expect(state.totalDeposited).toBe(100);
    expect(state.totalCashedOut).toBe(350);
    expect(calculateMoneyLost(state)).toBe(-250);
  });

  it('saves and restores state from storage safely', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    let state = createDefaultState();
    state = applyDeposit(state, 1000);
    state.selectedBet = 10;
    state.audio = { muted: true, volume: 45 };
    saveState(state, fakeStorage);

    expect(map.has(STORAGE_KEY)).toBe(true);
    const loaded = loadState(fakeStorage);
    expect(loaded.balance).toBe(1000);
    expect(loaded.totalDeposited).toBe(1000);
    expect(loaded.selectedBet).toBe(10);
    expect(loaded.audio).toEqual({ muted: true, volume: 45 });
  });
});
