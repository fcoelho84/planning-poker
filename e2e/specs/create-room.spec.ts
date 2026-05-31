import { test, expect } from '@playwright/test';

test('creates a room and redirects to voting room', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /create room|criar sala|crear sala/i }).click();
  const modal = page.getByRole('dialog');
  await modal.getByPlaceholder(/your name|seu nome|tu nombre/i).fill('Alice');
  await modal.getByRole('button', { name: /^create$|^criar$/i }).click();
  await expect(page).toHaveURL(/\/room\/.+/);
});

test('joins room via direct URL', async ({ page }) => {
  const createResponse = await page.request.post(
    `${process.env.VITE_API_URL ?? 'http://localhost:3001'}/rooms`,
    { data: {} },
  );
  const { roomId } = (await createResponse.json()) as { roomId: string };

  await page.goto(`/room/${roomId}`);
  const modal = page.getByRole('dialog');
  await modal.getByPlaceholder(/your name|seu nome|tu nombre/i).fill('Bob');
  await modal.getByRole('button', { name: /^join$|^entrar$/i }).click();
  await expect(page.locator('text=Bob')).toBeVisible();
});

test('switches language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('es');
  await expect(page.getByRole('button', { name: 'Crear Sala' })).toBeVisible();
});
