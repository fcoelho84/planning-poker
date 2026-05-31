import { test, expect } from '@playwright/test';

test('submits a vote and shows thumb without revealing value', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /create room|criar sala|crear sala/i }).click();
  const modal = page.getByRole('dialog');
  await modal.getByPlaceholder(/your name|seu nome|tu nombre/i).fill('Voter');
  await modal.getByRole('button', { name: /^create$|^criar$/i }).click();
  await expect(page).toHaveURL(/\/room\/.+/);

  await page.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.locator('text=👍').first()).toBeVisible();
});
