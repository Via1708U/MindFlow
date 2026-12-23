/**
 * 会话内消息存储（F7/E5）——模块级内存，刷新即清空。
 * 用户返回场景页不清除；离开页面刷新后为空。
 */
import type { ChatMessage } from './types';

let messages: ChatMessage[] = [];

export function append(message: ChatMessage): ChatMessage[] {
  messages = [...messages, message];
  return history();
}

/** 就地更新某条消息（如错误态占位 → AI 回复），不重复追加 */
export function update(id: string, patch: Partial<ChatMessage>): ChatMessage[] {
  messages = messages.map((m) => (m.id === id ? { ...m, ...patch } : m));
  return history();
}

export function history(): ChatMessage[] {
  return messages;
}

/** 保留前 count 条，截断其后（用于错误重试：移除失败占位与对应提问后重发） */
export function truncate(count: number): ChatMessage[] {
  messages = messages.slice(0, count);
  return messages;
}

export function reset(): ChatMessage[] {
  messages = [];
  return messages;
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
