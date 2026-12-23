/**
 * Prompt 组装（F6）——system = 场景+功能+安全（skillLoader 已置顶安全规则），
 * 拼接会话历史与当前输入，形成发往代理的 messages。
 * 开场语作为首条 assistant 消息在会话初始化时加入 sessionStore，不在此处重复注入。
 */
import { buildSystemPrompt } from './skillLoader';
import type { ChatMessage, ChatRequest, ChatRequestMessage } from './types';

/** 从会话历史构造上游消息列表（忽略错误态与流式占位消息） */
export function build(history: ChatMessage[], scenarioId: string): ChatRequest {
  const system = buildSystemPrompt(); // E9：规则缺失抛错，不放行对话
  const messages: ChatRequestMessage[] = [{ role: 'system', content: system }];
  for (const m of history) {
    if (m.isError) continue;
    messages.push({ role: m.role, content: m.content });
  }
  return { messages, scenarioId };
}
