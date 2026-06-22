# StateSchema — ReAct Agent 学习项目

一个基于 **ReAct（Reasoning + Acting）** 模式的 AI Agent 实现，使用 DeepSeek API 驱动，通过「思考 → 行动 → 观察」循环自主完成用户任务。

## 如何学习？

看分支，有分支进度

## 项目简介

ReAct 是一种让大模型具备「工具调用」能力的经典 Agent 范式。本项目手动实现了完整的 ReAct 循环引擎，包含：

- **状态机管理**：维护对话记忆栈，支持多轮推理
- **工具注册系统**：可扩展的工具定义接口
- **LLM 输出解析器**：精确解析模型的 `Thought / Action / Final Answer` 结构
- **容错与安全熔断**：格式纠错提示 + 最大步数限制

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| [Bun](https://bun.sh) | latest | 运行时 & 包管理器 |
| TypeScript | ^6.0.3 | 类型安全 |
| openai SDK | ^6.44.0 | 调用 DeepSeek API |
| @types/node | ^26.0.0 | Node.js 类型定义 |

## 项目结构

```
src/
├── index.ts      # 主入口，ReAct 循环引擎核心逻辑
├── client.ts     # DeepSeek API 客户端初始化
├── parser.ts     # LLM 输出解析器 & 系统提示词
├── tools.ts      # 工具注册表（webSearch、calculate）
└── types.ts      # 类型定义（AgentMessage、ToolDefinition 等）
```

## 快速开始

### 1. 安装依赖

> 本项目强制使用 **bun** 作为包管理器，使用 npm / yarn 会报错。

```bash
bun install
```

### 2. 配置环境变量

在项目根目录创建 `.env` 文件，填入以下内容：

```env
DEEPSEEK_API_KEY=your_api_key_here
DEEPSEEK_API_BASE_URL=https://api.deepseek.com
DEEPSEEK_API_MODEL=deepseek-chat
```

### 3. 运行项目

```bash
bun run dev
```

## 内置工具

| 工具名 | 描述 |
|--------|------|
| `webSearch` | 模拟联网搜索，获取实时信息（金价、天气等） |
| `calculate` | 执行数学表达式计算，如 `15 * 565` |

## ReAct 工作流程

```
用户提问
   │
   ▼
[Thought] 模型分析现状，决定下一步
   │
   ▼
[Action]  调用工具（webSearch / calculate）
   │
   ▼
[Observation] 工具返回执行结果
   │
   └──→ 循环直到输出 [Final Answer]
```

## 可用脚本

```bash
bun run dev    # 启动开发模式运行
bun run build  # 使用 tsc 编译到 dist/ 目录
```
