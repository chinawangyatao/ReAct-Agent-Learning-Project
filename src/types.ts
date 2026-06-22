/**
 * 1. 统一的消息结构
 * 区分系统提示词、用户输入、Agent的思考、以及工具返回的观察结果
 */
export type MessageRole = 'system' | 'user' | 'assistant' | 'observation';

export interface AgentMessage {
    role: MessageRole;
    content: string;
    name?: string; // 如果是工具返回的 Observation，用 name 记录是哪个工具返回的
}

/**
 * 2. 工具的定义接口（Schema）
 * 生产级 Agent 需要严格限制工具的输入输出
 */
export interface ToolDefinition {
    name: string;
    description: string;
    // 使用一个简单的函数来执行业务逻辑，接收字符串参数，返回字符串结果
    execute: (args: string) => Promise<string>;
}

/**
 * 3. Agent 运行时的状态机上下文
 */
export interface AgentContext {
    maxSteps: number;
    currentStep: number;
    memory: AgentMessage[];
    tools: Map<string, ToolDefinition>;
}
