/**
 * 对话控制器（E3/E4/E6/E7/E8）——发送校验、防重复、重试（最多 1 次）、错误态。
 * 危机信号兜底：命中关键词时本轮 AI 输出剥离 emoji（E12，前端兜底，system 强约束为主）。
 * 回应节奏：先留一小段「正在输入」，再按稍快的速度逐字上屏，避免整段瞬间弹出。
 */
import { chat, RetryableError, type StreamHandlers } from './aiClient';
import { build } from './promptBuilder';
import { append, update, history, newId } from './sessionStore';
import {
  validate, isCrisis, stripEmoji, MAX_MESSAGE_LENGTH, MAX_RETRIES,
} from './chatGuard';
import type { ChatMessage } from './types';

export { validate, isCrisis, MAX_MESSAGE_LENGTH, MAX_RETRIES };

/** 首字出现前的停顿（显示「正在输入」） */
const TYPING_LEAD_MS = 420;
/** 打字节拍：每拍上屏 1–3 个字符，积压越多越快，观感约 45–130 字/秒 */
const TYPING_TICK_MS = 22;

export interface ControllerHooks {
  onMessages: (messages: ChatMessage[]) => void;
  onSendingChange: (sending: boolean) => void;
  onNotice?: (text: string | undefined) => void;
}

/**
 * 发送一条消息：上屏用户消息 → 占位 assistant（先显示正在输入）→ 节拍上屏 → 失败重试 1 次。
 * 并发防重复由调用方（页面）的 sending 锁 + 本函数内部 sending 标志共同保证（E3/E4）。
 */
export async function send(text: string, scenarioId: string, hooks: ControllerHooks): Promise<void> {
  const err = validate(text);
  if (err) {
    hooks.onNotice?.(err);
    return;
  }

  const crisis = isCrisis(text);
  const userMsg: ChatMessage = {
    id: newId(), role: 'user', content: text, createdAt: Date.now(),
  };
  const assistantId = newId();
  const assistantMsg: ChatMessage = {
    id: assistantId, role: 'assistant', content: '', createdAt: Date.now(), streaming: true,
  };

  hooks.onSendingChange(true);
  append(userMsg);
  append(assistantMsg);
  hooks.onMessages(history());
  hooks.onNotice?.(undefined); // 清空上一条提示

  const request = build(history().filter((m) => m.id !== assistantId), scenarioId);

  let pending = ''; // 已收到、尚未上屏的文本
  let shown = ''; // 已上屏的文本
  let leadTimer: ReturnType<typeof setTimeout> | null = null;
  let tickTimer: ReturnType<typeof setTimeout> | null = null;
  let streamDone = false;
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    update(assistantId, { streaming: false });
    hooks.onMessages(history());
    hooks.onSendingChange(false);
  };

  const finishIfIdle = () => {
    if (streamDone && !pending && !tickTimer && !leadTimer) finish();
  };

  const tick = () => {
    tickTimer = null;
    if (pending) {
      const step = pending.length > 120 ? 3 : pending.length > 48 ? 2 : 1;
      shown += pending.slice(0, step);
      pending = pending.slice(step);
      update(assistantId, { content: shown });
      hooks.onMessages(history());
    }
    if (pending) {
      tickTimer = setTimeout(tick, TYPING_TICK_MS);
    } else {
      finishIfIdle();
    }
  };

  const startReveal = () => {
    leadTimer = null;
    if (!tickTimer) tick();
  };

  const clearPacer = () => {
    if (leadTimer) clearTimeout(leadTimer);
    if (tickTimer) clearTimeout(tickTimer);
    leadTimer = null;
    tickTimer = null;
    pending = '';
    shown = '';
    streamDone = false;
    finished = false;
  };

  const handlers: StreamHandlers = {
    onChunk: (chunk) => {
      const next = crisis ? stripEmoji(chunk) : chunk;
      if (!next) return;
      pending += next;
      if (!leadTimer && !tickTimer && !finished) {
        leadTimer = setTimeout(startReveal, TYPING_LEAD_MS);
      }
    },
    onDone: () => {
      streamDone = true;
      finishIfIdle();
    },
  };

  let attempts = 0;
  while (true) {
    try {
      await chat(request, handlers);
      return;
    } catch (e) {
      clearPacer();
      attempts += 1;
      const retryable = e instanceof RetryableError;
      if (retryable && attempts <= MAX_RETRIES) {
        // 清空已流式写入的半截内容，重试重新填充（用户消息与 assistant 占位保留）
        update(assistantId, { content: '', streaming: true });
        hooks.onMessages(history());
        hooks.onNotice?.('响应失败，正在自动重试…');
        continue;
      }
      update(assistantId, { isError: true, streaming: false });
      hooks.onMessages(history());
      hooks.onSendingChange(false);
      hooks.onNotice?.(retryable ? '连接失败，请重试' : '请求无法完成，请调整内容后重试');
      return;
    }
  }
}
