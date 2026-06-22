import {deepseek} from './client';
import {registryTools} from './tools';

const toolMap = new Map(registryTools.map(t => [t.function.name, t]));

async function runNativeAgent(userGoal: string) {
    console.log(`🚀 生产级 Native Agent 启动！目标: "${userGoal}"\n` + `─`.repeat(50));

    // 格式化给 API 用的 tools 声明数组
    const apiTools = registryTools.map(t => ({
        type: t.type,
        function: t.function
    }));

    // 此时 System Prompt 变得极其简单，因为不需要教它 ReAct 语法了，模型原生自带！
    const messages: any[] = [
        {
            role: 'system',
            content: '你是一个严格根据工具返回数据回答问题的 AI 助手。如果需要实时数据，必须调用工具，绝不允许凭空捏造。'
        },
        {role: 'user', content: userGoal}
    ];

    let currentStep = 0;
    const maxSteps = 5;

    while (currentStep < maxSteps) {
        currentStep++;
        console.log(`\n🤖 【第 ${currentStep} 步核心调度】`);

        // 呼叫 DeepSeek，把我们的工具箱作为参数直接传进去
        const response = await deepseek.chat.completions.create({
            model: process.env.DEEPSEEK_API_MODEL,
            messages: messages,
            tools: apiTools, // 👈 关键：塞入官方工具箱
            tool_choice: 'auto',
            temperature: 0.0, // 👈 降到 0，彻底封杀脑洞
        });

        const choice = response.choices[0];
        const message = choice.message;

        // 将模型的这次回复（可能包含 tool_calls）存入上下文
        messages.push(message);

        // 检查大模型是否提出了“工具调用”申请
        if (message.tool_calls && message.tool_calls.length > 0) {
            // 可能会有多个并发工具调用，我们迭代处理
            for (const toolCall of message.tool_calls) {
                const validToolCall = toolCall as {
                    id: string;
                    type: string;
                    function: {
                        name: string;
                        arguments: string;
                    };
                };
                // 保盾机制：防止运行时真的出现没有 function 的异常数据
                if (!validToolCall.function) {
                    continue;
                }

                // 🚀 此时 TS 绝对不会再报任何错误了！
                const toolName = validToolCall.function.name;
                const toolArgs = JSON.parse(validToolCall.function.arguments);

                const tool = toolMap.get(toolName);
                if (tool) {
                    // 执行真实 TS 代码
                    const resultText = await tool.execute(toolArgs);
                    console.log(`👁️  工具 [${toolName}] 返回: ${resultText}`);

                    // 核心：必须使用 role: 'tool' 回喂给大模型，并带上 tool_call_id
                    messages.push({
                        role: 'tool',
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: resultText
                    });
                }
            }
            // 执行完工具后，继续下一次 while 循环，让大模型看一眼工具结果继续推理
            continue;
        }

        // 如果模型没有申请调用工具，说明它已经得出最终答案了
        if (message.content) {
            console.log(`\n🎯 【最终确定答案】:\n✨ ${message.content} ✨`);
            return;
        }
    }
}

runNativeAgent("帮我查一下现在黄金一克多少钱，如果我想买 15.5 克，一共需要准备多少人民币？");
