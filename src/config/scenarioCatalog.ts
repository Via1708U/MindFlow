/**
 * 场景目录（T2）。用户确认的 4 个场景清单（proposal Q3 / design §5）。
 * MVP 仅"学业压力"可用，其余可见但不可用（O1）。
 */
export interface Scenario {
  id: string;
  title: string;
  description: string;
  available: boolean;
  placeholderText?: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'academic-stress',
    title: '学业压力',
    description: '备考、论文、汇报、面试前的紧张',
    available: true,
  },
  {
    id: 'relationships',
    title: '人际关系',
    description: '与家人、朋友、同学之间的相处困扰',
    available: false,
    placeholderText: '即将开放',
  },
  {
    id: 'rumination',
    title: '反复反刍',
    description: '一件事在脑子里反复想、停不下来',
    available: false,
    placeholderText: '即将开放',
  },
  {
    id: 'procrastination',
    title: '任务拖延',
    description: '知道要做却迟迟动不了',
    available: false,
    placeholderText: '即将开放',
  },
];

/** 按 id 取场景；不存在返回 undefined。 */
export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

/** 该场景是否可用于对话（仅 available=true 且存在时）。 */
export function isScenarioAvailable(id: string): boolean {
  return getScenario(id)?.available === true;
}
