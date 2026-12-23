/**
 * A4 场景：4 场景可见且文案正确；学业压力可点进聊天；其余 3 个灰显禁用、点击无跳转（O1/E4）。
 */
import { test, expect } from '@playwright/test';
import { shot } from './helpers';

const SCENES = ['学业压力', '人际关系', '反复反刍', '任务拖延'];

test('A4 四场景可见 + 可用态正确', async ({ page }) => {
  await page.goto('/scenarios');
  const cards = page.locator('.scenario-card');
  await expect(cards).toHaveCount(4);
  expect(await cards.locator('.scenario-card__title').allInnerTexts()).toEqual(SCENES);

  // 学业压力可用
  const first = cards.nth(0);
  await expect(first).toBeEnabled();
  await expect(first.locator('.scenario-card__status')).toHaveText('进入 →');

  // 其余 3 个灰显禁用、标注“即将开放”
  for (let i = 1; i < 4; i += 1) {
    await expect(cards.nth(i)).toBeDisabled();
    await expect(cards.nth(i)).toHaveAttribute('aria-disabled', 'true');
    await expect(cards.nth(i).locator('.scenario-card__status')).toHaveText('即将开放');
  }
  await shot(page, 'TC-A4-scenarios');
});

test('A4 灰显卡片点击无跳转', async ({ page }) => {
  await page.goto('/scenarios');
  // force 点击禁用卡片，URL 不应变化
  await page.locator('.scenario-card').nth(1).click({ force: true });
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/scenarios$/);
});

test('A4 点击学业压力进入聊天页', async ({ page }) => {
  await page.goto('/scenarios');
  await page.locator('.scenario-card').nth(0).click();
  await expect(page).toHaveURL(/\/chat\/academic-stress$/);
  await expect(page.locator('.chat-page__title')).toHaveText('学业压力');
});
