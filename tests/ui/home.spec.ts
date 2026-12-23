/**
 * A1 首页：积极文案/配图 + 打卡区 + 倾诉按钮同页可见。
 * A2 打卡：5 档文案/顺序一致；点选高亮；改选即时生效；刷新回显（E1）。
 */
import { test, expect } from '@playwright/test';
import { shot } from './helpers';

const MOODS = [
  { label: '很不错', icon: '☀️' },
  { label: '还可以', icon: '🌱' },
  { label: '有点低落', icon: '☁️' },
  { label: '不太开心', icon: '🌧️' },
  { label: '有些烦乱', icon: '🌪️' },
];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('A1 首页文案/配图/打卡区/入口同页可见', async ({ page }) => {
  await expect(page.locator('.home__greeting')).toHaveText('Hi，今天也要好好生活。');
  await expect(page.locator('.home__hero-main')).toHaveText('不必事事完美，也别忘了照顾自己的感受。');
  await expect(page.locator('.home__hero-sub')).toHaveText('给自己一点时间，听听内心的声音。');
  const img = page.locator('.home__hero-image');
  await expect(img).toBeVisible();
  expect(await img.getAttribute('src')).toBe('/assets/home-hero.jpg');
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth > 0)).toBe(true); // 图片加载成功
  await expect(page.locator('.mood-checkin__title')).toHaveText('此刻的心情是？');
  await expect(page.locator('.home__vent-button')).toHaveText('倾诉一下 →');
  await expect(page.locator('.home__footer')).toHaveText('每一种感受，都值得被认真对待。');
  await shot(page, 'TC-A1-home');
});

test('A2 五档文案顺序 + 点选高亮 + 改选即时 + 刷新回显', async ({ page }) => {
  const options = page.locator('.mood-option');
  await expect(options).toHaveCount(5);
  // 文案与顺序逐字一致
  const texts = await options.locator('.mood-option__label').allInnerTexts();
  expect(texts).toEqual(MOODS.map((m) => m.label));
  const icons = await options.locator('.mood-option__icon').allInnerTexts();
  expect(icons).toEqual(MOODS.map((m) => m.icon));

  // 初始无选中
  expect(await page.locator('.mood-option--active').count()).toBe(0);

  // 点选第 3 档 → 仅一个高亮 + 回显
  await options.nth(2).click();
  await expect(options.nth(2)).toHaveClass(/mood-option--active/);
  await expect(options.nth(2)).toHaveAttribute('aria-checked', 'true');
  expect(await page.locator('.mood-option--active').count()).toBe(1);
  await expect(page.locator('.mood-checkin__echo')).toHaveText('已选择：有点低落');
  await shot(page, 'TC-A2-down');

  // 改选第 5 档 → 高亮转移，回显更新（E1 以最新为准）
  await options.nth(4).click();
  expect(await page.locator('.mood-option--active').count()).toBe(1);
  await expect(options.nth(4)).toHaveClass(/mood-option--active/);
  await expect(options.nth(2)).not.toHaveClass(/mood-option--active/);
  await expect(page.locator('.mood-checkin__echo')).toHaveText('已选择：有些烦乱');
  await shot(page, 'TC-A2-upset');

  // 刷新回显：当日记录从 localStorage 恢复
  await page.reload();
  await expect(page.locator('.mood-option').nth(4)).toHaveClass(/mood-option--active/);
  await expect(page.locator('.mood-checkin__echo')).toHaveText('已选择：有些烦乱');
  await shot(page, 'TC-A2-reload-echo');
});
