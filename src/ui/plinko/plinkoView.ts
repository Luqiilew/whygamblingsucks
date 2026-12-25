import {
  dropPlinkoBall,
  PLINKO_MULTIPLIERS,
  PLINKO_ROWS,
  type PlinkoDropResult,
  type PlinkoRisk,
} from '../../core/plinko/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const PLINKO_BET_STEPS = [1, 2, 5, 10, 25, 50, 100];

interface ActiveBall {
  result: PlinkoDropResult;
  bet: number;
  startTime: number;
  lastPegRow: number;
}

export function createPlinkoView(host: GameHost): GameView {
  let mounted = false;
  let bet = 5;
  let risk: PlinkoRisk = 'medium';
  let activeBalls: ActiveBall[] = [];
  let rafId: number | null = null;
  let highlightedSlot: { index: number; until: number } | null = null;

  let canvas!: HTMLCanvasElement;
  let slotsRowEl!: HTMLElement;
  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let dropBtn!: HTMLButtonElement;
  let riskBtns: HTMLButtonElement[] = [];
  let hintEl!: HTMLElement;

  const isBusy = () => activeBalls.length > 0;

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const renderSlotsBar = () => {
    if (!slotsRowEl) return;
    const mults = PLINKO_MULTIPLIERS[risk];
    const now = performance.now();
    slotsRowEl.innerHTML = mults
      .map((m, idx) => {
        const tierCls = m >= 10 ? 'slot-mega' : m >= 1.5 ? 'slot-win' : m >= 1 ? 'slot-even' : 'slot-loss';
        const hitCls = highlightedSlot && highlightedSlot.index === idx && highlightedSlot.until > now ? 'is-hit' : '';
        return `<div class="plinko-slot ${tierCls} ${hitCls} tabular-nums" data-testid="plinko-slot-${idx}">${m}×</div>`;
      })
      .join('');
  };

  const getPegPosition = (row: number, col: number, w: number, h: number) => {
    const topPad = 24;
    const bottomPad = 22;
    const usableH = h - topPad - bottomPad;
    const stepY = usableH / PLINKO_ROWS;
    const spacingX = Math.min(38, (w - 40) / (PLINKO_ROWS + 2));
    const pegsInRow = row + 3;
    const rowWidth = (pegsInRow - 1) * spacingX;
    const x = w / 2 - rowWidth / 2 + col * spacingX;
    const y = topPad + row * stepY;
    return { x, y, spacingX, stepY };
  };

  const getBallCoords = (ball: ActiveBall, elapsedMs: number, w: number, h: number) => {
    const stepMs = 105;
    const totalMs = PLINKO_ROWS * stepMs;
    const progress = Math.min(1, elapsedMs / totalMs);
    const exactRow = progress * PLINKO_ROWS;
    const rowIdx = Math.min(PLINKO_ROWS - 1, Math.floor(exactRow));
    const frac = exactRow - rowIdx;

    // Cumulative right moves up to rowIdx
    let rightSoFar = 0;
    for (let i = 0; i < rowIdx; i++) {
      rightSoFar += ball.result.decisions[i];
    }

    const topPad = 24;
    const bottomPad = 22;
    const usableH = h - topPad - bottomPad;
    const stepY = usableH / PLINKO_ROWS;
    const spacingX = Math.min(38, (w - 40) / (PLINKO_ROWS + 2));

    const startX = w / 2 + (rightSoFar - rowIdx / 2) * spacingX;
    const nextRight = rightSoFar + ball.result.decisions[rowIdx];
    const endX = w / 2 + (nextRight - (rowIdx + 1) / 2) * spacingX;

    const x = startX + (endX - startX) * frac;
    // Slight parabolic hop between rows
    const hop = Math.sin(frac * Math.PI) * 5;
    const y = topPad + (rowIdx + frac) * stepY - hop;

    return { x, y, rowIdx, done: elapsedMs >= totalMs };
  };

  const drawBoard = (now: number) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw 12 rows of pegs
    for (let row = 0; row < PLINKO_ROWS; row++) {
      const pegsInRow = row + 3;
      for (let col = 0; col < pegsInRow; col++) {
        const { x, y } = getPegPosition(row, col, w, h);
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#fcd34d';
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Draw active balls
    const stillActive: ActiveBall[] = [];
    for (const ball of activeBalls) {
      const elapsed = now - ball.startTime;
      const pos = getBallCoords(ball, elapsed, w, h);

      if (pos.rowIdx > ball.lastPegRow && !pos.done) {
        ball.lastPegRow = pos.rowIdx;
        if (ball.lastPegRow % 3 === 0) {
          host.sound.playPlinkoPeg();
        }
      }

      if (pos.done) {
        // Settle ball payout
        if (ball.result.payout > 0) {
          host.creditPayout(ball.result.payout);
        }
        const isWin = ball.result.multiplier >= 1;
        host.sound.playPlinkoSlot(isWin);
        highlightedSlot = { index: ball.result.slotIndex, until: now + 350 };
        setStatus(
          isWin
            ? `LANDED ${ball.result.multiplier}× — RETURNED ${formatAmount(ball.result.payout)}`
            : `CENTER DRAIN ${ball.result.multiplier}× — RETURNED ${formatAmount(ball.result.payout)}`,
          isWin ? 'win' : 'loss',
        );
        renderSlotsBar();
      } else {
        stillActive.push(ball);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#ff1e2d';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();
      }
    }

    activeBalls = stillActive;
    host.setRoundActive(activeBalls.length > 0);
    renderControls();

    if (activeBalls.length > 0 || (highlightedSlot && highlightedSlot.until > now)) {
      rafId = requestAnimationFrame(drawBoard);
    } else {
      rafId = null;
      renderSlotsBar();
    }
  };

  const ensureLoop = () => {
    if (rafId === null) {
      rafId = requestAnimationFrame(drawBoard);
    }
  };

  const renderControls = () => {
    if (!mounted) return;
    const busy = isBusy();
    const sufficient = host.getBalance() >= bet;

    betValueEl.textContent = formatAmount(bet);
    betDownBtn.disabled = bet <= PLINKO_BET_STEPS[0];
    betUpBtn.disabled = bet >= PLINKO_BET_STEPS[PLINKO_BET_STEPS.length - 1];
    dropBtn.disabled = !sufficient;
    hintEl.hidden = sufficient;

    for (const btn of riskBtns) {
      btn.classList.toggle('is-selected', btn.dataset.plRisk === risk);
      btn.disabled = busy;
    }
  };

  const dropBall = () => {
    if (!host.placeWager(bet)) {
      renderControls();
      return;
    }

    const result = dropPlinkoBall(bet, risk);
    activeBalls.push({
      result,
      bet,
      startTime: performance.now(),
      lastPegRow: -1,
    });

    host.setRoundActive(true);
    renderControls();
    ensureLoop();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    if (host.getBalance() >= bet) {
      dropBall();
    }
  };

  return {
    id: 'plinko',
    mount(container: HTMLElement) {
      mounted = true;
      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-plinko" data-testid="plinko-cabinet">
          <div class="machine-status-bar" data-pl-status-bar data-testid="plinko-status-bar">
            <span class="status-message" data-pl-status data-testid="plinko-status">Drop balls rapidly and watch the 50/50 bell curve drain into the center</span>
          </div>

          <div class="game-rule-bar">
            <div class="segmented-toggle" role="group" aria-label="Plinko risk level">
              <button type="button" class="seg-btn" data-pl-risk="low" data-testid="plinko-risk-low">Low Risk</button>
              <button type="button" class="seg-btn is-selected" data-pl-risk="medium" data-testid="plinko-risk-medium">Medium Risk</button>
              <button type="button" class="seg-btn" data-pl-risk="high" data-testid="plinko-risk-high">High Risk</button>
            </div>
            <span class="rule-caption">12 rows · Exact 50/50 binomial bounce · ~95.8% RTP</span>
          </div>

          <div class="plinko-board-wrap">
            <canvas width="560" height="330" class="plinko-canvas" data-pl-canvas data-testid="plinko-canvas" aria-label="12-row Plinko pyramid"></canvas>
            <div class="plinko-slots-row" data-pl-slots data-testid="plinko-slots-row"></div>
          </div>

          <div class="insufficient-hint" data-pl-hint data-testid="plinko-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar">
            <div class="control-group">
              <div class="bet-control">
                <span class="readout-label">Bet per Ball</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-pl-bet-down data-testid="plinko-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-pl-bet-value data-testid="plinko-bet-value">5.00</span>
                  <button type="button" class="btn btn-step" data-pl-bet-up data-testid="plinko-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
            </div>

            <div class="control-group">
              <button type="button" class="btn btn-spin" data-pl-drop data-testid="plinko-drop-btn">DROP BALL</button>
            </div>
          </div>
        </div>
      `;

      canvas = container.querySelector('[data-pl-canvas]') as HTMLCanvasElement;
      slotsRowEl = container.querySelector('[data-pl-slots]') as HTMLElement;
      statusBarEl = container.querySelector('[data-pl-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-pl-status]') as HTMLElement;
      betValueEl = container.querySelector('[data-pl-bet-value]') as HTMLElement;
      betDownBtn = container.querySelector('[data-pl-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-pl-bet-up]') as HTMLButtonElement;
      dropBtn = container.querySelector('[data-pl-drop]') as HTMLButtonElement;
      riskBtns = Array.from(container.querySelectorAll('[data-pl-risk]'));
      hintEl = container.querySelector('[data-pl-hint]') as HTMLElement;

      for (const btn of riskBtns) {
        btn.addEventListener('click', () => {
          if (isBusy()) return;
          risk = btn.dataset.plRisk as PlinkoRisk;
          renderSlotsBar();
          renderControls();
        });
      }

      betDownBtn.addEventListener('click', () => {
        const idx = PLINKO_BET_STEPS.indexOf(bet);
        bet = PLINKO_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        renderControls();
      });

      betUpBtn.addEventListener('click', () => {
        const idx = PLINKO_BET_STEPS.indexOf(bet);
        bet = PLINKO_BET_STEPS[Math.min(PLINKO_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        renderControls();
      });

      dropBtn.addEventListener('click', dropBall);
      window.addEventListener('keydown', handleKeyDown);

      renderSlotsBar();
      renderControls();
      drawBoard(performance.now());
    },

    onDeactivate() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      mounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    },

    onStateChange() {
      renderControls();
    },

    isBusy,
  };
}
