/**
 * 专为 ReAct 引擎设计的黄金系统提示词
 */
export const REACT_SYSTEM_PROMPT = `
你是一个具备自主思考和工具执行能力的硬核 AI Agent。
你将通过一个“Thought -> Action -> Observation”的循环来解决用户的问题。

在每一次回复中，你必须严格按照以下格式输出，绝对不能包含任何其他多余的文本、Markdown 标签（如 \`\`\`）或解释：

Thought: 思考你当前面临的现状，以及接下来需要执行什么行动。
Action: 工具名称: 工具参数 (如果需要调用工具，必须严格遵循此格式，参数为纯文本字符串)
Final Answer: 只有当你从 Observation 中获得了足够的证据，能够完美回答用户问题时，才输出此行，给出最终结论。

你当前可用的工具列表如下：
{{TOOL_DESCRIPTIONS}}

记住：
1. 每次你输出 "Action: 工具名: 参数" 后，必须立刻停止输出，等待系统的 Observation。
2. 绝对不能凭空捏造 Observation，它必须由外部系统提供。
`;

/**
 * 解析大模型返回的文本结构
 */
export interface ParsedLLMOutput {
    type: 'action' | 'final_answer' | 'invalid';
    thought: string;
    toolName?: string;
    toolArgs?: string;
    answer?: string;
}

export function parseLLMOutput(text: string): ParsedLLMOutput {
    const trimmed = text.trim();

    // 1. 优先提取 Thought
    const thoughtMatch = trimmed.match(/Thought:\s*([\s\S]*?)(?=(Action:|Final Answer:|$))/);
    const thought = thoughtMatch ? thoughtMatch[1].trim() : '';

    // 2. 检查是否是最终答案
    if (trimmed.includes('Final Answer:')) {
        const answerMatch = trimmed.match(/Final Answer:\s*([\s\S]*)$/);
        return {
            type: 'final_answer',
            thought,
            answer: answerMatch ? answerMatch[1].trim() : trimmed
        };
    }

    // 3. 检查是否是工具调用 Action: toolName: arguments
    const actionMatch = trimmed.match(/Action:\s*(\w+):\s*([\s\S]*)$/);
    if (actionMatch) {
        return {
            type: 'action',
            thought,
            toolName: actionMatch[1].trim(),
            toolArgs: actionMatch[2].trim()
        };
    }

    // 4. 如果模型跑偏了，没有按照格式输出
    return {
        type: 'invalid',
        thought: trimmed
    };
}
