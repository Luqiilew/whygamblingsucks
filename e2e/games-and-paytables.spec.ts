import { expect, test } from './fixtures';

test.describe('Games, Controls & Real Odds Modals', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('deposit-btn-500').click();
  });

  test('opens and closes Paytable / Real Odds modal across all 3 slot machines', async ({ page }) => {
    const slotGames = [
      { tab: 'game-tab-slots', btn: 'slots-paytable-btn', title: 'Slots Fruits' },
      { tab: 'game-tab-books', btn: 'books-paytable-btn', title: 'Slots Books' },
      { tab: 'game-tab-jewels', btn: 'jewels-paytable-btn', title: 'Slots Jewels' },
    ] as const;

    for (const slot of slotGames) {
      await page.getByTestId(slot.tab).click();
      await page.getByTestId(slot.btn).click();

      const modal = page.getByTestId('paytable-modal').filter({ hasText: slot.title });
      await expect(modal).toBeVisible();
      await expect(modal.getByTestId('paytable-odds-grid')).toBeVisible();
      await expect(modal.getByTestId('paytable-jackpot-odds')).toBeVisible();

      await modal.getByTestId('paytable-close-btn').click();
      await expect(modal).toBeHidden();
    }
  });

  test('plays a Slots Fruits spin, locks tabs during spin, and records wager', async ({ page }) => {
    await page.getByTestId('game-tab-slots').click();
    await expect(page.getByTestId('slots-balance')).toHaveText('500.00');

    await page.getByTestId('slots-bet-up-btn').click();
    await expect(page.getByTestId('slots-bet-value')).toHaveText('2.00');

    await page.getByTestId('slots-spin-btn').click();
    await expect(page.getByTestId('game-tab-cases')).toBeDisabled();

    // Wait for spin to settle
    await expect(page.getByTestId('game-tab-cases')).toBeEnabled({ timeout: 10_000 });
    await expect(page.getByTestId('stat-wagered')).toHaveText('2.00');
  });

  test('plays a Mines round, locks tabs while active, and resolves tile pick', async ({ page }) => {
    await page.getByTestId('game-tab-mines').click();
    await page.getByTestId('mines-count-select').selectOption('1');
    await expect(page.getByTestId('mines-survival')).toHaveText('96.0%');

    await page.getByTestId('mines-start-btn').click();
    await expect(page.getByTestId('game-tab-cases')).toBeDisabled();
    await expect(page.getByTestId('stat-wagered')).toHaveText('10.00');

    await page.getByTestId('mines-tile-0').click();

    // With 1 mine on 25 tiles, either we hit a safe gem (cashout enabled) or busted (tabs unlocked)
    const cashoutBtn = page.getByTestId('mines-cashout-btn');
    if (await cashoutBtn.isEnabled()) {
      await cashoutBtn.click();
    }

    await expect(page.getByTestId('game-tab-cases')).toBeEnabled();
    await expect(page.getByTestId('mines-start-btn')).toBeEnabled();
  });

  test('toggles Blackjack rules and completes a dealt hand', async ({ page }) => {
    await page.getByTestId('game-tab-blackjack').click();

    await page.getByTestId('blackjack-rule-6-5').click();
    await expect(page.getByTestId('blackjack-rule-info')).toContainText('6:5');

    await page.getByTestId('blackjack-rule-3-2').click();
    await expect(page.getByTestId('blackjack-rule-info')).toContainText('3:2');

    await page.getByTestId('blackjack-deal-btn').click();
    await expect(page.getByTestId('stat-wagered')).toHaveText('10.00');

    // If neither side got natural blackjack, stand to finish the round
    const standBtn = page.getByTestId('blackjack-stand-btn');
    if (await standBtn.isEnabled()) {
      await standBtn.click();
    }

    await expect(page.getByTestId('blackjack-deal-btn')).toBeEnabled();
    await expect(page.getByTestId('blackjack-player-total')).not.toHaveText('—');
  });

  test('switches Roulette variants, places/doubles/clears chips, and spins', async ({ page }) => {
    await page.getByTestId('game-tab-roulette').click();

    await page.getByTestId('roulette-variant-american').click();
    await expect(page.getByTestId('roulette-spot-straight-00')).toBeVisible();

    await page.getByTestId('roulette-variant-european').click();
    await expect(page.getByTestId('roulette-spot-straight-00')).toHaveCount(0);

    await page.getByTestId('roulette-spot-red').click();
    await expect(page.getByTestId('roulette-total-bet')).toHaveText('10.00');

    await page.getByTestId('roulette-martingale-btn').click();
    await expect(page.getByTestId('roulette-total-bet')).toHaveText('20.00');

    await page.getByTestId('roulette-clear-btn').click();
    await expect(page.getByTestId('roulette-total-bet')).toHaveText('0.00');

    await page.getByTestId('roulette-spot-red').click();
    await page.getByTestId('roulette-spin-btn').click();

    await expect(page.getByTestId('roulette-spin-btn')).toBeEnabled({ timeout: 10_000 });
    await expect(page.getByTestId('stat-wagered')).toHaveText('10.00');
  });

  test('drops a Plinko ball and updates wagered stats', async ({ page }) => {
    await page.getByTestId('game-tab-plinko').click();

    await page.getByTestId('plinko-risk-high').click();
    await expect(page.getByTestId('plinko-slot-0')).toBeVisible();

    await page.getByTestId('plinko-drop-btn').click();
    await expect(page.getByTestId('stat-wagered')).toHaveText('5.00');
    await expect(page.getByTestId('game-tab-cases')).toBeEnabled({ timeout: 10_000 });
  });

  test('displays Cases drop rates and opens a case', async ({ page }) => {
    await page.getByTestId('game-tab-cases').click();
    await expect(page.getByTestId('cases-rates-body')).toBeVisible();
    await expect(page.getByTestId('cases-ev-summary')).toContainText('91.35% RTP');

    await page.getByTestId('cases-open-btn').click();
    await expect(page.getByTestId('stat-wagered')).toHaveText('10.00');
    await expect(page.getByTestId('cases-open-btn')).toBeEnabled({ timeout: 10_000 });
  });

  test('launches a Crash round and settles cleanly', async ({ page }) => {
    // Deterministic RNG so crash point (~1.48x) settles in ~5s without CI flakiness
    await page.addInitScript(() => {
      Math.random = () => 0.35;
    });
    await page.reload();
    await page.getByTestId('game-tab-crash').click();
    await page.getByTestId('crash-launch-btn').click();
    await expect(page.getByTestId('stat-wagered')).toHaveText('10.00');
    await expect(page.getByTestId('crash-cashout-btn')).toBeEnabled();

    await page.getByTestId('crash-cashout-btn').click();

    await expect(page.getByTestId('crash-history')).toContainText('1.48×', {
      timeout: 15_000,
    });
    await expect(page.getByTestId('game-tab-cases')).toBeEnabled();
  });
});
