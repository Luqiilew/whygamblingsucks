import {
  calculateCrashPayout,
  generateCrashPoint,
  multiplierAtTime,
  timeForMultiplier,
} from '../../core/crash/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const CRASH_BET_STEPS = [1, 5, 10, 25, 50, 100, 250];

export function createCrashView(host: GameHost): GameView {
  let mounted = false;
  let bet = 10;
  let phase: 'idle' | 'flying' | 'cashed-watching' | 'crashed' = 'idle';
  let crashPoint = 1.0;
  let currentMult = 1.0;
  let cashedOutAt: number | null = null;
  let startTime = 0;
  let rafId: number | null = null;
  const recentCrashes: number[] = [];

  let canvas!: HTMLCanvasElement;
  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let multOverlayEl!: HTMLElement;
  let subOverlayEl!: HTMLElement;
  let historyEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let launchBtn!: HTMLButtonElement;
  let cashOutBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => phase === 'flying' || phase === 'cashed-watching';

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const drawCurve = (elapsedSec: number, crashed: boolean) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = (h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const padX = 28;
    const padY = 24;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;
    const maxT = Math.max(8, elapsedSec * 1.15);
    const maxM = Math.max(2.5, currentMult * 1.2);

    ctx.beginPath();
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const t = (elapsedSec * i) / steps;
      const m = multiplierAtTime(t);
      const x = padX + (t / maxT) * plotW;
      const y = h - padY - ((m - 1) / (maxM - 1)) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = crashed ? '#ef4444' : cashedOutAt ? '#4ade80' : '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Area fill under curve
    const endX = padX + (elapsedSec / maxT) * plotW;
    ctx.lineTo(endX, h - padY);
    ctx.lineTo(padX, h - padY);
    ctx.closePath();
    ctx.fillStyle = crashed
      ? 'rgba(239, 68, 68, 0.16)'
      : cashedOutAt
        ? 'rgba(74, 222, 128, 0.16)'
        : 'rgba(250, 204, 21, 0.16)';
    ctx.fill();
  };

  const renderHistory = () => {
    if (!historyEl) return;
    if (recentCrashes.length === 0) {
      historyEl.innerHTML = '<span class="history-empty">Recent crash multipliers will appear here.</span>';
      return;
    }
    historyEl.innerHTML = recentCrashes
      .map((m) => {
        const cls = m <= 1.0 ? 'crash-instant' : m < 2 ? 'crash-low' : 'crash-high';
        return `<span class="crash-chip ${cls} tabular-nums">${m.toFixed(2)}×</span>`;
      })
      .join('');
  };

  const render = () => {
    if (!mounted) return;
    const busy = isBusy();
    const sufficient = host.getBalance() >= bet;

    betValueEl.textContent = formatAmount(bet);
    betDownBtn.disabled = busy || bet <= CRASH_BET_STEPS[0];
    betUpBtn.disabled = busy || bet >= CRASH_BET_STEPS[CRASH_BET_STEPS.length - 1];
    launchBtn.disabled = busy || !sufficient;
    cashOutBtn.disabled = phase !== 'flying';
    cashOutBtn.textContent =
      phase === 'flying'
        ? `CASH OUT (${formatAmount(bet * currentMult)})`
        : 'CASH OUT';

    hintEl.hidden = busy || sufficient;
    renderHistory();
  };

  const finishRoundAtCrash = (elapsedSec: number) => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    currentMult = crashPoint;
    const hadCashedOut = cashedOutAt !== null;
    phase = 'crashed';
    host.setRoundActive(false);

    recentCrashes.unshift(crashPoint);
    if (recentCrashes.length > 15) recentCrashes.pop();

    drawCurve(elapsedSec, true);
    multOverlayEl.textContent = `${crashPoint.toFixed(2)}×`;
    multOverlayEl.className = 'crash-multiplier-display tabular-nums is-crashed';

    if (hadCashedOut) {
      subOverlayEl.textContent = `Cashed out at ${cashedOutAt!.toFixed(2)}× — curve reached ${crashPoint.toFixed(2)}×`;
    } else {
      host.sound.playCrashBoom();
      subOverlayEl.textContent =
        crashPoint <= 1.0 ? 'INSTANT 1.00× CRASH — ZERO CHANCE TO REACT' : `CRASHED AT ${crashPoint.toFixed(2)}×`;
      setStatus(`CRASHED AT ${crashPoint.toFixed(2)}× — LOST ${formatAmount(bet)}`, 'loss');
    }

    render();
  };

  const launchRound = () => {
    if (isBusy()) return;
    if (!host.placeWager(bet)) {
      render();
      return;
    }

    crashPoint = generateCrashPoint();
    currentMult = 1.0;
    cashedOutAt = null;
    phase = 'flying';
    host.setRoundActive(true);
    host.sound.playSpinStart();
    setStatus('Multiplier rising — Cash Out before it crashes!', 'neutral');
    multOverlayEl.className = 'crash-multiplier-display tabular-nums';
    subOverlayEl.textContent = 'Climbing…';
    render();

    // Instant 1.00x crash
    if (crashPoint <= 1.0) {
      finishRoundAtCrash(0);
      return;
    }

    startTime = performance.now();
    const crashTimeSec = timeForMultiplier(crashPoint);

    const tick = (now: number) => {
      if (!mounted) return;
      const elapsedSec = (now - startTime) / 1000;
      if (elapsedSec >= crashTimeSec) {
        finishRoundAtCrash(crashTimeSec);
        return;
      }

      currentMult = multiplierAtTime(elapsedSec);
      multOverlayEl.textContent = `${currentMult.toFixed(2)}×`;
      drawCurve(elapsedSec, false);

      if (phase === 'flying') {
        cashOutBtn.textContent = `CASH OUT (${formatAmount(bet * currentMult)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  };

  const cashOutNow = () => {
    if (phase !== 'flying') return;
    cashedOutAt = Math.max(1.01, currentMult);
    const payout = calculateCrashPayout(bet, cashedOutAt, crashPoint);
    if (payout > 0) {
      host.creditPayout(payout);
      host.sound.playSmallWin();
      setStatus(
        `CASHED OUT AT ${cashedOutAt.toFixed(2)}× — WON ${formatAmount(payout)}`,
        'win',
      );
      subOverlayEl.textContent = `Cashed out at ${cashedOutAt.toFixed(2)}×! Watching actual crash point…`;
      multOverlayEl.className = 'crash-multiplier-display tabular-nums is-cashed';
    }
    phase = 'cashed-watching';
    render();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    if (phase === 'flying') {
      cashOutNow();
    } else if (!isBusy() && host.getBalance() >= bet) {
      launchRound();
    }
  };

  return {
    id: 'crash',
    mount(container: HTMLElement) {
      mounted = true;
      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-crash" data-testid="crash-cabinet">
          <div class="machine-status-bar" data-cr-status-bar data-testid="crash-status-bar">
            <span class="status-message" data-cr-status data-testid="crash-status">Set your bet, click Launch, and Cash Out before the crash</span>
          </div>

          <div class="crash-stage">
            <canvas width="640" height="280" class="crash-canvas" data-cr-canvas data-testid="crash-canvas" aria-label="Crash multiplier curve"></canvas>
            <div class="crash-overlay">
              <div class="crash-multiplier-display tabular-nums" data-cr-mult data-testid="crash-multiplier">1.00×</div>
              <div class="crash-sub-display" data-cr-sub data-testid="crash-sub-display">Ready to launch</div>
            </div>
          </div>

          <div class="history-strip-wrap">
            <span class="history-label">Recent Crashes:</span>
            <div class="history-strip" data-cr-history data-testid="crash-history"></div>
          </div>

          <div class="insufficient-hint" data-cr-hint data-testid="crash-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar">
            <div class="control-group">
              <div class="bet-control">
                <span class="readout-label">Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-cr-bet-down data-testid="crash-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-cr-bet-value data-testid="crash-bet-value">10.00</span>
                  <button type="button" class="btn btn-step" data-cr-bet-up data-testid="crash-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
            </div>

            <div class="control-group">
              <button type="button" class="btn btn-spin" data-cr-launch data-testid="crash-launch-btn">LAUNCH</button>
              <button type="button" class="btn btn-cashout-action" data-cr-cashout data-testid="crash-cashout-btn" disabled>CASH OUT</button>
            </div>
          </div>
        </div>
      `;

      canvas = container.querySelector('[data-cr-canvas]') as HTMLCanvasElement;
      statusBarEl = container.querySelector('[data-cr-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-cr-status]') as HTMLElement;
      multOverlayEl = container.querySelector('[data-cr-mult]') as HTMLElement;
      subOverlayEl = container.querySelector('[data-cr-sub]') as HTMLElement;
      historyEl = container.querySelector('[data-cr-history]') as HTMLElement;
      betValueEl = container.querySelector('[data-cr-bet-value]') as HTMLElement;
      betDownBtn = container.querySelector('[data-cr-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-cr-bet-up]') as HTMLButtonElement;
      launchBtn = container.querySelector('[data-cr-launch]') as HTMLButtonElement;
      cashOutBtn = container.querySelector('[data-cr-cashout]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-cr-hint]') as HTMLElement;

      betDownBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = CRASH_BET_STEPS.indexOf(bet);
        bet = CRASH_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        render();
      });

      betUpBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = CRASH_BET_STEPS.indexOf(bet);
        bet = CRASH_BET_STEPS[Math.min(CRASH_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        render();
      });

      launchBtn.addEventListener('click', launchRound);
      cashOutBtn.addEventListener('click', cashOutNow);
      window.addEventListener('keydown', handleKeyDown);

      drawCurve(0, false);
      render();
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
      render();
    },

    isBusy,
  };
}
