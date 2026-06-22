import { ToolDefinition } from './types';

export const registryTools: ToolDefinition[] = [
    {
        name: 'webSearch',
        description: '通过关键词搜索互联网获取最新实时信息。参数为纯文本关键词。',
        execute: async (query: string) => {
            console.log(`📡 [系统调用] 正在帮 Agent 联网搜索: "${query}"...`);
            // 模拟 2026 年的真实网络返回
            const q = query.trim();
            if (q.includes('金价') || q.includes('黄金')) {
                return `[实时搜索结果]: 2026年6月当前最新黄金价格为每克 565 元人民币。`;
            }
            if (q.includes('天气')) {
                return `[实时搜索结果]: 北京今日晴转多云，气温 24°C ~ 34°C，空气质量优。`;
            }
            return `[实时搜索结果]: 未找到关于 "${q}" 的充足实时信息。`;
        }
    },
    {
        name: 'calculate',
        description: '进行数学表达式计算。参数为纯数学表达式字符串，如 "15 * 565"。',
        execute: async (expr: string) => {
            console.log(`🧮 [系统调用] 正在帮 Agent 运行计算器: "${expr}"...`);
            try {
                // 移除非法字符，防止基础的恶意注入
                const cleanExpr = expr.replace(/[^0-9+\-*/().\s]/g, '');
                // 使用 Function 代替 eval，在沙箱环境中执行简单计算
                const result = Function(`"use strict"; return (${cleanExpr})`)();
                return `[计算结果]: ${result}`;
            } catch (e) {
                return `[计算错误]: 无法计算表达式 "${expr}"，请检查语法。`;
            }
        }
    }
];

/**
 * 格式化所有工具的描述，方便直接注入到 System Prompt 中
 */
export function getToolDescriptions(): string {
    return registryTools.map(t => `- ${t.name}: ${t.description}`).join('\n');
}
