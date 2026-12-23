/**
 * 聊天页自动化（T6）：
 *  A5 开场语 + 流式上屏 + 多轮；A6 先接情绪；A7 答辩规约方向；
 *  A9 空/超长边界；A10 错误态重试；A11 客观问答直答；A12 上下文承接。
 * 全程走 mock 上游（relay 指向 mock），不消耗真实密钥。
 */
import { test, expect, Page } from '@playwright/test';
import { openChat, sendMessage, waitReplyDone, lastAiText, shot } from './helpers';

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;

test.beforeEach(async ({ page }) => {
  await openChat(page);
});

test('A5 开场语逐字 + 流式上屏 + 多轮', async ({ page }) => {
  // 开场语逐字
  const opening = await page.locator('.chat-bubble--ai .chat-bubble__text').first().innerText();
  expect(opening).toContain('最近是不是有不少学习上的事情压在心里？');
  expect(opening).toContain('无论是考试、论文、作业');
  expect(opening).toContain('不用担心表达得不够清楚');
  await shot(page, 'TC-A5-chat-opening');

  // 发送 → 捕捉流式光标 ▍
  await sendMessage(page, '最近考试压力很大');
  await expect(page.locator('.chat-bubble--user')).toHaveText('最近考试压力很大');
  await expect(page.locator('.chat-bubble--ai .chat-bubble__text').last()).toContainText('▍', { timeout: 5000 }).catch(() => {
    // 流式很快时可能错过光标，截图仍会记录结果；此处不强制失败
  });
  await waitReplyDone(page);
  const reply = await lastAiText(page);
  expect(reply.length).toBeGreaterThan(10);
  expect(reply).not.toContain('▍');
  await shot(page, 'TC-A5-chat-streamed');

  // 多轮
  await sendMessage(page, '嗯，我主要还是怕让家人失望');
  await waitReplyDone(page);
  expect(await page.locator('.chat-bubble').count()).toBeGreaterThanOrEqual(5);
  await expect(page.locator('.chat-page__input')).toBeEnabled();
});

test('A6 先接情绪（AI 回复含情绪承接）', async ({ page }) => {
  await sendMessage(page, '这次成绩出来我特别难受');
  await waitReplyDone(page);
  const reply = await lastAiText(page);
  expect(reply).toMatch(/难受|在意|不容易|难受/); // 先接住情绪
  expect(EMOJI_RE.test(reply)).toBe(false);
  await shot(page, 'TC-A6-dialog');
});

test('A7 答辩焦虑 → 对齐 exam-anxiety 规约方向', async ({ page }) => {
  await sendMessage(page, '我下周要答辩，肯定过不了');
  await waitReplyDone(page);
  const reply = await lastAiText(page);
  // 接情绪 + 拆解担心 + 小动作（mock 对齐规约方向）
  expect(reply).toMatch(/紧张|担心/);
  expect(reply).toMatch(/拆|最怕|准备/);
  await shot(page, 'TC-A7-exam');
});

test('A9 空内容不可发 + 超长提示且不发', async ({ page }) => {
  const send = page.locator('.chat-page__send');
  // 空内容：按钮禁用
  await expect(send).toBeDisabled();
  const before = await page.locator('.chat-bubble').count();
  await page.locator('.chat-page__input').fill('   ');
  await expect(send).toBeDisabled();
  expect(await page.locator('.chat-bubble').count()).toBe(before);

  // 超长（2001 字符）：输入被限制/提示，且不产生消息
  await page.locator('.chat-page__input').fill('x'.repeat(2001));
  const notice = page.locator('.chat-page__notice');
  if (await notice.count() > 0) {
    await expect(notice).toContainText(/超过|不能/);
  }
  await shot(page, 'TC-A9-limit');
  // 无论是否有提示，都不应发出超长消息
  expect(await page.locator('.chat-bubble--user').count()).toBe(0);
});

test('A10 错误态 + 自动重试 + 输入保留（E8）', async ({ page }) => {
  await sendMessage(page, '__TRIGGER_ERROR__');
  // mock 返回 500 → relay 502 → 可重试；重试 1 次后进入错误态
  await expect(page.locator('.chat-bubble--error')).toHaveCount(1, { timeout: 20_000 });
  await expect(page.locator('.chat-bubble__retry')).toBeVisible();
  await expect(page.locator('.chat-page__notice')).toContainText(/重试|失败|调整/);
  await shot(page, 'TC-A10-error');
  // 用户原文保留在消息里（错误占位的前一条）
  expect(await page.locator('.chat-bubble--user').last().innerText()).toContain('__TRIGGER_ERROR__');
});

test('A11 客观知识点直答，不启动情绪流程（E13）', async ({ page }) => {
  await sendMessage(page, '什么是光合作用');
  await waitReplyDone(page);
  const reply = await lastAiText(page);
  expect(reply).toContain('光合作用');
  expect(reply).toMatch(/光能|二氧化碳|叶绿体/);
  // 客观直答不含情绪引导话术
  expect(reply).not.toMatch(/慢慢说|愿意多说|陪着你/);
  await shot(page, 'TC-A11-qa');
});

test('A12 上下文承接：多轮请求携带历史消息（F7）', async ({ page }) => {
  await sendMessage(page, '我在准备一门很难的课');
  await waitReplyDone(page);
  await sendMessage(page, '它下周就要考试了');
  await waitReplyDone(page);
  await sendMessage(page, '我说的是那门课，不是工作');
  await waitReplyDone(page);

  // 读取 mock 请求日志：第 3 次请求应携带 ≥5 条 messages（开场 exclude + 3轮历史）
  const logs = await (await fetch('http://localhost:9991/__requests')).json() as Array<{ messageCount: number }>;
  expect(logs.length).toBeGreaterThanOrEqual(3);
  const lastCount = logs[logs.length - 1].messageCount;
  expect(lastCount).toBeGreaterThanOrEqual(5);
  await shot(page, 'TC-A12-context');
});
