import { roundCurrency } from '../engine.ts';

export type RouletteVariant = 'european' | 'american';
export type PocketColor = 'red' | 'black' | 'green';

export type RouletteBetType =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high'
  | 'dozen1'
  | 'dozen2'
  | 'dozen3'
  | 'straight';

export interface RouletteBet {
  type: RouletteBetType;
  /** Required when type === 'straight' ('0', '00', or '1'..'36') */
  number?: string;
  amount: number;
}

export interface RoulettePocket {
  label: string;
  numericValue: number | null; // null for '0' and '00' in 1..36 checks
  color: PocketColor;
}

export interface RouletteSpinResult {
  variant: RouletteVariant;
  pocket: RoulettePocket;
  wheelIndex: number;
  won: boolean;
  /** Total return to balance (includes original stake on winning bet) */
  payout: number;
  /** Net profit/loss (payout - bet.amount) */
  netProfit: number;
}

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

/** Authentic single-zero European wheel sequence */
export const EUROPEAN_WHEEL_ORDER: readonly string[] = [
  '0', '32', '15', '19', '4', '21', '2', '25', '17', '34', '6', '27', '13',
  '36', '11', '30', '8', '23', '10', '5', '24', '16', '33', '1', '20', '14',
  '31', '9', '22', '18', '29', '7', '28', '12', '35', '3', '26',
];

/** Authentic double-zero American wheel sequence */
export const AMERICAN_WHEEL_ORDER: readonly string[] = [
  '0', '28', '9', '26', '30', '11', '7', '20', '32', '17', '5', '22', '34',
  '15', '3', '24', '36', '13', '1', '00', '27', '10', '25', '29', '12', '8',
  '19', '31', '18', '6', '21', '33', '16', '4', '23', '35', '14', '2',
];

export function getWheelOrder(variant: RouletteVariant): readonly string[] {
  return variant === 'european' ? EUROPEAN_WHEEL_ORDER : AMERICAN_WHEEL_ORDER;
}

export function getPocketInfo(label: string): RoulettePocket {
  if (label === '0' || label === '00') {
    return { label, numericValue: null, color: 'green' };
  }
  const n = Number(label);
  return {
    label,
    numericValue: n,
    color: RED_NUMBERS.has(n) ? 'red' : 'black',
  };
}

/**
 * Exact theoretical house edge percentage:
 * European: 1/37 = 2.7027%
 * American: 2/38 = 5.2632%
 */
export function getRouletteHouseEdgePercent(variant: RouletteVariant): number {
  return variant === 'european' ? (1 / 37) * 100 : (2 / 38) * 100;
}

/**
 * Total return multiplier (including original stake) for each bet type.
 */
export function getRouletteReturnMultiplier(type: RouletteBetType): number {
  switch (type) {
    case 'red':
    case 'black':
    case 'even':
    case 'odd':
    case 'low':
    case 'high':
      return 2; // 1:1
    case 'dozen1':
    case 'dozen2':
    case 'dozen3':
      return 3; // 2:1
    case 'straight':
      return 36; // 35:1
  }
}

export function isBetWinner(bet: RouletteBet, pocket: RoulettePocket): boolean {
  if (bet.type === 'straight') {
    return bet.number === pocket.label;
  }

  const n = pocket.numericValue;
  if (n === null) {
    // 0 and 00 lose all outside bets
    return false;
  }

  switch (bet.type) {
    case 'red':
      return pocket.color === 'red';
    case 'black':
      return pocket.color === 'black';
    case 'even':
      return n % 2 === 0;
    case 'odd':
      return n % 2 === 1;
    case 'low':
      return n >= 1 && n <= 18;
    case 'high':
      return n >= 19 && n <= 36;
    case 'dozen1':
      return n >= 1 && n <= 12;
    case 'dozen2':
      return n >= 13 && n <= 24;
    case 'dozen3':
      return n >= 25 && n <= 36;
  }
}

export function spinRoulette(
  variant: RouletteVariant,
  bet: RouletteBet,
  rng: () => number = Math.random,
): RouletteSpinResult {
  const order = getWheelOrder(variant);
  const wheelIndex = Math.floor(rng() * order.length);
  const pocket = getPocketInfo(order[wheelIndex]);
  const won = isBetWinner(bet, pocket);
  const payout = won ? roundCurrency(bet.amount * getRouletteReturnMultiplier(bet.type)) : 0;

  return {
    variant,
    pocket,
    wheelIndex,
    won,
    payout,
    netProfit: roundCurrency(payout - bet.amount),
  };
}

export const MAX_CHIPS_PER_SPOT = 10;

export const ROULETTE_NUMBER_ROWS: ReadonlyArray<readonly string[]> = [
  ['3', '6', '9', '12', '15', '18', '21', '24', '27', '30', '33', '36'],
  ['2', '5', '8', '11', '14', '17', '20', '23', '26', '29', '32', '35'],
  ['1', '4', '7', '10', '13', '16', '19', '22', '25', '28', '31', '34'],
];

export interface RouletteMultiSpinResult {
  variant: RouletteVariant;
  pocket: RoulettePocket;
  wheelIndex: number;
  totalWager: number;
  totalPayout: number;
  netProfit: number;
  winningBets: Array<{ bet: RouletteBet; payout: number }>;
}

export function spinRouletteMulti(
  variant: RouletteVariant,
  bets: readonly RouletteBet[],
  rng: () => number = Math.random,
): RouletteMultiSpinResult {
  const order = getWheelOrder(variant);
  const wheelIndex = Math.floor(rng() * order.length);
  const pocket = getPocketInfo(order[wheelIndex]);

  let totalWager = 0;
  let totalPayout = 0;
  const winningBets: Array<{ bet: RouletteBet; payout: number }> = [];

  for (const bet of bets) {
    if (bet.amount <= 0) continue;
    totalWager = roundCurrency(totalWager + bet.amount);
    if (isBetWinner(bet, pocket)) {
      const payout = roundCurrency(bet.amount * getRouletteReturnMultiplier(bet.type));
      totalPayout = roundCurrency(totalPayout + payout);
      winningBets.push({ bet, payout });
    }
  }

  return {
    variant,
    pocket,
    wheelIndex,
    totalWager,
    totalPayout,
    netProfit: roundCurrency(totalPayout - totalWager),
    winningBets,
  };
}

/**
 * Compute Martingale 2x bet clamped to available balance (and max cap).
 */
export function computeMartingaleBet(currentBet: number, balance: number, maxBet = 5000): number {
  const doubled = roundCurrency(currentBet * 2);
  const capped = Math.min(doubled, maxBet);
  if (balance <= 0) return currentBet;
  return roundCurrency(Math.min(capped, balance));
}
