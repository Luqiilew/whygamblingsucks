export type GameId =
  | 'cases'
  | 'slots'
  | 'books'
  | 'jewels'
  | 'crash'
  | 'mines'
  | 'plinko'
  | 'blackjack'
  | 'roulette';

export interface MathTrapInfo {
  title: string;
  houseEdgeLabel: string;
  keyOdds: string[];
  trapSummary: string;
}

export interface GameMeta {
  id: GameId;
  label: string;
  shortTag: string;
  mathTrap: MathTrapInfo;
}

export const GAME_LIST: readonly GameMeta[] = [
  {
    id: 'cases',
    label: 'Cases',
    shortTag: 'Loot Boxes',
    mathTrap: {
      title: 'The Loot Box EV Trap',
      houseEdgeLabel: '8.65% House Edge (91.35% RTP)',
      keyOdds: [
        '83% of cases return LESS than the case price',
        'Legendary drop: 1.00% (1 in 100 cases)',
        'Expected Value is always 0.9135× case cost',
      ],
      trapSummary:
        'The drop is mathematically decided the instant you click Open. The scrolling reel builds suspense and occasional near-misses around a steep 8.65% house edge where over 4 out of 5 opens lose money.',
    },
  },
  {
    id: 'slots',
    label: 'Slots Fruits',
    shortTag: '5×3 · 5 Lines',
    mathTrap: {
      title: 'The Slot Machine Trap',
      houseEdgeLabel: '4.14% House Edge (~95.86% RTP)',
      keyOdds: [
        '5× Lucky 7: 1 in 209,715 spins',
        'Grand Jackpot: 1 in 500,000 spins (at max bet)',
      ],
      trapSummary:
        'Frequent small wins and loud celebratory lockouts mask a steady mathematical drain.',
    },
  },
  {
    id: 'books',
    label: 'Slots Books',
    shortTag: '5×3 · 9 Lines',
    mathTrap: {
      title: 'The Bonus-Hunt Volatility Trap',
      houseEdgeLabel: '~8.0% House Edge (~92% RTP)',
      keyOdds: [
        '3+ Golden Books (10 Free Spins): ~1 in 230 spins',
        'Special Expanding Symbol pays across all 9 lines',
        'Base game returns only ~63% — draining balance between bonuses',
      ],
      trapSummary:
        'High-volatility "Book" slots lock nearly a third of their payout inside rare Free Spins bonuses. Players chase "just one bonus" through hundreds of losing base spins—and most bonuses still fail to recover the cost of reaching them.',
    },
  },
  {
    id: 'jewels',
    label: 'Slots Jewels',
    shortTag: '5×3 · 9 Lines',
    mathTrap: {
      title: 'The Expanding Wild Illusion',
      houseEdgeLabel: '~5.5% House Edge (~94.5% RTP)',
      keyOdds: [
        'Pays 3–5 adjacent symbols from ANY reel on 9 lines',
        'Single € Wild can land anywhere (~1 in 145 spins) & expands 2×2 to 3×3',
        '5× Royal Crown: 1,000× line bet (~111× total bet)',
      ],
      trapSummary:
        'Adjacent pays in both directions create frequent small gem hits that feel like winning—even when returning less than your spin cost—while flying € near-misses and rare 3×3 expansions keep you chasing one big screen.',
    },
  },
  {
    id: 'crash',
    label: 'Crash',
    shortTag: 'Live Curve',
    mathTrap: {
      title: 'FOMO & Illusion of Control',
      houseEdgeLabel: '~3.5% Instant 1.00× House Edge',
      keyOdds: [
        'Instant 1.00× crash: ~3.5% of rounds',
        'Reaches 2.00×: ~48.25% of rounds',
        'Reaches 10.00×: ~9.65% of rounds',
      ],
      trapSummary:
        'Watching the multiplier keep climbing after you cash out triggers intense regret (FOMO), pushing you to hold longer next round—until an instant crash wipes the bet.',
    },
  },
  {
    id: 'mines',
    label: 'Mines',
    shortTag: '5×5 Grid',
    mathTrap: {
      title: 'Compounding Risk & Greed',
      houseEdgeLabel: '4.00% House Edge (96.0% RTP)',
      keyOdds: [
        'Every click multiplies your risk of total loss',
        'Payout is always 96% of true fair odds',
        'One mine erases the entire accumulated payout',
      ],
      trapSummary:
        'Each safe gem feels like skill and tempts "just one more click." In reality, every pick is pure combinatorics discounted by the 4% house edge—holding longer only exposes more money to a single wipeout.',
    },
  },
  {
    id: 'plinko',
    label: 'Plinko',
    shortTag: '12-Row Pyramid',
    mathTrap: {
      title: 'The Bell Curve Drain',
      houseEdgeLabel: '~4.15% House Edge (~95.85% RTP)',
      keyOdds: [
        'Center 3 slots: 61.2% of all drops',
        'Far edge jackpot slot: 1 in 2,048 drops',
        'High-speed clicks accelerate expected loss/min',
      ],
      trapSummary:
        'Every peg is a 50/50 coin flip, forcing balls into a Gaussian bell curve right into the losing center slots (0.2×–0.5×) while the huge edge multipliers stay statistically out of reach.',
    },
  },
  {
    id: 'blackjack',
    label: 'Blackjack',
    shortTag: '3:2 vs 6:5',
    mathTrap: {
      title: 'The 6:5 Payout Trap',
      houseEdgeLabel: '~0.5% (3:2) vs ~2.0% (6:5)',
      keyOdds: [
        'Natural Blackjack: ~4.75% of hands (1 in 21)',
        'Dealer busts: ~28.3% of hands',
        'Switching 3:2 → 6:5 sharply multiplies the house edge',
      ],
      trapSummary:
        'Even with perfect basic strategy, the player acts first and busts before the dealer ever plays. Quietly changing Blackjack payouts from 3:2 to 6:5 dramatically increases the casino edge.',
    },
  },
  {
    id: 'roulette',
    label: 'Roulette',
    shortTag: 'EU vs US',
    mathTrap: {
      title: "The Gambler's Fallacy & Martingale",
      houseEdgeLabel: '2.70% (EU 0) · 5.26% (US 0/00)',
      keyOdds: [
        'Red / Black: 48.65% (EU) vs 47.37% (US)',
        'Single Number (35:1): 1 in 37 vs 1 in 38',
        '8 losses in a row happens ~1 in 200 streaks',
      ],
      trapSummary:
        'The wheel has no memory—10 Reds in a row never makes Black "due." Doubling bets after losses (Martingale) grows exponentially until one cold streak wipes out your entire bankroll.',
    },
  },
];

export const GAMES_BY_ID: Record<GameId, GameMeta> = Object.fromEntries(
  GAME_LIST.map((g) => [g.id, g]),
) as Record<GameId, GameMeta>;

/**
 * Pure helper to determine whether switching tabs is allowed.
 */
export function canSwitchGame(currentGame: GameId, targetGame: GameId, isRoundActive: boolean): boolean {
  if (currentGame === targetGame) return false;
  return !isRoundActive;
}
