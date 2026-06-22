export interface NativeToolDefinition {
    type: 'function';
    function: {
        name: string;
        description: string;
        parameters: {
            type: 'object';
            properties: Record<string, any>;
            required: string[];
        };
    };
    execute: (args: any) => Promise<string>;
}

export const registryTools: NativeToolDefinition[] = [
    {
        type: 'function',
        function: {
            name: 'webSearch',
            description: '通过关键词搜索互联网获取最新实时信息。当需要回答当前或最新天气、金价、新闻等时，必须首先调用此工具。',
            parameters: {
                type: 'object',
                properties: {
                    query: { type: 'string', description: '搜索关键词，例如 "2026年最新金价"' }
                },
                required: ['query']
            }
        },
        execute: async (args: { query: string }) => {
            console.log(`📡 [系统调用] 联网搜索: "${args.query}"...`);
            const q = args.query;
            if (q.includes('金价') || q.includes('黄金')) {
                return `[实时搜索结果]: 2026年当前最新黄金价格为每克 565 元人民币。`;
            }
            if (q.includes('天气')) {
                return `[实时搜索结果]: 今日晴转多云，气温 24°C ~ 34°C，空气质量优。`;
            }
            return `[实时搜索结果]: 未找到关于 "${q}" 的充足实时信息。`;
        }
    },
    {
        type: 'function',
        function: {
            name: 'calculate',
            description: '进行纯数学表达式计算。参数必须是标准的数学表达式。',
            parameters: {
                type: 'object',
                properties: {
                    expression: { type: 'string', description: '数学表达式，例如 "15.5 * 565"' }
                },
                required: ['expression']
            }
        },
        execute: async (args: { expression: string }) => {
            console.log(`🧮 [系统调用] 运行计算器: "${args.expression}"...`);
            try {
                const cleanExpr = args.expression.replace(/[^0-9+\-*/().\s]/g, '');
                const result = Function(`"use strict"; return (${cleanExpr})`)();
                return `[计算结果]: ${result}`;
            } catch (e) {
                return `[计算错误]: 无法计算表达式 "${args.expression}"。`;
            }
        }
    }
];
