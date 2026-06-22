import {getToolDescriptions, registryTools} from "./tools";
import {parseLLMOutput, REACT_SYSTEM_PROMPT} from "./parser";
import {AgentMessage} from "./types";
import {deepseek} from "./client";

console.log('Happy developing ✨')
const toolMap = new Map(registryTools.map(t=>[t.name,t]));
async function runAgent(userGoal:string){
    console.log(`🚀 Agent 引擎启动！目标任务: "${userGoal}"\n` + `─`.repeat(50));

// 1. 初始化动态 Prompt：把当前工具箱的真实描述注入到系统提示词中
    const systemPrompt = REACT_SYSTEM_PROMPT.replace('{{TOOL_DESCRIPTIONS}}', getToolDescriptions());

    // 2. 初始化核心记忆栈 (Context Window Management)
    const memory: AgentMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userGoal }
    ];

    const maxSteps = 6; // 生产安全网：防止陷入高昂 Token 消耗的无限死循环
    let currentStep = 0;

    while (currentStep < maxSteps) {
        currentStep++;
        console.log(`\n🤖 【第 ${currentStep} 步思维循环】`);

        // 将我们自定义的 memory 结构转换为 DeepSeek/OpenAI 兼容的通用格式
        // 注意：我们将自定义的 'observation' 转换为 'user' 角色，并带上特定前缀，强迫模型识别
        const apiMessages = memory.map(msg => ({
            role: msg.role === 'observation' ? 'user' : (msg.role as 'system' | 'user' | 'assistant'),
            content: msg.role === 'observation' ? `Observation: ${msg.content}` : msg.content
        }));

        // 3. 呼叫大模型大脑进行推理（必须调低 Temperature 以保证严格遵守格式）
        const completion = await deepseek.chat.completions.create({
            model: process.env.DEEPSEEK_API_MODEL, // 对应 DeepSeek 的标准通用 API 节点
            messages: apiMessages,
            temperature: 0.1,
        });

        const llmText = completion.choices[0].message.content || '';

        // 4. 将模型的思考过程记录到记忆中
        memory.push({ role: 'assistant', content: llmText });

        // 5. 动用手术刀 Parser 解析文本
        const parsed = parseLLMOutput(llmText);

        // 打印当前的思考（Thought）
        if (parsed.thought) {
            console.log(`💡 思维过程:\n   ${parsed.thought.replace(/\n/g, '\n   ')}`);
        }

        // 状态分流处理
        if (parsed.type === 'final_answer') {
            console.log(`\n🎯 【最终答案】:\n✨ ${parsed.answer} ✨`);
            console.log(`\n✅ 任务圆满完成，共耗时 ${currentStep} 步循环。`);
            return;
        }

        if (parsed.type === 'action' && parsed.toolName) {
            const tool = toolMap.get(parsed.toolName);

            if (tool) {
                // 6. 核心动作执行：执行真实世界的 TypeScript 代码
                try {
                    const observationResult = await tool.execute(parsed.toolArgs || '');
                    console.log(`👁️ 系统观察到:\n   ${observationResult}`);

                    // 将观察结果丢进记忆栈，供下一次循环推理使用
                    memory.push({ role: 'observation', content: observationResult, name: tool.name });
                } catch (err: any) {
                    const errorMsg = `执行工具时发生内部崩溃: ${err.message}`;
                    memory.push({ role: 'observation', content: errorMsg, name: tool.name });
                }
            } else {
                // 模型产生了幻觉，调用了不存在的工具
                const hallucinationMsg = `错误: 你尝试调用的工具 "${parsed.toolName}" 不存在，请重新选择可用工具。`;
                console.log(`⚠️  模型产生幻觉: 尝试调用不存在的工具 [${parsed.toolName}]`);
                memory.push({ role: 'observation', content: hallucinationMsg });
            }
        }

        if (parsed.type === 'invalid') {
            // 容错机制：如果模型没有严格遵守 Thought/Action 格式，给它打个补丁提醒它
            const warningMsg = `系统提示: 请注意！你刚才的输出未严格遵循格式要求。请必须以 'Thought:' 开头，紧接着输出 'Action: 工具名: 参数' 或 'Final Answer: 答案'。`;
            console.log(`⚠️  模型输出格式跑偏，正在发送修正指令...`);
            memory.push({ role: 'observation', content: warningMsg });
        }
    }

    console.log(`\n❌ 抱歉，Agent 在跑完最大步数 (${maxSteps} 步) 后仍未得出最终答案，已自动安全熔断。`);
}



const testGoal = "帮我查一下现在黄金一克多少钱，如果我想买 15.5 克，一共需要准备多少人民币？";
runAgent(testGoal);
