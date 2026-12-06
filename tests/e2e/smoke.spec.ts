import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string, password = 'password') {
    await page.goto('/login');
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await expect(page).not.toHaveURL(/\/login/);
}

test('гость видит вход и страницу восстановления пароля', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: /забыли пароль/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await expect(page.getByRole('button', { name: /отправить ссылку/i })).toBeVisible();
});

test('игрок входит, ищет заказы и открывает правила', async ({ page }) => {
    await login(page, 'alice@example.com');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/orders');
    await expect(page.getByRole('heading', { level: 1, name: 'Заказы' })).toBeVisible();

    const search = page.getByLabel('Поиск заказов');
    await search.fill('библиотека');
    await page.getByRole('button', { name: 'Найти' }).click();
    await expect(page).toHaveURL(/q=/);
    await expect(page.getByText(/найдено:/i)).toBeVisible();

    await page.goto('/rules');
    await expect(page.getByRole('heading', { name: 'Правила биржи' })).toBeVisible();
    await expect(page.getByText('@XIVIVIDE_PromptEngineering').first()).toBeVisible();
});

test('админ видит сортировку, модерацию и health', async ({ page, request }) => {
    await login(page, 'admin@example.com');
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Админ-панель' })).toBeVisible();
    await expect(page.getByRole('button', { name: /баланс/i })).toBeVisible();

    await page.goto('/admin/moderation');
    await expect(page.getByRole('heading', { name: 'Модерация сделок' })).toBeVisible();

    const health = await request.get('/health');
    expect(health.ok()).toBeTruthy();
    const payload = await health.json();
    expect(payload.status).toBe('ok');
});
