import { expect, test } from '@playwright/test';

test('smoke test: loads "/", pastes a critical message, and Critical queue shows the card', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByTestId('prototype-banner')).toContainText(
    'Decision-support prototype, not a real emergency service.'
  );
  await expect(page.getByTestId('priority-queue')).toBeVisible();

  const input = page.getByTestId('single-msg-input');
  await input.fill(
    'Chinar Park Lane 2 flooded 6ft water, 4 people trapped inside house, send boat urgently'
  );

  await page.getByTestId('analyse-btn').click();

  const criticalQueue = page.getByTestId('queue-critical');
  await expect(criticalQueue).toContainText('Chinar Park Lane 2', { timeout: 15_000 });
});

test('header Admin Dashboard link is visible on public pages and redirects to /admin/login when unauthenticated', async ({
  page,
}) => {
  await page.goto('/');
  const adminLink = page.getByTestId('admin-dashboard-link');
  await expect(adminLink).toBeVisible();
  await expect(adminLink).toContainText('Admin Dashboard');

  await adminLink.click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByText('Authorised personnel only')).toBeVisible();
});
