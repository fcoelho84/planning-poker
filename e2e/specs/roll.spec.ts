import { test, expect } from '@playwright/test';

test('reveals correct vote after roll and allows reset', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /create room|criar sala|crear sala/i }).click();
  const modal = page.getByRole('dialog');
  await modal.getByPlaceholder(/your name|seu nome|tu nombre/i).fill('Player');
  await modal.getByRole('button', { name: /^create$|^criar$/i }).click();
  await expect(page).toHaveURL(/\/room\/.+/);

  await page.getByRole('button', { name: '8', exact: true }).click();
  await page.getByRole('button', { name: /roll|rolar|girar/i }).click();

  await expect(page.locator('text=8').first()).toBeVisible({ timeout: 5000 });

  await page.getByRole('button', { name: /reset|reiniciar/i }).click();
  await expect(page.locator('text=👍')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /roll|rolar|girar/i })).toBeEnabled();
});
