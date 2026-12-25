import { BET_STEPS, DEFAULT_BET } from './config.ts';
import { roundCurrency } from './engine.ts';
import { createInitialJackpots, type JackpotPools } from './jackpots.ts';

export const STORAGE_KEY = 'whygamblingsucks_state';

export interface AudioSettings {
  muted: boolean;
  /** 0 to 100 */
  volume: number;
}

export interface PersistedState {
  balance: number;
  selectedBet: number;
  totalDeposited: number;
  totalCashedOut: number;
  totalWagered: number;
  jackpots: JackpotPools;
  audio: AudioSettings;
}

export function createDefaultState(): PersistedState {
  return {
    balance: 0,
    selectedBet: DEFAULT_BET,
    totalDeposited: 0,
    totalCashedOut: 0,
    totalWagered: 0,
    jackpots: createInitialJackpots(),
    audio: {
      muted: false,
      volume: 70,
    },
  };
}

/**
 * Money Lost is strictly Total Deposited - Total Cashed Out.
 * Positive value = net loss; negative value = net gain.
 */
export function calculateMoneyLost(state: Pick<PersistedState, 'totalDeposited' | 'totalCashedOut'>): number {
  return roundCurrency(state.totalDeposited - state.totalCashedOut);
}

export function applyDeposit(state: PersistedState, amount: number): PersistedState {
  if (amount <= 0) return state;
  return {
    ...state,
    balance: roundCurrency(state.balance + amount),
    totalDeposited: roundCurrency(state.totalDeposited + amount),
  };
}

export function applyCashOut(state: PersistedState): PersistedState {
  if (state.balance <= 0) return state;
  return {
    ...state,
    balance: 0,
    totalCashedOut: roundCurrency(state.totalCashedOut + state.balance),
  };
}

export function applyWager(state: PersistedState, bet: number): PersistedState {
  return {
    ...state,
    balance: roundCurrency(Math.max(0, state.balance - bet)),
    totalWagered: roundCurrency(state.totalWagered + bet),
  };
}

export function applyPayout(state: PersistedState, amount: number): PersistedState {
  if (amount <= 0) return state;
  return {
    ...state,
    balance: roundCurrency(state.balance + amount),
  };
}

export function sanitizeLoadedState(raw: unknown): PersistedState {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const num = (v: unknown, def: number, min = 0): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min ? roundCurrency(v) : def;

  const selectedBet =
    typeof obj.selectedBet === 'number' && BET_STEPS.includes(obj.selectedBet)
      ? obj.selectedBet
      : fallback.selectedBet;

  const rawJackpots = (obj.jackpots && typeof obj.jackpots === 'object'
    ? obj.jackpots
    : {}) as Record<string, unknown>;

  const rawAudio = (obj.audio && typeof obj.audio === 'object'
    ? obj.audio
    : {}) as Record<string, unknown>;

  const volume =
    typeof rawAudio.volume === 'number' && Number.isFinite(rawAudio.volume)
      ? Math.max(0, Math.min(100, Math.round(rawAudio.volume)))
      : fallback.audio.volume;

  return {
    balance: num(obj.balance, fallback.balance, 0),
    selectedBet,
    totalDeposited: num(obj.totalDeposited, fallback.totalDeposited, 0),
    totalCashedOut: num(obj.totalCashedOut, fallback.totalCashedOut, 0),
    totalWagered: num(obj.totalWagered, fallback.totalWagered, 0),
    jackpots: {
      mini: num(rawJackpots.mini, fallback.jackpots.mini, fallback.jackpots.mini),
      medium: num(rawJackpots.medium, fallback.jackpots.medium, fallback.jackpots.medium),
      grand: num(rawJackpots.grand, fallback.jackpots.grand, fallback.jackpots.grand),
    },
    audio: {
      muted: typeof rawAudio.muted === 'boolean' ? rawAudio.muted : fallback.audio.muted,
      volume,
    },
  };
}

export function loadState(storage?: Pick<Storage, 'getItem'>): PersistedState {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return createDefaultState();
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeLoadedState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: PersistedState, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return;
    store.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
