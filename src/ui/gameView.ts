import type { GameId } from '../core/games.ts';
import type { JackpotPools } from '../core/jackpots.ts';
import type { PersistedState } from '../core/state.ts';
import type { SoundEngine } from '../audio/soundEngine.ts';

export function formatAmount(amount: number): string {
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface GameHost {
  readonly sound: SoundEngine;
  getState: () => PersistedState;
  getBalance: () => number;
  /** Deduct bet from shared balance and increment Total Wagered; returns false if insufficient funds */
  placeWager: (bet: number) => boolean;
  /** Credit winnings to shared balance */
  creditPayout: (amount: number) => void;
  /** Update selectedBet persisted in shared state */
  setSelectedBet: (bet: number) => void;
  /** Update progressive jackpots persisted in shared state (used by Slots) */
  setJackpots: (pools: JackpotPools) => void;
  /** Report whether this game currently has an active round/animation (locks tab switching & cash out) */
  setRoundActive: (active: boolean) => void;
}

export interface GameView {
  readonly id: GameId;
  mount: (container: HTMLElement) => void;
  /** Called before switching away from this game (e.g., to stop autoplay/timers) */
  onDeactivate: () => void;
  /** Called whenever shared balance/state changes externally (e.g., Deposit or Cash Out) */
  onStateChange: () => void;
  /** Returns true if a round/spin/hand/board/animation is currently in progress */
  isBusy: () => boolean;
}
