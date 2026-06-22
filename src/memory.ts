import {deepseek} from './client';

export interface MemoryMessage {
    role: 'system' | 'user' | 'assistant' | 'tool';
    content: string;
    tool_call_id?: string;
    name?: string;
    tool_calls?: any[];
}

export class MemoryManager {
    private systemPrompt: MemoryMessage;
    private userGoal: MemoryMessage;
    private summary: string = '';

    // 滑动窗口：存放最近几次完备的“模型请求+工具返回”事务块
    private activeBlocks: MemoryMessage[][] = [];

    // 触发压缩的字符阈值。为了方便测试观察，这里设为 800 字（生产环境通常设为 4000+）
    private maxCharLimit = 800;

    constructor(systemPrompt: string, userGoal: string) {
        this.systemPrompt = {role: 'system', content: systemPrompt};
        this.userGoal = {role: 'user', content: userGoal};
    }

    /**
     * 追加完备的事务块，并做容量审计
     */
    public async appendBlock(block: MemoryMessage[]) {
        this.activeBlocks.push(block);

        if (this.calculateCurrentLength() > this.maxCharLimit) {
            await this.compressOldestBlock();
        }
    }

    /**
     * 组装完整的、合规的上下文发送给大模型
     */
    public getMessagesForLLM(): MemoryMessage[] {
        const messages: MemoryMessage[] = [this.systemPrompt];

        if (this.summary) {
            messages.push({
                role: 'system',
                content: `【历史步骤备忘录（由于上下文过长，系统已为你自动压缩之前步骤）】:\n${this.summary}`
            });
        }

        messages.push(this.userGoal);

        for (const block of this.activeBlocks) {
            messages.push(...block);
        }

        return messages;
    }

    /**
     * 计算字符体积
     */
    private calculateCurrentLength(): number {
        const allMsgs = this.getMessagesForLLM();
        return allMsgs.reduce((acc, msg) => {
            const textLen = msg.content ? msg.content.length : 0;
            const toolLen = msg.tool_calls ? JSON.stringify(msg.tool_calls).length : 0;
            return acc + textLen + toolLen;
        }, 0);
    }

    /**
     * 熔断机制：调用大模型将最老的事务块变成纯文本备忘录
     */
    private async compressOldestBlock() {
        const oldestBlock = this.activeBlocks.shift();
        if (!oldestBlock) return;

        console.log(`\n📦 [记忆管理器] 触发滑动窗口熔断。正在将最老一条事务记录提炼压缩...`);

        const compressPrompt = `
      你是一个智能体记忆压缩器。请将下面这段 Agent 执行工具的原始历史记录，压缩为一段精炼的进展事实备忘。
      你只需要保留核心的“已知事实”和“已得出的数据结果”，抛弃所有的原始 JSON。
      
      【待压缩的历史记录】:
      ${JSON.stringify(oldestBlock, null, 2)}
      
      【当前已有摘要】:
      ${this.summary || '暂无'}
      
      请直接输出更新合并后的纯文本备忘录，不要带任何 Markdown 标签：
    `;

        try {
            const response = await deepseek.chat.completions.create({
                model: process.env.DEEPSEEK_API_MODEL,
                messages: [{role: 'user', content: compressPrompt}],
                temperature: 0.0,
            });

            this.summary = response.choices[0].message.content || '';
            console.log(`✨ [记忆管理器] 压缩成功！当前持久化知识库体积: ${this.summary.length} 字。`);
        } catch (err) {
            console.error(`⚠️ [记忆管理器] 压缩失败，回滚记忆:`, err);
            this.activeBlocks.unshift(oldestBlock);
        }
    }
}
