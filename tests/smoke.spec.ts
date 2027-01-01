import { expect, test } from '@playwright/test';

test('Hearthbound boots cleanly, enters Act 1, and opens core town drawers with zero errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 10_000 });

  // Enter game from Title Screen (Continue if existing save, or pick Hearth Warden)
  const continueBtn = page.getByRole('button', { name: /Continue/i });
  if (await continueBtn.isVisible()) {
    await continueBtn.click();
  } else {
    await page.getByRole('button', { name: /Hearth Warden/i }).first().click();
  }

  // Verify core HUD mounted cleanly
  await expect(page.getByRole('toolbar', { name: /5-Spell Action Bar/i })).toBeVisible();
  await expect(page.getByRole('group', { name: /World Tier Difficulty/i })).toBeVisible();

  // Open Character & Gear (C)
  await page.keyboard.press('c');
  await expect(page.getByRole('complementary', { name: /Character & Gear/i })).toBeVisible();

  // Open Campfire Vault Stash (V)
  await page.keyboard.press('v');
  await expect(page.getByRole('complementary', { name: /Campfire Vault Stash/i })).toBeVisible();

  // Open Kettle-Keeper Rowan (R)
  await page.keyboard.press('r');
  await expect(page.getByRole('complementary', { name: /Kettle-Keeper Rowan/i })).toBeVisible();

  // Open Sound Settings
  await page.getByRole('button', { name: /Sound Settings/i }).click();
  await expect(page.getByRole('slider', { name: /Music/i })).toBeVisible();

  await page.keyboard.press('Escape');
  // Esc closed the panel above; a second press pauses, a third resumes
  const pauseMenu = page.getByRole('dialog', { name: /Game Paused/i });
  await expect(pauseMenu).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(pauseMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pauseMenu).toBeHidden();

  expect(errors).toEqual([]);
});
