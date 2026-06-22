import * as fs from 'fs/promises';
import * as path from 'path';
import {deepseek} from './client';
import {registryTools} from './tools';
import {MemoryManager, MemoryMessage} from './memory';

const toolMap = new Map(registryTools.map(t => [t.function.name, t]));
// 使用绝对路径，确保无论在哪个目录执行，都写入同一个文件
const RULES_FILE = path.resolve(import.meta.dir, '.', 'learned_rules.txt');
console.log('RULES_FILE:', RULES_FILE)
/**
 * 核心执行引擎
 */
async function runProductionAgent(userGoal: string) {
    console.log(`🚀 工业级 Hermes Agent 引擎启动！`);
    console.log(`🎯 目标任务: "${userGoal}"\n` + `─`.repeat(60));

    const apiTools = registryTools.map(t => ({type: t.type, function: t.function}));

    // 1. 从本地文件系统读取过去生命周期进化出的规则
    let learnedRules = '';
    try {
        learnedRules = await fs.readFile(RULES_FILE, 'utf-8');
    } catch (e) {
        // 文件不存在则自动初始化一个空的
        await fs.writeFile(RULES_FILE, '', 'utf-8');
    }

    // 2. 动态构建系统提示词，注入进化基因
    const baseSystemPrompt = `你是一个严格根据工具返回数据回答问题的 AI 助手。如果需要实时数据，必须调用工具，绝不允许凭空捏造。`;
    const systemPromptWithEvolution = `
${baseSystemPrompt}

【你从过去失败/成功中自主进化出的核心行为准则（必须严格遵守）】:
${learnedRules.trim() || '- 暂无历史经验，请在本次任务中保持谨慎并努力摸索。'}
  `;

    // 3. 初始化带有熔断能力的短期记忆管理器
    const memory = new MemoryManager(systemPromptWithEvolution, userGoal);

    // 4. 初始化全量审计链（用于给最后的 Hermes 教练反思模型提供完整的上帝视角）
    const fullTrajectory: MemoryMessage[] = [];

    let currentStep = 0;
    const maxSteps = 6;

    while (currentStep < maxSteps) {
        currentStep++;
        console.log(`\n🤖 【第 ${currentStep} 步推理循环】`);

        const activeMessages = memory.getMessagesForLLM();

        // 呼叫 DeepSeek 大脑
        const response = await deepseek.chat.completions.create({
            model: process.env.DEEPSEEK_API_MODEL,
            messages: activeMessages as any,
            tools: apiTools,
            tool_choice: 'auto',
            temperature: 0.0, // 封锁脑洞，追求绝对的工程稳定性
        });

        const choice = response.choices[0];
        const assistantMessage = choice.message as MemoryMessage;

        // 5. 检查是否触发工具调用
        if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
            const currentBlock: MemoryMessage[] = [assistantMessage];
            fullTrajectory.push(assistantMessage);

            for (const toolCall of assistantMessage.tool_calls) {
                // 🌟 核心类型安全断言：强行收窄联合类型，绕过官方 SDK 类型不合规的编译阻碍
                const validToolCall = toolCall as {
                    id: string;
                    type: string;
                    function: { name: string; arguments: string };
                };
                if (!validToolCall.function) continue;

                const toolName = validToolCall.function.name;
                const toolArgs = JSON.parse(validToolCall.function.arguments);

                const tool = toolMap.get(toolName);
                if (tool) {
                    const resultText = await tool.execute(toolArgs);
                    console.log(`👁️  工具 [${toolName}] 返回: ${resultText}`);

                    const toolResponse: MemoryMessage = {
                        role: 'tool',
                        tool_call_id: toolCall.id,
                        name: toolName,
                        content: resultText
                    };

                    currentBlock.push(toolResponse);
                    fullTrajectory.push(toolResponse);
                }
            }

            // 将这一轮完整的业务交互块提交给记忆管理器
            await memory.appendBlock(currentBlock);
            continue;
        }

        // 6. 达成最终答案
        if (assistantMessage.content) {
            console.log(`\n🎯 【最终确定答案】:\n✨ ${assistantMessage.content} ✨`);
            fullTrajectory.push(assistantMessage);

            // 🌟 任务成功，功成身退。在退出前，触发 Hermes 终极进化环
            await reflectAndEvolve(userGoal, fullTrajectory);
            return;
        }
    }

    console.log(`\n❌ Agent 达到步数熔断上限仍未完成任务。`);
    await reflectAndEvolve(userGoal, fullTrajectory);
}

/**
 * 🌟 Hermes 核心自演化/自我反思机制
 */
async function reflectAndEvolve(userGoal: string, trajectory: MemoryMessage[]) {
    console.log(`\n🔮 [Hermes 进化环启动] 正在复盘本次任务，提炼跨生命周期行为经验...`);

    const evolutionPrompt = `
    你是一个严厉的 AI Agent 架构教练。请审查以下 Agent 解决用户任务的完整历史执行轨迹（Trajectory）。
    
    【用户目标】: "${userGoal}"
    
    【完整执行轨迹】:
    ${JSON.stringify(trajectory, null, 2)}
    
    请你一针见血地指出：
    1. Agent 在哪一步走了弯路、效率低下、或者展现出了不够完美的逻辑？
    2. 为了让后续批次的 Agent 遇到类似任务时更聪明、更精确、绝不犯错，应该在 System Prompt 中追加一条什么具体的“硬性规则（Rule）”？
    
    【输出规范】:
    必须直接输出你提炼出的“硬性行为准则”，不要超过 80 字。
    必须是严厉的命令式语气（例如：“禁止在未获取XX数据前使用计算器工具”）。
    绝对不要包含任何前缀、后缀、序号或解释文字。
  `;

    try {
        const response = await deepseek.chat.completions.create({
            model: process.env.DEEPSEEK_API_MODEL,
            messages: [{role: 'user', content: evolutionPrompt}],
            temperature: 0.2, // 保持适度敏锐
        });

        const newRule = response.choices[0].message.content?.trim();
        if (newRule && !newRule.includes('错误') && newRule.length > 5) {
            console.log(`💡 本次生命周期提炼出新演化规则: "${newRule}"`);
            // 将经验以追加的形式持久化到本地“基因库”中
            await fs.appendFile(RULES_FILE, `${newRule}\n`, 'utf-8');
            console.log(`✅ 经验已镌刻至 learned_rules.txt。Agent 完成了一次跨生命周期的自主演化。`);
        }
    } catch (err) {
        console.error('⚠️ [Hermes 进化环] 复盘过程中遇到内部异常:', err);
    }
}

// 🎬 启动任务
runProductionAgent("帮我查一下现在黄金一克多少钱，如果我想买 15.5 克，一共需要准备多少人民币？");
