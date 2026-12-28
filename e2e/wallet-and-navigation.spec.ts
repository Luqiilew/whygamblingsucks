import { expect, test } from './fixtures';

const ALL_GAMES = [
  { id: 'cases', cabinet: 'cases-cabinet', isSlot: false },
  { id: 'slots', cabinet: 'slots-cabinet', isSlot: true },
  { id: 'books', cabinet: 'books-cabinet', isSlot: true },
  { id: 'jewels', cabinet: 'jewels-cabinet', isSlot: true },
  { id: 'crash', cabinet: 'crash-cabinet', isSlot: false },
  { id: 'mines', cabinet: 'mines-cabinet', isSlot: false },
  { id: 'plinko', cabinet: 'plinko-cabinet', isSlot: false },
  { id: 'blackjack', cabinet: 'blackjack-cabinet', isSlot: false },
  { id: 'roulette', cabinet: 'roulette-cabinet', isSlot: false },
] as const;

test.describe('Wallet, Persistence, Audio & Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('renders shell, notices, helpline footer, and default Slots Fruits view', async ({ page }) => {
    await expect(page.getByTestId('app-shell')).toBeVisible();
    await expect(page.getByTestId('brand-title')).toContainText('WHY GAMBLING SUCKS?');
    await expect(page.getByTestId('educational-notice')).toBeVisible();
    await expect(page.getByTestId('crisis-warning')).toBeVisible();
    await expect(page.getByTestId('helpline-bar')).toBeVisible();
    await expect(page.getByTestId('footer-credit')).toContainText('Created by Luqiilew');
    await expect(page.getByTestId('footer-github-link')).toHaveAttribute('href', 'https://github.com/Luqiilew');

    // Cases remains first in the tab bar, while Slots Fruits opens by default
    await expect(page.getByTestId('game-switcher').locator('button').first()).toHaveAttribute(
      'data-testid',
      'game-tab-cases',
    );
    await expect(page.getByTestId('game-tab-slots')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('slots-cabinet')).toBeVisible();
    await expect(page.getByTestId('shared-balance')).toHaveText('0.00');
    await expect(page.getByTestId('cashout-btn')).toBeDisabled();
    await expect(page.getByTestId('jackpots-panel')).toBeVisible();
    await expect(page.getByTestId('math-trap-panel')).toBeVisible();
  });

  test('deposits virtual funds, persists state across reloads, and cashes out', async ({ page }) => {
    await page.getByTestId('deposit-btn-100').click();
    await page.getByTestId('deposit-btn-500').click();

    await expect(page.getByTestId('shared-balance')).toHaveText('600.00');
    await expect(page.getByTestId('stat-deposited')).toHaveText('600.00');
    await expect(page.getByTestId('stat-cashed-out')).toHaveText('0.00');
    await expect(page.getByTestId('stat-lost')).toHaveText('600.00');
    await expect(page.getByTestId('cashout-btn')).toBeEnabled();

    // Toggle mute and reload to verify localStorage persistence
    await page.getByTestId('audio-mute-btn').click();
    await expect(page.getByTestId('audio-mute-btn')).toHaveAttribute('aria-pressed', 'true');

    await page.reload();

    await expect(page.getByTestId('shared-balance')).toHaveText('600.00');
    await expect(page.getByTestId('stat-deposited')).toHaveText('600.00');
    await expect(page.getByTestId('audio-mute-btn')).toHaveAttribute('aria-pressed', 'true');

    // Cash out full balance
    await page.getByTestId('cashout-btn').click();

    await expect(page.getByTestId('shared-balance')).toHaveText('0.00');
    await expect(page.getByTestId('stat-cashed-out')).toHaveText('600.00');
    await expect(page.getByTestId('stat-lost')).toHaveText('0.00');
    await expect(page.getByTestId('cashout-btn')).toBeDisabled();
  });

  test('switches cleanly across all 9 games and shows jackpots only on slots', async ({ page }) => {
    for (const game of ALL_GAMES) {
      await page.getByTestId(`game-tab-${game.id}`).click();
      await expect(page.getByTestId(`game-tab-${game.id}`)).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByTestId(game.cabinet)).toBeVisible();
      await expect(page.getByTestId('math-trap-panel')).toBeVisible();
      await expect(page.getByTestId('math-trap-title')).not.toBeEmpty();

      if (game.isSlot) {
        await expect(page.getByTestId('jackpots-panel')).toBeVisible();
        await expect(page.getByTestId('jackpot-amount-grand')).toBeVisible();
      } else {
        await expect(page.getByTestId('jackpots-panel')).toBeHidden();
      }
    }
  });
});
