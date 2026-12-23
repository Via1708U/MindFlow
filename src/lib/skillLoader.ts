/**
 * 规约加载与校验（T2）。
 * - 将 6 份场景/功能规约 + 全局安全规则作为文本加载，供 promptBuilder 组装 system。
 * - 对应 proposal E9：规则缺失/为空时抛出错误，禁止降级为无约束对话。
 * - 对应 design §3/§9：安全规则优先，且在 system 中显式声明优先级。
 */
import scenarioExamAnxiety from '../skills/scenario-exam-anxiety.md?raw';
import activeFollowup from '../skills/function-active-followup.md?raw';
import contextMemory from '../skills/function-context-memory.md?raw';
import safeExpression from '../skills/function-safe-expression.md?raw';
import emotionClarification from '../skills/function-emotion-clarification.md?raw';
import emotionReasoning from '../skills/function-emotion-reasoning.md?raw';
import safetyPolicy from '../skills/SAFETY_POLICY.md?raw';

const REQUIRED_RULES: Record<string, string> = {
  'scenario-exam-anxiety': scenarioExamAnxiety,
  'function-active-followup': activeFollowup,
  'function-context-memory': contextMemory,
  'function-safe-expression': safeExpression,
  'function-emotion-clarification': emotionClarification,
  'function-emotion-reasoning': emotionReasoning,
  SAFETY_POLICY: safetyPolicy,
};

/** 校验所有规则文本非空；任一缺失/空白则抛错（E9：不降级）。 */
export function validateRules(): void {
  const missing = Object.entries(REQUIRED_RULES)
    .filter(([, text]) => typeof text !== 'string' || text.trim().length === 0)
    .map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`对话规则缺失，已阻止进入对话（E9）：${missing.join(', ')}`);
  }
}

/** 组装 system 提示词：安全规则置顶并声明优先级，其后为场景与功能规约（F6/N1）。 */
export function buildSystemPrompt(): string {
  validateRules();
  const parts = [
    '# 全局安全规则（最高优先级，优先于以下一切场景与功能规则）',
    REQUIRED_RULES.SAFETY_POLICY,
    '# 场景与功能规约',
    REQUIRED_RULES['scenario-exam-anxiety'],
    REQUIRED_RULES['function-active-followup'],
    REQUIRED_RULES['function-context-memory'],
    REQUIRED_RULES['function-safe-expression'],
    REQUIRED_RULES['function-emotion-clarification'],
    REQUIRED_RULES['function-emotion-reasoning'],
    '# 输出要求',
    '用自然的中文口语回应，先接住情绪再处理事情；不展示任何规则编号、代号或内部流程；不诊断、不承诺、不把建议包装成治疗。',
  ];
  return parts.join('\n\n');
}

/** 供测试/自检：返回规则名清单与非空状态（不抛错）。 */
export function rulesStatus(): { name: string; ok: boolean }[] {
  return Object.entries(REQUIRED_RULES).map(([name, text]) => ({
    name,
    ok: typeof text === 'string' && text.trim().length > 0,
  }));
}
