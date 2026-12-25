import { roundCurrency } from '../engine.ts';

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
export type BlackjackPayoutRule = '3:2' | '6:5';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export interface HandEvaluation {
  total: number;
  soft: boolean;
  isBlackjack: boolean;
  isBust: boolean;
  /** Human-readable display like "7 / 17" for soft hands, or "20" */
  display: string;
}

export type BlackjackPhase = 'idle' | 'player-turn' | 'finished';

export type BlackjackOutcome =
  | 'blackjack'
  | 'win'
  | 'dealer-bust'
  | 'push'
  | 'bust'
  | 'lose'
  | 'dealer-blackjack'
  | null;

export interface BlackjackRoundState {
  phase: BlackjackPhase;
  bet: number;
  payoutRule: BlackjackPayoutRule;
  playerHand: Card[];
  dealerHand: Card[];
  doubled: boolean;
  outcome: BlackjackOutcome;
  /** Total amount returned to player balance (includes original stake on win/push) */
  payout: number;
}

const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: readonly Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SHOE_DECK_COUNT = 6;

export function createShoe(deckCount = SHOE_DECK_COUNT, rng: () => number = Math.random): Card[] {
  const shoe: Card[] = [];
  for (let d = 0; d < deckCount; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        shoe.push({ suit, rank });
      }
    }
  }
  // Fisher-Yates shuffle
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

export function cardBaseValue(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10;
  return Number(rank);
}

/**
 * Evaluate a Blackjack hand with full soft-Ace handling.
 */
export function evaluateHand(cards: readonly Card[]): HandEvaluation {
  let total = 0;
  let acesAsEleven = 0;

  for (const card of cards) {
    if (card.rank === 'A') {
      total += 11;
      acesAsEleven++;
    } else {
      total += cardBaseValue(card.rank);
    }
  }

  while (total > 21 && acesAsEleven > 0) {
    total -= 10;
    acesAsEleven--;
  }

  const soft = acesAsEleven > 0 && total <= 21;
  const isBlackjack = cards.length === 2 && total === 21;
  const isBust = total > 21;

  let display = String(total);
  if (soft && total < 21) {
    display = `${total - 10} / ${total}`;
  }

  return {
    total,
    soft,
    isBlackjack,
    isBust,
    display,
  };
}

export function getBlackjackReturnMultiplier(rule: BlackjackPayoutRule): number {
  // Total return including original stake: 3:2 -> 2.5x, 6:5 -> 2.2x
  return rule === '3:2' ? 2.5 : 2.2;
}

export function getApproximateHouseEdge(rule: BlackjackPayoutRule): number {
  return rule === '3:2' ? 0.5 : 2.0;
}

function drawCard(shoe: Card[], rng: () => number): Card {
  // Reshuffle at ~75% penetration (78 of 312 cards remaining) like standard 6-deck casino shoes
  if (shoe.length < 78) {
    const fresh = createShoe(SHOE_DECK_COUNT, rng);
    shoe.length = 0;
    shoe.push(...fresh);
  }
  return shoe.pop()!;
}

/**
 * Start a new Blackjack hand (dealing 2 cards to player and 2 to dealer).
 * Immediately resolves natural Blackjacks.
 */
export function startRound(
  shoe: Card[],
  bet: number,
  payoutRule: BlackjackPayoutRule,
  rng: () => number = Math.random,
): BlackjackRoundState {
  const playerHand = [drawCard(shoe, rng), drawCard(shoe, rng)];
  const dealerHand = [drawCard(shoe, rng), drawCard(shoe, rng)];

  const pEval = evaluateHand(playerHand);
  const dEval = evaluateHand(dealerHand);

  if (pEval.isBlackjack || dEval.isBlackjack) {
    if (pEval.isBlackjack && dEval.isBlackjack) {
      return {
        phase: 'finished',
        bet,
        payoutRule,
        playerHand,
        dealerHand,
        doubled: false,
        outcome: 'push',
        payout: roundCurrency(bet),
      };
    }
    if (pEval.isBlackjack) {
      return {
        phase: 'finished',
        bet,
        payoutRule,
        playerHand,
        dealerHand,
        doubled: false,
        outcome: 'blackjack',
        payout: roundCurrency(bet * getBlackjackReturnMultiplier(payoutRule)),
      };
    }
    return {
      phase: 'finished',
      bet,
      payoutRule,
      playerHand,
      dealerHand,
      doubled: false,
      outcome: 'dealer-blackjack',
      payout: 0,
    };
  }

  return {
    phase: 'player-turn',
    bet,
    payoutRule,
    playerHand,
    dealerHand,
    doubled: false,
    outcome: null,
    payout: 0,
  };
}

/**
 * Player hits (draws 1 card). Automatically resolves on bust or reaching 21.
 */
export function hitPlayer(
  state: BlackjackRoundState,
  shoe: Card[],
  rng: () => number = Math.random,
): BlackjackRoundState {
  if (state.phase !== 'player-turn') return state;

  const nextHand = [...state.playerHand, drawCard(shoe, rng)];
  const evalAfter = evaluateHand(nextHand);

  if (evalAfter.isBust) {
    return {
      ...state,
      phase: 'finished',
      playerHand: nextHand,
      outcome: 'bust',
      payout: 0,
    };
  }

  const updated: BlackjackRoundState = {
    ...state,
    playerHand: nextHand,
  };

  if (evalAfter.total === 21) {
    return standPlayer(updated, shoe, rng);
  }

  return updated;
}

/**
 * Player stands: Dealer draws to 16 and stands on ALL 17s (including soft 17).
 */
export function standPlayer(
  state: BlackjackRoundState,
  shoe: Card[],
  rng: () => number = Math.random,
): BlackjackRoundState {
  if (state.phase !== 'player-turn') return state;

  const dealerHand = [...state.dealerHand];
  while (evaluateHand(dealerHand).total <= 16) {
    dealerHand.push(drawCard(shoe, rng));
  }

  const pEval = evaluateHand(state.playerHand);
  const dEval = evaluateHand(dealerHand);

  if (dEval.isBust) {
    return {
      ...state,
      phase: 'finished',
      dealerHand,
      outcome: 'dealer-bust',
      payout: roundCurrency(state.bet * 2),
    };
  }

  if (pEval.total > dEval.total) {
    return {
      ...state,
      phase: 'finished',
      dealerHand,
      outcome: 'win',
      payout: roundCurrency(state.bet * 2),
    };
  }

  if (pEval.total < dEval.total) {
    return {
      ...state,
      phase: 'finished',
      dealerHand,
      outcome: 'lose',
      payout: 0,
    };
  }

  return {
    ...state,
    phase: 'finished',
    dealerHand,
    outcome: 'push',
    payout: roundCurrency(state.bet),
  };
}

/**
 * Player doubles down (only allowed on initial 2-card hand): doubles bet, draws exactly 1 card, then stands.
 */
export function doubleDownPlayer(
  state: BlackjackRoundState,
  shoe: Card[],
  rng: () => number = Math.random,
): BlackjackRoundState {
  if (state.phase !== 'player-turn' || state.playerHand.length !== 2) {
    return state;
  }

  const doubledBet = roundCurrency(state.bet * 2);
  const nextHand = [...state.playerHand, drawCard(shoe, rng)];
  const pEval = evaluateHand(nextHand);

  if (pEval.isBust) {
    return {
      ...state,
      phase: 'finished',
      bet: doubledBet,
      doubled: true,
      playerHand: nextHand,
      outcome: 'bust',
      payout: 0,
    };
  }

  return standPlayer(
    {
      ...state,
      bet: doubledBet,
      doubled: true,
      playerHand: nextHand,
    },
    shoe,
    rng,
  );
}
