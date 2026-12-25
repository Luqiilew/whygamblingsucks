import {
  calculateNextTileSurvivalProbability,
  cashOutMines,
  MINES_DEFAULT_COUNT,
  MINES_GRID_SIZE,
  pickMinesTile,
  startMinesRound,
  type MinesBoardState,
} from '../../core/mines/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const MINES_BET_STEPS = [1, 5, 10, 25, 50, 100, 250];

const GEM_SVG = `<svg viewBox="0 0 64 64" class="mine-icon-svg" aria-hidden="true">
  <polygon points="32,6 54,24 44,58 20,58 10,24" fill="#22c55e" stroke="#bbf7d0" stroke-width="3" stroke-linejoin="round"/>
  <polygon points="32,6 42,24 32,58 22,24" fill="#4ade80" opacity="0.65"/>
</svg>`;

const MINE_SVG = `<svg viewBox="0 0 64 64" class="mine-icon-svg" aria-hidden="true">
  <circle cx="32" cy="34" r="16" fill="#1f1215" stroke="#ff1e2d" stroke-width="3"/>
  <path d="M32 10 V18 M32 50 V58 M8 34 H16 M48 34 H56 M16 18 L22 24 M42 44 L48 50 M48 18 L42 24 M22 44 L16 50" stroke="#ff1e2d" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="27" cy="29" r="3.5" fill="#fca5a5"/>
</svg>`;

export function createMinesView(host: GameHost): GameView {
  let mounted = false;
  let bet = 10;
  let mineCount = MINES_DEFAULT_COUNT;
  let board: MinesBoardState = {
    phase: 'idle',
    bet,
    mineCount,
    mineIndices: [],
    revealedSafe: [],
    hitMineIndex: null,
    currentMultiplier: 1,
    currentCashOut: 0,
  };

  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let gridEl!: HTMLElement;
  let survivalEl!: HTMLElement;
  let cashOutReadoutEl!: HTMLElement;
  let mineSelect!: HTMLSelectElement;
  let betValueEl!: HTMLElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let startBtn!: HTMLButtonElement;
  let cashOutBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => board.phase === 'playing';

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const renderGrid = () => {
    if (!gridEl) return;
    const playing = board.phase === 'playing';
    const ended = board.phase === 'busted' || board.phase === 'cashed-out';

    let html = '';
    for (let i = 0; i < MINES_GRID_SIZE; i++) {
      const isSafeRevealed = board.revealedSafe.includes(i);
      const isMine = board.mineIndices.includes(i);
      const isHitMine = board.hitMineIndex === i;

      let cls = 'mine-tile';
      let content = '';
      if (isSafeRevealed) {
        cls += ' tile-safe';
        content = GEM_SVG;
      } else if (ended && isMine) {
        cls += isHitMine ? ' tile-mine-hit' : ' tile-mine-revealed';
        content = MINE_SVG;
      } else if (ended) {
        cls += ' tile-dimmed';
      }

      const disabled = !playing || isSafeRevealed;
      html += `<button type="button" class="${cls}" data-tile="${i}" data-testid="mines-tile-${i}" ${disabled ? 'disabled' : ''} aria-label="Tile ${i + 1}">${content}</button>`;
    }

    gridEl.innerHTML = html;
    gridEl.querySelectorAll('[data-tile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.tile);
        handlePick(idx);
      });
    });
  };

  const render = () => {
    if (!mounted) return;
    const playing = isBusy();
    const sufficient = host.getBalance() >= bet;

    betValueEl.textContent = formatAmount(bet);
    mineSelect.value = String(mineCount);
    mineSelect.disabled = playing;
    betDownBtn.disabled = playing || bet <= MINES_BET_STEPS[0];
    betUpBtn.disabled = playing || bet >= MINES_BET_STEPS[MINES_BET_STEPS.length - 1];
    startBtn.disabled = playing || !sufficient;
    cashOutBtn.disabled = !playing || board.revealedSafe.length === 0;
    hintEl.hidden = playing || sufficient;

    const activeMines = playing ? board.mineCount : mineCount;
    const safePicked = playing ? board.revealedSafe.length : 0;
    const nextProb = calculateNextTileSurvivalProbability(activeMines, safePicked);

    survivalEl.textContent = `${(nextProb * 100).toFixed(1)}%`;
    cashOutReadoutEl.textContent =
      playing && board.revealedSafe.length > 0
        ? `${formatAmount(board.currentCashOut)} (${board.currentMultiplier.toFixed(2)}×)`
        : '0.00';

    renderGrid();
  };

  const handlePick = (tileIndex: number) => {
    if (!isBusy()) return;
    const next = pickMinesTile(board, tileIndex);
    board = next;

    if (board.phase === 'busted') {
      host.setRoundActive(false);
      host.sound.playCrashBoom();
      setStatus(`BOOM! HIT A MINE — LOST ${formatAmount(board.bet)}`, 'loss');
    } else if (board.phase === 'cashed-out') {
      host.setRoundActive(false);
      host.creditPayout(board.currentCashOut);
      host.sound.playSmallWin();
      setStatus(
        `BOARD CLEARED! WON ${formatAmount(board.currentCashOut)} (${board.currentMultiplier.toFixed(2)}×)`,
        'win',
      );
    } else {
      host.sound.playMineGem(board.revealedSafe.length);
      setStatus(
        `SAFE GEM #${board.revealedSafe.length} — ${board.currentMultiplier.toFixed(2)}× (${formatAmount(board.currentCashOut)})`,
        'win',
      );
    }

    render();
  };

  const startRound = () => {
    if (isBusy()) return;
    if (!host.placeWager(bet)) {
      render();
      return;
    }

    board = startMinesRound(bet, mineCount);
    host.setRoundActive(true);
    host.sound.playSpinStart();
    setStatus(`Pick a tile — ${mineCount} hidden mine${mineCount > 1 ? 's' : ''} on the 5×5 board`, 'neutral');
    render();
  };

  const handleCashOut = () => {
    if (!isBusy() || board.revealedSafe.length === 0) return;
    board = cashOutMines(board);
    host.setRoundActive(false);
    host.creditPayout(board.currentCashOut);
    host.sound.playSmallWin();
    setStatus(
      `CASHED OUT ${formatAmount(board.currentCashOut)} (${board.currentMultiplier.toFixed(2)}×)`,
      'win',
    );
    render();
  };

  return {
    id: 'mines',
    mount(container: HTMLElement) {
      mounted = true;

      const mineOptions = Array.from({ length: 24 }, (_, i) => {
        const count = i + 1;
        return `<option value="${count}" ${count === mineCount ? 'selected' : ''}>${count} Mine${count > 1 ? 's' : ''}</option>`;
      }).join('');

      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-mines" data-testid="mines-cabinet">
          <div class="machine-status-bar" data-mn-status-bar data-testid="mines-status-bar">
            <span class="status-message" data-mn-status data-testid="mines-status">Choose mine count, start a round, and click tiles</span>
          </div>

          <div class="mines-telemetry-bar">
            <div class="telemetry-pill">
              <span class="readout-label">Next Tile Survival Chance</span>
              <strong class="telemetry-value tabular-nums" data-mn-survival data-testid="mines-survival">88.0%</strong>
            </div>
            <div class="telemetry-pill telemetry-pill-gold">
              <span class="readout-label">Current Cash Out</span>
              <strong class="telemetry-value tabular-nums" data-mn-cashout-val data-testid="mines-cashout-value">0.00</strong>
            </div>
          </div>

          <div class="mines-grid" data-mn-grid data-testid="mines-grid" role="grid" aria-label="5 by 5 mines board"></div>

          <div class="insufficient-hint" data-mn-hint data-testid="mines-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar">
            <div class="control-group">
              <div class="bet-control">
                <span class="readout-label">Mines (1–24)</span>
                <select class="game-select" data-mn-count data-testid="mines-count-select" aria-label="Number of mines">
                  ${mineOptions}
                </select>
              </div>

              <div class="bet-control">
                <span class="readout-label">Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-mn-bet-down data-testid="mines-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-mn-bet-value data-testid="mines-bet-value">10.00</span>
                  <button type="button" class="btn btn-step" data-mn-bet-up data-testid="mines-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
            </div>

            <div class="control-group">
              <button type="button" class="btn btn-spin" data-mn-start data-testid="mines-start-btn">START ROUND</button>
              <button type="button" class="btn btn-cashout-action" data-mn-cashout data-testid="mines-cashout-btn" disabled>CASH OUT</button>
            </div>
          </div>
        </div>
      `;

      statusBarEl = container.querySelector('[data-mn-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-mn-status]') as HTMLElement;
      gridEl = container.querySelector('[data-mn-grid]') as HTMLElement;
      survivalEl = container.querySelector('[data-mn-survival]') as HTMLElement;
      cashOutReadoutEl = container.querySelector('[data-mn-cashout-val]') as HTMLElement;
      mineSelect = container.querySelector('[data-mn-count]') as HTMLSelectElement;
      betValueEl = container.querySelector('[data-mn-bet-value]') as HTMLElement;
      betDownBtn = container.querySelector('[data-mn-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-mn-bet-up]') as HTMLButtonElement;
      startBtn = container.querySelector('[data-mn-start]') as HTMLButtonElement;
      cashOutBtn = container.querySelector('[data-mn-cashout]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-mn-hint]') as HTMLElement;

      mineSelect.addEventListener('change', () => {
        if (isBusy()) return;
        mineCount = Number(mineSelect.value);
        render();
      });

      betDownBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = MINES_BET_STEPS.indexOf(bet);
        bet = MINES_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        render();
      });

      betUpBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = MINES_BET_STEPS.indexOf(bet);
        bet = MINES_BET_STEPS[Math.min(MINES_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        render();
      });

      startBtn.addEventListener('click', startRound);
      cashOutBtn.addEventListener('click', handleCashOut);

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
