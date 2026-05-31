import { test, expect } from '@playwright/test';

test('switches to Portuguese', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('pt-BR');
  await expect(page.getByRole('button', { name: 'Criar Sala' })).toBeVisible();
});

test('switches to English', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('en');
  await expect(page.getByRole('button', { name: 'Create Room' })).toBeVisible();
});

test('switches to Spanish', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('es');
  await expect(page.getByRole('button', { name: 'Crear Sala' })).toBeVisible();
});
