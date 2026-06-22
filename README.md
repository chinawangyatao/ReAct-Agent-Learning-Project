# StateSchema — Native Tool Calling Agent

基于 **OpenAI Function Calling（原生工具调用）** 模式的 AI Agent 学习项目，使用 DeepSeek API 驱动，让大模型通过官方协议自主决策调用工具，完成复杂的多步骤任务。

## 项目简介

本项目实现了两种 Agent 范式的对比学习：

| 范式 | 说明 |
|------|------|
| **手写 ReAct**（`parser.ts`） | 手动设计 `Thought → Action → Observation` 格式，通过正则解析模型文本输出驱动工具调用 |
| **原生 Tool Calling**（`index.ts`） | 使用 OpenAI 官方 `tools` 参数，模型直接输出结构化 JSON，由框架原生调度工具 |

当前主入口 `index.ts` 使用**原生 Tool Calling** 模式，是更接近生产级的实现方式。

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| [Bun](https://bun.sh) | latest | 运行时 & 包管理器（强制使用） |
| TypeScript | ^6.0.3 | 类型安全 |
| openai SDK | ^6.44.0 | 调用 DeepSeek API |
| @types/node | ^26.0.0 | Node.js 类型定义 |

## 项目结构

```
src/
├── index.ts    # 主入口：原生 Tool Calling Agent 核心循环
├── client.ts   # DeepSeek API 客户端初始化 & 环境变量校验
├── tools.ts    # 工具注册表（符合 OpenAI function schema 标准）
├── parser.ts   # 【对比学习】手写 ReAct 解析器 & 系统提示词
└── types.ts    # 类型定义（AgentMessage、ToolDefinition 等）
```

## 快速开始

### 1. 安装依赖

> 本项目强制使用 **bun** 作为包管理器，使用 npm / yarn 会直接报错退出。

```bash
bun install
```

### 2. 配置环境变量

在项目根目录创建 `.env` 文件：

```env
DEEPSEEK_API_KEY=your_api_key_here
DEEPSEEK_API_BASE_URL=https://api.deepseek.com
DEEPSEEK_API_MODEL=deepseek-chat
```

### 3. 运行

```bash
bun run dev
```

## 内置工具

工具定义遵循 **OpenAI Function Calling Schema** 标准，可直接传入 `tools` 参数：

| 工具名 | 参数 | 描述 |
|--------|------|------|
| `webSearch` | `{ query: string }` | 模拟联网搜索，获取实时信息（金价、天气等） |
| `calculate` | `{ expression: string }` | 执行数学表达式计算，如 `"15.5 * 565"` |

## 原生 Tool Calling 工作流程

```
用户提问
   │
   ▼
模型推理 → 输出结构化 tool_calls JSON
   │
   ▼
Agent 解析 tool_calls，执行对应工具
   │
   ▼
以 role: 'tool' 将结果回喂给模型
   │
   └──→ 循环直到模型输出纯文本最终答案
```

**与手写 ReAct 的核心区别：**
- 无需设计特殊格式的 System Prompt
- 无需手写正则解析器
- 工具参数为强类型 JSON，不易出错
- 支持模型在单次响应中并发调用多个工具

## 可用脚本

```bash
bun run dev    # 启动运行
bun run build  # 使用 tsc 编译到 dist/ 目录
```
