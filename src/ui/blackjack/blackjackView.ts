import {
  createShoe,
  doubleDownPlayer,
  evaluateHand,
  getApproximateHouseEdge,
  hitPlayer,
  standPlayer,
  startRound,
  type BlackjackPayoutRule,
  type BlackjackRoundState,
  type Card,
} from '../../core/blackjack/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const BJ_BET_STEPS = [1, 5, 10, 25, 50, 100, 250];

const SUIT_GLYPH: Record<Card['suit'], string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

function renderPlayingCardSvg(card: Card, faceDown = false): string {
  if (faceDown) {
    return `
      <div class="bj-card bj-card-back" aria-label="Face-down card">
        <svg viewBox="0 0 80 112" class="bj-card-svg" aria-hidden="true">
          <rect x="2" y="2" width="76" height="108" rx="8" fill="#5c0b18" stroke="#fbbf24" stroke-width="2.5"/>
          <rect x="8" y="8" width="64" height="96" rx="4" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>
          <path d="M40 28 L56 56 L40 84 L24 56 Z" fill="#991b1b" stroke="#fcd34d" stroke-width="2"/>
          <circle cx="40" cy="56" r="7" fill="#fbbf24"/>
        </svg>
      </div>`;
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const color = isRed ? '#dc2626' : '#111827';
  const glyph = SUIT_GLYPH[card.suit];

  return `
    <div class="bj-card" aria-label="${card.rank} of ${card.suit}">
      <svg viewBox="0 0 80 112" class="bj-card-svg" aria-hidden="true">
        <rect x="2" y="2" width="76" height="108" rx="8" fill="#fffdf9" stroke="#e2e8f0" stroke-width="2"/>
        <text x="10" y="23" font-size="16" font-weight="900" fill="${color}" font-family="system-ui, sans-serif">${card.rank}</text>
        <text x="11" y="38" font-size="14" fill="${color}">${glyph}</text>
        <text x="40" y="68" font-size="34" text-anchor="middle" fill="${color}">${glyph}</text>
        <g transform="rotate(180 40 56)">
          <text x="10" y="23" font-size="16" font-weight="900" fill="${color}" font-family="system-ui, sans-serif">${card.rank}</text>
          <text x="11" y="38" font-size="14" fill="${color}">${glyph}</text>
        </g>
      </svg>
    </div>`;
}

export function createBlackjackView(host: GameHost): GameView {
  let mounted = false;
  const shoe = createShoe();
  let bet = 10;
  let payoutRule: BlackjackPayoutRule = '3:2';
  let round: BlackjackRoundState = {
    phase: 'idle',
    bet,
    payoutRule,
    playerHand: [],
    dealerHand: [],
    doubled: false,
    outcome: null,
    payout: 0,
  };

  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let dealerCardsEl!: HTMLElement;
  let dealerTotalEl!: HTMLElement;
  let playerCardsEl!: HTMLElement;
  let playerTotalEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let rule32Btn!: HTMLButtonElement;
  let rule65Btn!: HTMLButtonElement;
  let ruleInfoEl!: HTMLElement;
  let dealBtn!: HTMLButtonElement;
  let hitBtn!: HTMLButtonElement;
  let standBtn!: HTMLButtonElement;
  let doubleBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => round.phase === 'player-turn';

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const settleIfFinished = (next: BlackjackRoundState) => {
    round = next;
    host.setRoundActive(round.phase === 'player-turn');

    if (round.phase === 'finished') {
      if (round.payout > 0) {
        host.creditPayout(round.payout);
      }
      switch (round.outcome) {
        case 'blackjack':
          host.sound.playSmallWin();
          setStatus(`BLACKJACK (${round.payoutRule})! WON ${formatAmount(round.payout)}`, 'win');
          break;
        case 'win':
          host.sound.playSmallWin();
          setStatus(`YOU WIN! RETURNED ${formatAmount(round.payout)}`, 'win');
          break;
        case 'dealer-bust':
          host.sound.playSmallWin();
          setStatus(`DEALER BUSTS! RETURNED ${formatAmount(round.payout)}`, 'win');
          break;
        case 'push':
          setStatus(`PUSH — STAKE RETURNED (${formatAmount(round.payout)})`, 'neutral');
          break;
        case 'bust':
          host.sound.playLose();
          setStatus('BUST — YOU LOSE', 'loss');
          break;
        case 'dealer-blackjack':
          host.sound.playLose();
          setStatus('DEALER BLACKJACK — YOU LOSE', 'loss');
          break;
        case 'lose':
          host.sound.playLose();
          setStatus('DEALER WINS — YOU LOSE', 'loss');
          break;
      }
    }
    render();
  };

  const render = () => {
    if (!mounted) return;
    const playing = round.phase === 'player-turn';
    const balance = host.getBalance();
    const sufficient = balance >= bet;

    betValueEl.textContent = formatAmount(bet);
    rule32Btn.classList.toggle('is-selected', payoutRule === '3:2');
    rule65Btn.classList.toggle('is-selected', payoutRule === '6:5');
    rule32Btn.disabled = playing;
    rule65Btn.disabled = playing;
    ruleInfoEl.textContent = `Current rule: ${payoutRule} Blackjack (~${getApproximateHouseEdge(payoutRule).toFixed(1)}% house edge)`;

    betDownBtn.disabled = playing || bet <= BJ_BET_STEPS[0];
    betUpBtn.disabled = playing || bet >= BJ_BET_STEPS[BJ_BET_STEPS.length - 1];
    dealBtn.disabled = playing || !sufficient;
    hitBtn.disabled = !playing;
    standBtn.disabled = !playing;
    doubleBtn.disabled = !playing || round.playerHand.length !== 2 || balance < round.bet;

    hintEl.hidden = playing || sufficient;

    // Render hands
    if (round.dealerHand.length === 0) {
      dealerCardsEl.innerHTML = '<div class="bj-empty-hand">Dealer stands on all 17s</div>';
      dealerTotalEl.textContent = '—';
    } else {
      dealerCardsEl.innerHTML = round.dealerHand
        .map((c, idx) => renderPlayingCardSvg(c, playing && idx === 1))
        .join('');
      if (playing) {
        const upEval = evaluateHand([round.dealerHand[0]]);
        dealerTotalEl.textContent = `${upEval.total} + ?`;
      } else {
        dealerTotalEl.textContent = evaluateHand(round.dealerHand).display;
      }
    }

    if (round.playerHand.length === 0) {
      playerCardsEl.innerHTML = '<div class="bj-empty-hand">Place a bet and click Deal</div>';
      playerTotalEl.textContent = '—';
    } else {
      playerCardsEl.innerHTML = round.playerHand.map((c) => renderPlayingCardSvg(c, false)).join('');
      playerTotalEl.textContent = evaluateHand(round.playerHand).display;
    }
  };

  return {
    id: 'blackjack',
    mount(container: HTMLElement) {
      mounted = true;
      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-blackjack" data-testid="blackjack-cabinet">
          <div class="machine-status-bar" data-bj-status-bar data-testid="blackjack-status-bar">
            <span class="status-message" data-bj-status data-testid="blackjack-status">Choose 3:2 or 6:5 rule and click Deal</span>
          </div>

          <div class="game-rule-bar">
            <div class="segmented-toggle" role="group" aria-label="Blackjack payout rule">
              <button type="button" class="seg-btn is-selected" data-rule="3:2" data-testid="blackjack-rule-3-2">3:2 Payout (~0.5% Edge)</button>
              <button type="button" class="seg-btn" data-rule="6:5" data-testid="blackjack-rule-6-5">6:5 Payout (~2.0% Edge)</button>
            </div>
            <span class="rule-caption" data-bj-rule-info data-testid="blackjack-rule-info"></span>
          </div>

          <div class="bj-table">
            <div class="bj-hand-zone">
              <div class="bj-hand-header">
                <span class="bj-hand-label">Dealer Hand</span>
                <span class="bj-hand-score tabular-nums" data-bj-dealer-total data-testid="blackjack-dealer-total">—</span>
              </div>
              <div class="bj-cards-row" data-bj-dealer-cards data-testid="blackjack-dealer-cards"></div>
            </div>

            <div class="bj-divider"></div>

            <div class="bj-hand-zone">
              <div class="bj-hand-header">
                <span class="bj-hand-label">Your Hand</span>
                <span class="bj-hand-score tabular-nums" data-bj-player-total data-testid="blackjack-player-total">—</span>
              </div>
              <div class="bj-cards-row" data-bj-player-cards data-testid="blackjack-player-cards"></div>
            </div>
          </div>

          <div class="insufficient-hint" data-bj-hint data-testid="blackjack-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar">
            <div class="control-group">
              <div class="bet-control">
                <span class="readout-label">Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-bj-bet-down data-testid="blackjack-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-bj-bet-value data-testid="blackjack-bet-value">10.00</span>
                  <button type="button" class="btn btn-step" data-bj-bet-up data-testid="blackjack-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
            </div>

            <div class="control-group bj-actions">
              <button type="button" class="btn btn-spin" data-bj-deal data-testid="blackjack-deal-btn">DEAL</button>
              <button type="button" class="btn btn-secondary" data-bj-hit data-testid="blackjack-hit-btn" disabled>HIT</button>
              <button type="button" class="btn btn-secondary" data-bj-stand data-testid="blackjack-stand-btn" disabled>STAND</button>
              <button type="button" class="btn btn-outline" data-bj-double data-testid="blackjack-double-btn" disabled>DOUBLE</button>
            </div>
          </div>
        </div>
      `;

      statusBarEl = container.querySelector('[data-bj-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-bj-status]') as HTMLElement;
      dealerCardsEl = container.querySelector('[data-bj-dealer-cards]') as HTMLElement;
      dealerTotalEl = container.querySelector('[data-bj-dealer-total]') as HTMLElement;
      playerCardsEl = container.querySelector('[data-bj-player-cards]') as HTMLElement;
      playerTotalEl = container.querySelector('[data-bj-player-total]') as HTMLElement;
      betValueEl = container.querySelector('[data-bj-bet-value]') as HTMLElement;
      betDownBtn = container.querySelector('[data-bj-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-bj-bet-up]') as HTMLButtonElement;
      rule32Btn = container.querySelector('[data-rule="3:2"]') as HTMLButtonElement;
      rule65Btn = container.querySelector('[data-rule="6:5"]') as HTMLButtonElement;
      ruleInfoEl = container.querySelector('[data-bj-rule-info]') as HTMLElement;
      dealBtn = container.querySelector('[data-bj-deal]') as HTMLButtonElement;
      hitBtn = container.querySelector('[data-bj-hit]') as HTMLButtonElement;
      standBtn = container.querySelector('[data-bj-stand]') as HTMLButtonElement;
      doubleBtn = container.querySelector('[data-bj-double]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-bj-hint]') as HTMLElement;

      rule32Btn.addEventListener('click', () => {
        if (isBusy()) return;
        payoutRule = '3:2';
        render();
      });

      rule65Btn.addEventListener('click', () => {
        if (isBusy()) return;
        payoutRule = '6:5';
        render();
      });

      betDownBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = BJ_BET_STEPS.indexOf(bet);
        bet = BJ_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        render();
      });

      betUpBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = BJ_BET_STEPS.indexOf(bet);
        bet = BJ_BET_STEPS[Math.min(BJ_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        render();
      });

      dealBtn.addEventListener('click', () => {
        if (isBusy()) return;
        if (!host.placeWager(bet)) {
          render();
          return;
        }
        host.sound.playCardDeal();
        setStatus('Your turn — Hit, Stand, or Double Down', 'neutral');
        const started = startRound(shoe, bet, payoutRule);
        settleIfFinished(started);
      });

      hitBtn.addEventListener('click', () => {
        if (!isBusy()) return;
        host.sound.playCardDeal();
        settleIfFinished(hitPlayer(round, shoe));
      });

      standBtn.addEventListener('click', () => {
        if (!isBusy()) return;
        host.sound.playCardDeal();
        settleIfFinished(standPlayer(round, shoe));
      });

      doubleBtn.addEventListener('click', () => {
        if (!isBusy() || round.playerHand.length !== 2) return;
        if (!host.placeWager(round.bet)) {
          render();
          return;
        }
        host.sound.playCardDeal();
        settleIfFinished(doubleDownPlayer(round, shoe));
      });

      render();
    },

    onDeactivate() {
      mounted = false;
    },

    onStateChange() {
      render();
    },

    isBusy,
  };
}
