/**
 * A3 入口：未打卡可直接点“倾诉一下”进入场景选择页（E2）。
 * 兼测 E3 防重复跳转（连点不应产生异常）。
 */
import { test, expect } from '@playwright/test';
import { shot } from './helpers';

test('A3 未打卡直接点倾诉一下进入场景页', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 确认未打卡
  expect(await page.locator('.mood-option--active').count()).toBe(0);
  await expect(page.locator('.home__vent-button')).toBeEnabled();

  // 连点两次验证防重复锁（E3）：最终仍到达场景页且只有一个实例
  const btn = page.locator('.home__vent-button');
  await btn.click();
  await btn.click({ force: true }).catch(() => { /* 跳转后按钮可能已卸载 */ });

  await expect(page).toHaveURL(/\/scenarios$/);
  await expect(page.locator('.scenario-page__title')).toHaveText('想聊点什么？');
  await shot(page, 'TC-A3-scenarios');
});

test('A3 场景页返回首页（E5）', async ({ page }) => {
  await page.goto('/scenarios');
  await page.locator('.scenario-page__back').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.home__greeting')).toHaveText('Hi，今天也要好好生活。');
});
