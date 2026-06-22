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
    execute: (args: any) => Promise<string>; // 接收解析后的 JSON 对象
}

export const registryTools: NativeToolDefinition[] = [
    {
        type: 'function',
        function: {
            name: 'webSearch',
            description: '通过关键词搜索互联网获取最新实时信息。当需要回答当前或最新的天气、金价、新闻等时，必须首先调用此工具。',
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
            if (args.query.includes('金价') || args.query.includes('黄金')) {
                return `2026年6月当前最新黄金价格为每克 565 元人民币。`;
            }
            return `未找到充足实时信息。`;
        }
    },
    {
        type: 'function',
        function: {
            name: 'calculate',
            description: '进行数学表达式计算。',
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
            const cleanExpr = args.expression.replace(/[^0-9+\-*/().\s]/g, '');
            const result = Function(`"use strict"; return (${cleanExpr})`)();
            return `计算结果: ${result}`;
        }
    }
];
