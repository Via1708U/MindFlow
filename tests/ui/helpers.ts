/**
 * 测试辅助（T6）：截图证据路径与常用等待。
 */
import { Page, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

const EVIDENCE_DATE = new Date().toISOString().slice(0, 10);

/** 证据目录（不存在则创建），返回截图绝对路径 */
export function evidencePath(name: string): string {
  const dir = path.resolve(process.cwd(), 'docs/tests/evidence', EVIDENCE_DATE);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${name}.png`);
}

export async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: evidencePath(name), fullPage: false });
}

/** 打开聊天页（学业压力） */
export async function openChat(page: Page): Promise<void> {
  await page.goto('/chat/academic-stress');
  await expect(page.locator('.chat-page__title')).toHaveText('学业压力');
}

/** 在输入框填入文本并发送 */
export async function sendMessage(page: Page, text: string): Promise<void> {
  const input = page.locator('.chat-page__input');
  await input.fill(text);
  await page.locator('.chat-page__send').click();
}

/**
 * 等待当前这轮 assistant 回复完成（发送按钮从“发送中…”恢复为“发送”）。
 * 开场语无发送动作，故要求至少已发出一条消息。
 */
export async function waitReplyDone(page: Page, timeout = 20_000): Promise<void> {
  await expect(page.locator('.chat-page__send')).toHaveText('发送', { timeout });
}

/** 取最后一条 AI 气泡文本 */
export async function lastAiText(page: Page): Promise<string> {
  return (await page.locator('.chat-bubble--ai .chat-bubble__text').last().innerText()).trim();
}
