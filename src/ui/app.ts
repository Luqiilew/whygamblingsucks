import { DEPOSIT_AMOUNTS, JACKPOT_CONFIGS, JACKPOT_TIERS, type JackpotTier } from '../core/config.ts';
import { canSwitchGame, GAME_LIST, GAMES_BY_ID, type GameId } from '../core/games.ts';
import { detectBrowserHelpline, formatHelplineFooterHtml } from '../core/helplines.ts';
import type { JackpotPools } from '../core/jackpots.ts';
import {
  applyCashOut,
  applyDeposit,
  applyPayout,
  applyWager,
  calculateMoneyLost,
  loadState,
  saveState,
  type PersistedState,
} from '../core/state.ts';
import { SoundEngine } from '../audio/soundEngine.ts';
import { formatAmount, type GameHost, type GameView } from './gameView.ts';
import { createSlotsView } from './slots/slotsView.ts';
import { createBooksView } from './books/booksView.ts';
import { createJewelsView } from './jewels/jewelsView.ts';
import { createBlackjackView } from './blackjack/blackjackView.ts';
import { createRouletteView } from './roulette/rouletteView.ts';
import { createCrashView } from './crash/crashView.ts';
import { createPlinkoView } from './plinko/plinkoView.ts';
import { createMinesView } from './mines/minesView.ts';
import { createCasesView } from './cases/casesView.ts';

export class SlotApp {
  private root: HTMLElement;
  private state: PersistedState;
  private sound: SoundEngine;
  private activeGameId: GameId = 'slots';
  private activeView: GameView | null = null;
  private views: Partial<Record<GameId, GameView>> = {};
  private isRoundActive = false;

  // Shared DOM references
  private stageEl!: HTMLElement;
  private tabButtons: Record<GameId, HTMLButtonElement> = {} as Record<GameId, HTMLButtonElement>;
  private tabLockHintEl!: HTMLElement;

  private jackpotsPanelEl!: HTMLElement;
  private mathTrapPanelEl!: HTMLElement;
  private mathTrapTitleEl!: HTMLElement;
  private mathTrapEdgeEl!: HTMLElement;
  private mathTrapOddsEl!: HTMLElement;
  private mathTrapSummaryEl!: HTMLElement;
  private jackpotEls: Record<JackpotTier, HTMLElement> = {} as Record<JackpotTier, HTMLElement>;

  private sharedBalanceEl!: HTMLElement;
  private cashOutBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private volumeSlider!: HTMLInputElement;
  private volumeLabel!: HTMLElement;

  private statDepositedEl!: HTMLElement;
  private statCashedOutEl!: HTMLElement;
  private statWageredEl!: HTMLElement;
  private statMoneyLostLabelEl!: HTMLElement;
  private statMoneyLostEl!: HTMLElement;

  private host: GameHost;

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = loadState();
    this.sound = new SoundEngine(this.state.audio);

    this.host = {
      sound: this.sound,
      getState: () => this.state,
      getBalance: () => this.state.balance,
      placeWager: (bet: number) => {
        if (bet <= 0 || this.state.balance < bet) return false;
        this.state = applyWager(this.state, bet);
        this.persistAndSyncSharedUi();
        return true;
      },
      creditPayout: (amount: number) => {
        if (amount <= 0) return;
        this.state = applyPayout(this.state, amount);
        this.persistAndSyncSharedUi();
      },
      setSelectedBet: (bet: number) => {
        this.state.selectedBet = bet;
        this.persistAndSyncSharedUi();
      },
      setJackpots: (pools: JackpotPools) => {
        this.state.jackpots = pools;
        this.persistAndSyncSharedUi();
      },
      setRoundActive: (active: boolean) => {
        this.isRoundActive = active;
        this.updateControlsLock();
      },
    };

    this.renderShell();
    this.bindSharedEvents();
    this.switchGame('slots', true);
    this.updateSharedUi();
  }

  private renderShell(): void {
    const helpline = detectBrowserHelpline();
    const helplineFooterHtml = formatHelplineFooterHtml(helpline);

    const gameTabsHtml = GAME_LIST.map(
      (game) => `
        <button
          type="button"
          class="game-tab-btn"
          data-game-tab="${game.id}"
          data-testid="game-tab-${game.id}"
          role="tab"
          aria-selected="${game.id === this.activeGameId}"
        >
          <span class="game-tab-name">${game.label}</span>
          <span class="game-tab-sub">${game.shortTag}</span>
        </button>`,
    ).join('');

    const jackpotCardsHtml = JACKPOT_TIERS.map((tier) => {
      const cfg = JACKPOT_CONFIGS[tier];
      return `
        <div class="jackpot-card jackpot-${tier}" data-testid="jackpot-card-${tier}">
          <span class="jackpot-label">${cfg.label}</span>
          <span class="jackpot-amount tabular-nums" data-jackpot="${tier}" data-testid="jackpot-amount-${tier}">0.00</span>
        </div>`;
    }).join('');

    const depositButtonsHtml = DEPOSIT_AMOUNTS.map(
      (amt) =>
        `<button type="button" class="btn btn-deposit" data-deposit="${amt}" data-testid="deposit-btn-${amt}">+${amt.toLocaleString('en-US')}</button>`,
    ).join('');

    this.root.innerHTML = `
      <div class="app-shell" data-testid="app-shell">
        <header class="app-header" data-testid="app-header">
          <div class="brand-hero">
            <div class="logo-stage" aria-label="Why Gambling Sucks?">
              <svg class="logo-flames-svg" viewBox="0 0 640 130" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="flameOuter" x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stop-color="#991b1b" stop-opacity="0.95"/>
                    <stop offset="45%" stop-color="#ef4444" stop-opacity="0.9"/>
                    <stop offset="85%" stop-color="#f97316" stop-opacity="0.75"/>
                    <stop offset="100%" stop-color="#fde047" stop-opacity="0"/>
                  </linearGradient>
                  <linearGradient id="flameInner" x1="0%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stop-color="#f97316" stop-opacity="0.95"/>
                    <stop offset="55%" stop-color="#facc15" stop-opacity="0.9"/>
                    <stop offset="100%" stop-color="#fef9c3" stop-opacity="0"/>
                  </linearGradient>
                </defs>
                <g class="flame-layer flame-layer-back" fill="url(#flameOuter)">
                  <path d="M20,126 Q35,55 68,85 Q92,18 128,74 Q158,10 198,68 Q232,12 272,62 Q320,2 365,64 Q405,14 445,70 Q482,16 518,76 Q555,26 584,86 Q608,58 622,126 Z"/>
                </g>
                <g class="flame-layer flame-layer-mid" fill="url(#flameOuter)">
                  <path d="M45,126 Q72,44 108,82 Q145,22 184,78 Q226,20 264,74 Q312,10 356,72 Q398,22 436,78 Q476,26 514,82 Q552,42 595,126 Z"/>
                </g>
                <g class="flame-layer flame-layer-front" fill="url(#flameInner)">
                  <path d="M80,126 Q112,62 148,94 Q188,42 226,90 Q276,34 320,84 Q366,34 412,90 Q454,44 494,94 Q530,62 560,126 Z"/>
                </g>
              </svg>

              <div class="logo-embers" aria-hidden="true">
                <span class="ember e1"></span>
                <span class="ember e2"></span>
                <span class="ember e3"></span>
                <span class="ember e4"></span>
                <span class="ember e5"></span>
                <span class="ember e6"></span>
                <span class="ember e7"></span>
                <span class="ember e8"></span>
              </div>

              <h1 class="brand-title-flame" data-text="WHY GAMBLING SUCKS?" data-testid="brand-title">
                <span class="brand-title-text">WHY GAMBLING SUCKS?</span>
              </h1>
            </div>
            <span class="brand-tag">Educational Gambling Math Simulator</span>
          </div>

          <div class="nav-and-audio-bar">
            <nav class="game-switcher" role="tablist" aria-label="Simulator games" data-testid="game-switcher">
              ${gameTabsHtml}
            </nav>

            <div class="audio-controls shared-audio-controls" aria-label="Master audio controls" data-testid="audio-controls">
              <button type="button" class="btn btn-icon" data-mute-btn data-testid="audio-mute-btn" aria-label="Toggle mute" title="Toggle mute">
                🔊
              </button>
              <input
                type="range"
                class="volume-slider"
                data-volume-slider
                data-testid="audio-volume-slider"
                min="0"
                max="100"
                step="1"
                aria-label="Master volume"
              />
              <span class="volume-label tabular-nums" data-volume-label data-testid="audio-volume-label">70%</span>
            </div>
          </div>

          <div class="tab-lock-hint" data-tab-lock-hint data-testid="tab-lock-hint" hidden>
            Finish the active round before switching games.
          </div>

          <p class="educational-notice" role="note" data-testid="educational-notice">
            Free educational simulator — all funds are <strong>100% virtual</strong>, no real deposits or withdrawals ever occur, and <strong>zero user data is collected or tracked</strong>.
          </p>

          <p class="crisis-warning" role="alert" data-testid="crisis-warning">
            <strong>Educational math demo — NOT a therapy tool.</strong> If you are struggling with or recovering from gambling addiction, simulated games can trigger urges. Please close this page and seek free support below.
          </p>
        </header>

        <main class="main-layout">
          <aside class="left-column">
            <section class="panel jackpots-panel" data-jackpots-panel data-testid="jackpots-panel" aria-label="Progressive Jackpots">
              <h2 class="panel-title">Progressive Jackpots</h2>
              <div class="jackpots-list">
                ${jackpotCardsHtml}
              </div>
              <p class="jackpot-note">Shared across all 3 Slot games. A small share of every virtual slot bet feeds these pools. Any hit triggers a 20s fanfare and stops autoplay.</p>
            </section>

            <section class="panel math-trap-panel" data-math-trap-panel data-testid="math-trap-panel" aria-label="The Math Trap" hidden>
              <div class="math-trap-badge">THE MATH TRAP</div>
              <h2 class="math-trap-title" data-math-trap-title data-testid="math-trap-title"></h2>
              <div class="math-trap-edge" data-math-trap-edge data-testid="math-trap-edge"></div>
              <ul class="math-trap-odds" data-math-trap-odds data-testid="math-trap-odds"></ul>
              <p class="math-trap-summary" data-math-trap-summary data-testid="math-trap-summary"></p>
            </section>
          </aside>

          <section class="machine-section" data-game-stage data-testid="game-stage" aria-label="Active Simulator Game"></section>

          <aside class="right-column">
            <section class="panel wallet-panel" data-testid="wallet-panel" aria-label="Virtual Balance, Deposit and Cash Out">
              <div class="shared-balance-box">
                <span class="readout-label">Shared Balance</span>
                <span class="shared-balance-value tabular-nums" data-shared-balance data-testid="shared-balance">0.00</span>
              </div>
              <h2 class="panel-title">Deposit Funds</h2>
              <div class="deposit-buttons">
                ${depositButtonsHtml}
              </div>
              <button type="button" class="btn btn-cashout" data-cashout-btn data-testid="cashout-btn">
                Cash Out Balance
              </button>
            </section>

            <section class="panel stats-panel" data-testid="stats-panel" aria-label="Persistent Session Statistics">
              <h2 class="panel-title">Lifetime Reality Check</h2>
              <dl class="stats-list">
                <div class="stat-row">
                  <dt>Total Deposited</dt>
                  <dd class="tabular-nums" data-stat-deposited data-testid="stat-deposited">0.00</dd>
                </div>
                <div class="stat-row">
                  <dt>Total Cashed Out</dt>
                  <dd class="tabular-nums" data-stat-cashed-out data-testid="stat-cashed-out">0.00</dd>
                </div>
                <div class="stat-row">
                  <dt>Total Wagered</dt>
                  <dd class="tabular-nums" data-stat-wagered data-testid="stat-wagered">0.00</dd>
                </div>
                <div class="stat-row stat-row-highlight">
                  <dt class="stat-label-with-tip">
                    <span data-stat-lost-label data-testid="stat-lost-label">Money Lost</span>
                    <button
                      type="button"
                      class="info-tip-btn"
                      data-testid="stat-lost-tooltip-btn"
                      aria-label="How Money Lost is calculated"
                      data-tooltip="Total Deposited − Total Cashed Out. Virtual balance still on the table counts until you click Cash Out Balance."
                    >?</button>
                  </dt>
                  <dd class="tabular-nums stat-lost" data-stat-lost data-testid="stat-lost">0.00</dd>
                </div>
              </dl>
            </section>
          </aside>
        </main>

        <footer class="app-footer" data-testid="app-footer">
          <div class="helpline-bar" data-testid="helpline-bar">
            <span class="helpline-prefix">Need support? Free &amp; confidential help:</span>
            <span class="helpline-detail">${helplineFooterHtml}</span>
          </div>
          <div class="footer-credit" data-testid="footer-credit">
            Created by <a href="https://github.com/Luqiilew" target="_blank" rel="noopener noreferrer" data-testid="footer-github-link">Luqiilew</a>
          </div>
        </footer>
      </div>
    `;

    // Cache shared DOM references
    this.stageEl = this.root.querySelector('[data-game-stage]') as HTMLElement;
    this.tabLockHintEl = this.root.querySelector('[data-tab-lock-hint]') as HTMLElement;

    for (const game of GAME_LIST) {
      this.tabButtons[game.id] = this.root.querySelector(
        `[data-game-tab="${game.id}"]`,
      ) as HTMLButtonElement;
    }

    this.jackpotsPanelEl = this.root.querySelector('[data-jackpots-panel]') as HTMLElement;
    this.mathTrapPanelEl = this.root.querySelector('[data-math-trap-panel]') as HTMLElement;
    this.mathTrapTitleEl = this.root.querySelector('[data-math-trap-title]') as HTMLElement;
    this.mathTrapEdgeEl = this.root.querySelector('[data-math-trap-edge]') as HTMLElement;
    this.mathTrapOddsEl = this.root.querySelector('[data-math-trap-odds]') as HTMLElement;
    this.mathTrapSummaryEl = this.root.querySelector('[data-math-trap-summary]') as HTMLElement;

    for (const tier of JACKPOT_TIERS) {
      this.jackpotEls[tier] = this.root.querySelector(`[data-jackpot="${tier}"]`) as HTMLElement;
    }

    this.sharedBalanceEl = this.root.querySelector('[data-shared-balance]') as HTMLElement;
    this.cashOutBtn = this.root.querySelector('[data-cashout-btn]') as HTMLButtonElement;
    this.muteBtn = this.root.querySelector('[data-mute-btn]') as HTMLButtonElement;
    this.volumeSlider = this.root.querySelector('[data-volume-slider]') as HTMLInputElement;
    this.volumeLabel = this.root.querySelector('[data-volume-label]') as HTMLElement;

    this.statDepositedEl = this.root.querySelector('[data-stat-deposited]') as HTMLElement;
    this.statCashedOutEl = this.root.querySelector('[data-stat-cashed-out]') as HTMLElement;
    this.statWageredEl = this.root.querySelector('[data-stat-wagered]') as HTMLElement;
    this.statMoneyLostLabelEl = this.root.querySelector('[data-stat-lost-label]') as HTMLElement;
    this.statMoneyLostEl = this.root.querySelector('[data-stat-lost]') as HTMLElement;
  }

  private bindSharedEvents(): void {
    for (const game of GAME_LIST) {
      this.tabButtons[game.id].addEventListener('click', () => {
        this.switchGame(game.id);
      });
    }

    this.root.querySelectorAll('[data-deposit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const amount = Number((btn as HTMLElement).dataset.deposit);
        if (!Number.isFinite(amount) || amount <= 0) return;
        this.state = applyDeposit(this.state, amount);
        this.sound.playDeposit();
        this.persistAndSyncSharedUi();
        this.activeView?.onStateChange();
      });
    });

    this.cashOutBtn.addEventListener('click', () => {
      if (this.isRoundActive || this.state.balance <= 0) return;
      this.state = applyCashOut(this.state);
      this.sound.playCashOut();
      this.persistAndSyncSharedUi();
      this.activeView?.onStateChange();
    });

    this.muteBtn.addEventListener('click', () => {
      const nextMuted = !this.state.audio.muted;
      this.sound.setMuted(nextMuted);
      this.state.audio = this.sound.getSettings();
      this.persistAndSyncSharedUi();
    });

    this.volumeSlider.addEventListener('input', () => {
      const val = Number(this.volumeSlider.value);
      this.sound.setVolume(val);
      if (val > 0 && this.state.audio.muted) {
        this.sound.setMuted(false);
      }
      this.state.audio = this.sound.getSettings();
      this.persistAndSyncSharedUi();
    });
  }

  private getOrCreateView(id: GameId): GameView {
    const existing = this.views[id];
    if (existing) return existing;

    let view: GameView;
    switch (id) {
      case 'slots':
        view = createSlotsView(this.host, this.root);
        break;
      case 'books':
        view = createBooksView(this.host, this.root);
        break;
      case 'jewels':
        view = createJewelsView(this.host, this.root);
        break;
      case 'blackjack':
        view = createBlackjackView(this.host);
        break;
      case 'roulette':
        view = createRouletteView(this.host);
        break;
      case 'crash':
        view = createCrashView(this.host);
        break;
      case 'plinko':
        view = createPlinkoView(this.host);
        break;
      case 'mines':
        view = createMinesView(this.host);
        break;
      case 'cases':
        view = createCasesView(this.host);
        break;
    }

    this.views[id] = view;
    return view;
  }

  private switchGame(targetId: GameId, force = false): void {
    const busy = this.isRoundActive || (this.activeView?.isBusy() ?? false);
    if (!force && !canSwitchGame(this.activeGameId, targetId, busy)) {
      if (busy && targetId !== this.activeGameId) {
        this.tabLockHintEl.hidden = false;
      }
      return;
    }

    this.tabLockHintEl.hidden = true;
    this.activeView?.onDeactivate();
    this.activeGameId = targetId;
    this.isRoundActive = false;

    const nextView = this.getOrCreateView(targetId);
    this.activeView = nextView;
    this.stageEl.innerHTML = '';
    nextView.mount(this.stageEl);
    nextView.onStateChange();

    this.updateLeftPanel();
    this.updateTabsUi();
    this.updateControlsLock();
  }

  private updateLeftPanel(): void {
    const isSlotGame =
      this.activeGameId === 'slots' ||
      this.activeGameId === 'books' ||
      this.activeGameId === 'jewels';
    this.jackpotsPanelEl.hidden = !isSlotGame;
    this.mathTrapPanelEl.hidden = false;

    const trap = GAMES_BY_ID[this.activeGameId].mathTrap;
    this.mathTrapTitleEl.textContent = trap.title;
    this.mathTrapEdgeEl.textContent = trap.houseEdgeLabel;
    this.mathTrapOddsEl.innerHTML = trap.keyOdds.map((line) => `<li>${line}</li>`).join('');
    this.mathTrapSummaryEl.textContent = trap.trapSummary;
  }

  private updateTabsUi(): void {
    for (const game of GAME_LIST) {
      const btn = this.tabButtons[game.id];
      const active = game.id === this.activeGameId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }
  }

  private updateControlsLock(): void {
    const busy = this.isRoundActive;
    for (const game of GAME_LIST) {
      const btn = this.tabButtons[game.id];
      btn.disabled = busy && game.id !== this.activeGameId;
    }
    this.cashOutBtn.disabled = busy || this.state.balance <= 0;
    if (!busy) {
      this.tabLockHintEl.hidden = true;
    }
  }

  private persistAndSyncSharedUi(): void {
    saveState(this.state);
    this.updateSharedUi();
  }

  private updateSharedUi(): void {
    this.sharedBalanceEl.textContent = formatAmount(this.state.balance);

    for (const tier of JACKPOT_TIERS) {
      this.jackpotEls[tier].textContent = formatAmount(this.state.jackpots[tier]);
    }

    this.statDepositedEl.textContent = formatAmount(this.state.totalDeposited);
    this.statCashedOutEl.textContent = formatAmount(this.state.totalCashedOut);
    this.statWageredEl.textContent = formatAmount(this.state.totalWagered);

    const moneyLost = calculateMoneyLost(this.state);
    if (moneyLost < 0) {
      this.statMoneyLostLabelEl.textContent = 'Net Gain';
      this.statMoneyLostEl.textContent = `+${formatAmount(Math.abs(moneyLost))}`;
      this.statMoneyLostEl.classList.remove('stat-lost');
      this.statMoneyLostEl.classList.add('stat-gain');
    } else {
      this.statMoneyLostLabelEl.textContent = 'Money Lost';
      this.statMoneyLostEl.textContent = formatAmount(moneyLost);
      this.statMoneyLostEl.classList.remove('stat-gain');
      this.statMoneyLostEl.classList.add('stat-lost');
    }

    const { muted, volume } = this.state.audio;
    this.muteBtn.textContent = muted || volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
    this.volumeSlider.value = String(volume);
    this.volumeLabel.textContent = `${volume}%`;

    this.updateControlsLock();
  }
}
