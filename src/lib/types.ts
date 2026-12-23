/** 对话相关共享类型（design §5） */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  isError?: boolean;   // 错误态占位（E8）
  streaming?: boolean; // 流式输出中
}

export interface ChatRequestMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  messages: ChatRequestMessage[];
  scenarioId: string;
}
