/**
 * AI 客户端（F6/E8）——fetch + SSE 流式解析 + 双超时（首响 15s / 总 45s）。
 * 仅调用本地密钥代理 /api/chat，前端不接触密钥。
 * 错误分类：可重试（首响超时/总超时/网络/5xx/429）与不可重试（400/其它）。
 */
import type { ChatRequest } from './types';

export const FIRST_RESPONSE_TIMEOUT = 15_000;
export const TOTAL_TIMEOUT = 45_000;
const RELAY_URL = '/api/chat';

export interface StreamHandlers {
  onChunk: (text: string) => void;
  onDone: () => void;
}

export class RetryableError extends Error {}
export class FatalError extends Error {}

/**
 * 发起一次流式请求。Promise 在流结束或出错时 resolve/reject；chunk 通过 onChunk 逐段回调。
 */
export function chat(payload: ChatRequest, handlers: StreamHandlers): Promise<void> {
  const controller = new AbortController();
  let firstChunkSeen = false;
  let totalTimer: ReturnType<typeof setTimeout>;
  let firstTimer: ReturnType<typeof setTimeout>;

  return new Promise((resolve, reject) => {
    totalTimer = setTimeout(() => {
      controller.abort();
      reject(new RetryableError('接口总超时'));
    }, TOTAL_TIMEOUT);

    firstTimer = setTimeout(() => {
      if (!firstChunkSeen) {
        controller.abort();
        reject(new RetryableError('首次响应超时'));
      }
    }, FIRST_RESPONSE_TIMEOUT);

    fetch(RELAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then(async (resp) => {
        if (!resp.ok) {
          clearTimeout(totalTimer);
          clearTimeout(firstTimer);
          if (resp.status === 429 || resp.status >= 500) {
            reject(new RetryableError(`上游 ${resp.status}`));
          } else {
            reject(new FatalError(`请求失败 ${resp.status}`));
          }
          return;
        }
        const reader = resp.body?.getReader();
        if (!reader) {
          clearTimeout(totalTimer);
          clearTimeout(firstTimer);
          reject(new RetryableError('无响应流'));
          return;
        }
        const decoder = new TextDecoder();
        let buffer = '';
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const data = line.slice(5).trim();
              if (data === '[DONE]') continue;
              if (!data) continue;
              let text = '';
              try {
                const json = JSON.parse(data);
                text = json?.choices?.[0]?.delta?.content ?? '';
              } catch {
                continue; // 忽略无法解析的 chunk（保持容错）
              }
              if (text) {
                if (!firstChunkSeen) {
                  firstChunkSeen = true;
                  clearTimeout(firstTimer); // 首响达标，撤销首响计时
                }
                handlers.onChunk(text);
              }
            }
          }
          clearTimeout(totalTimer);
          clearTimeout(firstTimer);
          handlers.onDone();
          resolve();
        } catch (err) {
          clearTimeout(totalTimer);
          clearTimeout(firstTimer);
          if (firstChunkSeen) {
            // 流中途断开：已上屏内容保留，交给上层判定错误态
            reject(new RetryableError('流中断'));
          } else {
            reject(new RetryableError('读取失败'));
          }
        }
      })
      .catch((err) => {
        clearTimeout(totalTimer);
        clearTimeout(firstTimer);
        if (err instanceof RetryableError || err instanceof FatalError) {
          reject(err);
        } else {
          reject(new RetryableError('网络错误'));
        }
      });
  });
}
