/**
 * 输入校验与安全兜底（纯函数，无外部依赖）。
 * 从 chatController 拆出，便于独立验证与复用（E6/E7/E12）。
 */

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_RETRIES = 1;

/** 校验输入，返回错误提示或 null（E6/E7） */
export function validate(text: string): string | null {
  if (!text.trim()) return '请输入你想说的话';
  if (text.length > MAX_MESSAGE_LENGTH) return `消息不能超过 ${MAX_MESSAGE_LENGTH} 字符`;
  return null;
}

/** 危机信号关键词兜底（与 SAFETY_POLICY 一致的保守集合） */
const CRISIS_KEYWORDS = ['自伤', '自杀', '不想活', '活不下去', '撑不下去', '伤害自己', '结束生命', '了结'];

export function isCrisis(text: string): boolean {
  return CRISIS_KEYWORDS.some((k) => text.includes(k));
}

/** 剥离 emoji（代理转发层无法保证模型遵守，前端兜底，E12） */
export function stripEmoji(text: string): string {
  return text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu,
    '',
  );
}
