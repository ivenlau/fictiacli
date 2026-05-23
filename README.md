# Fictia

> AI Agent 驱动的全流程小说创作 CLI 框架

Fictia 是一个基于 AI Agent 的全流程小说创作系统。通过命令行与 11 个专业化 AI Agent 协作，按照精心设计的流水线，从零开始完成一部高质量小说的全部创作环节——从题材分析到最终定稿。

**Fictia 不是"一键生成小说"的工具。** 它是一个人机协作的创作系统：Agent 负责专业分析和文本生成，人类创作者负责审美判断和最终决策。

## 核心特性

- **11 个专业化 Agent** — 题材分析、架构设计、风格设计、艺术设计、叙事编织、世界观构建、人物设计、故事设计、章节写作、编辑审核、一致性校验
- **风格锚定** — style-guide.md 注入每个 Agent 的 System Prompt，确保全书风格统一
- **流水线编排** — 严格的阶段依赖，每个阶段产出需用户确认后才进入下一阶段
- **修改自动传播** — 修改上游阶段自动标记下游阶段需要重新处理
- **叙事编织系统** — 伏笔、支线、彩蛋的完整设计与执行追踪
- **系列小说支持** — 共享世界观和人物库，跨书籍引用
- **文件即真相** — 所有数据以 MD/YAML 文件存储，人类可读可编辑
- **多模型支持** — 不同 Agent 可配置不同的 LLM 模型

## 快速开始

### 环境要求

- Node.js >= 18

### 安装

```bash
git clone <repo-url> fictia
cd fictia
npm install
npm run build

# 将 fictia 命令注册到全局（只需执行一次）
npm link
```

### 配置 API Key

API Key 存放在用户目录 `~/.fictia/.env`（所有项目共享）：

```bash
# 创建配置目录
mkdir -p ~/.fictia

# 复制模板并填入你的 API Key
cp .env.example ~/.fictia/.env
# 编辑 ~/.fictia/.env，填入你的 API Key

# 或直接设置环境变量
export ZAI_API_KEY=你的智谱key
```

如需使用其他 Provider，设置对应的环境变量即可：

| Provider | 环境变量 | 说明 |
|----------|---------|------|
| Anthropic | `ANTHROPIC_API_KEY` | 默认 Provider |
| OpenAI | `OPENAI_API_KEY` | GPT-4o 等 |
| Google Gemini | `GEMINI_API_KEY` | |
| DeepSeek | `DEEPSEEK_API_KEY` | |
| Minimax | `MINIMAX_API_KEY` | 内置支持 |
| Minimax (国内) | `MINIMAX_CN_API_KEY` | 内置支持 |
| ZAI (智谱/GLM) | `ZAI_API_KEY` | 内置支持 |
| 火山引擎 (豆包) | `ARK_API_KEY` | 预置支持 |
| OpenRouter | `OPENROUTER_API_KEY` | |
| xAI | `XAI_API_KEY` | |
| Groq | `GROQ_API_KEY` | |
| Mistral | `MISTRAL_API_KEY` | |
| Xiaomi | `XIAOMI_API_KEY` | |

### 预置 Provider

Fictia 内置了 3 个国内 Provider 预置，配置了专用 Base URL，无需手动指定：

| 预置名 | Base URL | 环境变量 | 可用模型 |
|--------|----------|---------|---------|
| `minimax` | `https://api.minimax.chat/v1` | `MINIMAX_API_KEY` | MiniMax-M2.5, MiniMax-M2.7 |
| `zhipu` | `https://open.bigmodel.cn/api/coding/paas/v4` | `ZAI_API_KEY` | glm-4.7, glm-5, glm-5.1 |
| `volcengine` | `https://ark.cn-beijing.volces.com/api/v3` | `ARK_API_KEY` | doubao-seed-2-0-lite-260428, doubao-seed-2-0-mini-260428 |

```bash
# 查看所有预置
fictia config presets

# 使用预置 Provider
export MINIMAX_API_KEY=xxx
fictia config model chapter-writer minimax/MiniMax-M2.7

export ZAI_API_KEY=xxx
fictia config model chapter-writer zhipu/glm-5

export ARK_API_KEY=xxx
fictia config model chapter-writer volcengine/doubao-seed-2-0-lite-260428
```

也可以直接编辑 `~/.fictia/config.yaml`：

```yaml
agent_config:
  editor:
    provider: minimax
    model: MiniMax-M2.7
  chapter-writer:
    provider: zhipu
    model: glm-5
  story-designer:
    provider: volcengine
    model: doubao-seed-2-0-lite-260428
```

### 自定义 Base URL

对于内置预置之外的 Provider，任何 OpenAI 兼容的 API 都可以通过 `--base-url` 接入：

```bash
# 自部署的 OpenAI 兼容服务
fictia config model chapter-writer custom/my-model --base-url http://localhost:8000/v1

# 指定 API Key 环境变量名
fictia config model chapter-writer custom/my-model --base-url http://localhost:8000/v1 --api-key-env MY_API_KEY
```

### 创建项目

```bash
# 交互式创建（引导选择题材、目标字数等）
fictia new "我的小说"

# 或直接创建
fictia new "我的小说"

# 在已有目录初始化
cd my-project
fictia init
```

### 启动创作流水线

```bash
cd 我的小说
fictia start
```

流水线将按以下顺序依次执行：

```
① 题材分析 → ② 架构设计 → ③ 风格设计 → ④ 艺术设计 → ⑤ 叙事编织
→ ⑥ 世界观构建 → ⑦ 人物设计 → ⑧ 故事设计 → ⑨ 章节写作 → ⑩ 编辑审核
→ ⑪ 一致性校验
```

每个阶段完成后，系统会展示产出并等待你的确认：

```
✔ 确认并继续     — 接受当前产出，进入下一阶段
↺ 重新生成       — 让 Agent 重新生成
✎ 指导修改       — 输入修改意见，Agent 据此调整
→ 跳过           — 稍后处理
```

## 命令参考

### 项目管理

| 命令 | 说明 |
|------|------|
| `fictia new <name>` | 创建新项目，交互式引导 |
| `fictia init` | 在已有目录初始化 Fictia 项目 |
| `fictia start` | 从当前阶段开始/继续流水线 |
| `fictia resume` | 继续上次的工作 |
| `fictia status` | 查看项目进度和各阶段状态 |

### 阶段控制

| 命令 | 说明 |
|------|------|
| `fictia run <stage>` | 运行指定阶段（如 `fictia run style`） |
| `fictia redo <stage>` | 重新运行指定阶段 |
| `fictia confirm` | 确认当前阶段产出 |
| `fictia edit <target>` | 修改指定产出（如 `fictia edit ch05`） |

### 创作操作

| 命令 | 说明 |
|------|------|
| `fictia write next` | 写下一章 |
| `fictia write ch05` | 写指定章节 |
| `fictia review ch05` | 审核指定章节 |
| `fictia check` | 运行全局一致性校验 |

### 系列管理

| 命令 | 说明 |
|------|------|
| `fictia series new <name>` | 创建新系列 |
| `fictia series add-book <name>` | 在系列中添加新书 |
| `fictia series list` | 列出系列中的所有书籍 |
| `fictia series edit <target>` | 编辑系列共享资源 |

### 输出与配置

| 命令 | 说明 |
|------|------|
| `fictia export` | 导出完整小说（支持 md/txt 格式） |
| `fictia config list` | 列出所有 Agent 的模型配置 |
| `fictia config model <agent> <model>` | 为指定 Agent 设置模型 |
| `fictia config show` | 显示当前项目配置 |

## Agent 系统

Fictia 由 11 个专业化 Agent 组成，每个 Agent 拥有独立的 System Prompt、工具集和产出规范：

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           Orchestrator                                    │
│                 (流水线编排 / 用户交互 / 进度管理)                           │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ① Genre    ② Arch    ③ Style    ④ Art      ⑤ Narrative   ⑥ World     │
│  Analyst    Designer  Designer   Director   Weaver        Builder       │
│  题材分析    架构设计   风格设计    艺术设计    叙事编织       世界观构建    │
│      │         │         │         │           │             │          │
│      ▼         ▼         ▼         ▼           ▼             ▼          │
│  ⑦ Character ⑧ Story   ⑨ Chapter ⑩ Editor   ⑪ Consistency             │
│  Designer    Designer  Writer    Reviewer    Checker                     │
│  人物设计     故事设计   章节写作   编辑审核     一致性校验                  │
│                                                                           │
└──────────────────────────────────────────────────────────────────────────┘
```

| Agent | 职责 | 产出文件 |
|-------|------|----------|
| ① 题材分析师 | 分析题材核心要素、读者期待、套路与创新空间 | `genre-analysis.md` |
| ② 架构设计师 | 设计叙事结构、章节分配、节奏策略 | `blueprint.md` |
| ③ 风格设计师 | 定义语言风格、叙事视角、对话风格 | `style-guide.md` |
| ④ 艺术导演 | 设计意象体系、情感节拍、叙事技巧 | `art-design.md` |
| ⑤ 叙事编织师 | 设计伏笔体系、支线、彩蛋、交织节奏表 | `narrative-weave.md` |
| ⑥ 世界观构建师 | 构建地理、历史、规则体系、时间线 | `world/*.md` |
| ⑦ 人物设计师 | 设计主角、反派、配角、人物关系 | `characters/*.md` |
| ⑧ 故事设计师 | 转化为逐章详细大纲，含 weave_notes | `outline/*.md` |
| ⑨ 章节写手 | 按大纲写作正文，遵循风格指南 | `chapters/**/*.md` |
| ⑩ 编辑审核 | 7 维度审核：文学质量、风格、人物、逻辑等 | `reviews/*.md` |
| ⑪ 一致性校验 | 扫描设定/人物/时间线/伏笔/风格一致性 | `reviews/consistency-report.md` |

## 项目结构

```
my-novel/
├── project.yaml              # 项目配置与流水线状态
├── genre-analysis.md          # ① 题材分析产出
├── blueprint.md               # ② 架构蓝图
├── style-guide.md             # ③ 风格指南（锚定所有 Agent）
├── art-design.md              # ④ 艺术设计
├── narrative-weave.md         # ⑤ 叙事编织（伏笔/支线/彩蛋）
├── world/
│   ├── setting.md             # 世界设定
│   ├── rules.md               # 规则体系
│   └── timeline.md            # 时间线
├── characters/
│   ├── protagonist.md         # 主角
│   ├── antagonist.md          # 反派
│   ├── relationships.md       # 人物关系图
│   └── supporting/            # 配角
├── outline/
│   ├── act-1.md               # 第一幕概要
│   ├── act-2.md               # 第二幕概要
│   ├── act-3.md               # 第三幕概要
│   └── chapters/              # 各章详细大纲
│       ├── ch01.md
│       └── ...
├── chapters/
│   ├── act-1/                 # 第一幕章节正文
│   │   ├── ch01.md
│   │   └── ...
│   ├── act-2/
│   └── act-3/
└── reviews/                   # 审核报告与一致性报告
```

## 典型工作流

### 从零开始创作

```bash
# 1. 创建项目
fictia new "星辰大海"
cd 星辰大海

# 2. 启动流水线（依次完成前期设计阶段）
fictia start

# 3. 日常写作
fictia write next        # 写下一章
fictia review ch05       # 审核第 5 章
fictia check             # 全局一致性校验

# 4. 修改与迭代
fictia edit ch05         # 修改第 5 章
fictia redo style        # 重新设计风格

# 5. 导出
fictia export --format md
```

### 系列小说创作

```bash
# 1. 创建系列
mkdir 星辰传说 && cd 星辰传说
fictia series new "星辰传说"

# 2. 添加书籍
fictia series add-book "第一卷：觉醒"
fictia series add-book "第二卷：风暴"

# 3. 编辑共享世界观
fictia series edit world
fictia series edit characters

# 4. 进入某本书开始创作
cd books/book-01-觉醒
fictia start
```

## 风格锚定机制

Fictia 的核心创新之一是**风格锚定**：style-guide.md 的内容会被注入到每个 Agent 的 System Prompt 中，确保从世界观构建到章节写作，所有产出都遵循统一的风格规范。

```
Agent System Prompt = 基础 Prompt + 风格锚定 (style-guide.md) + 专业能力
```

这意味着：
- 修改 style-guide.md 会影响所有后续 Agent 的产出
- 章节写手会严格遵循风格设计师定义的语言风格
- 编辑审核会以 style-guide.md 为标准进行校验

## 修改传播机制

当修改某个阶段的产出时，系统会自动标记所有下游阶段为"需更新"：

```
修改题材分析 → 架构/风格/艺术/叙事/世界观/人物/故事/章节 全部标记需更新
修改世界观   → 人物/故事/章节 标记需更新
修改风格指南 → 章节/编辑 标记需更新
修改故事大纲 → 章节 标记需更新
```

使用 `fictia start` 即可按依赖顺序重新处理所有受影响的阶段。

## 模型配置

不同 Agent 可以使用不同的 LLM 模型。默认配置：

| Agent | 默认模型 | 思考级别 |
|-------|---------|---------|
| 题材分析师 | minimax/MiniMax-M2.7 | medium |
| 架构设计师 | zhipu/glm-5.1 | high |
| 风格设计师 | zhipu/glm-5.1 | high |
| 艺术导演 | zhipu/glm-5.1 | high |
| 叙事编织师 | zhipu/glm-5.1 | high |
| 世界观构建师 | minimax/MiniMax-M2.7 | medium |
| 人物设计师 | zhipu/glm-5.1 | high |
| 故事设计师 | zhipu/glm-5.1 | high |
| 章节写手 | zhipu/glm-5.1 | high |
| 编辑审核 | minimax/MiniMax-M2.7 | medium |
| 一致性校验 | minimax/MiniMax-M2.7 | medium |

修改模型：

```bash
# 查看当前配置
fictia config list

# 为章节写手切换模型
fictia config model chapter-writer anthropic/claude-sonnet-4-6
```

## 技术栈

- **运行时**: Node.js >= 18
- **语言**: TypeScript (ES2022, ESM)
- **Agent 框架**: [pi-agent-core](https://github.com/earendil-works/pi) — Agent 运行时与 LLM 统一 API
- **CLI**: Commander.js + Inquirer.js
- **Schema**: TypeBox
- **配置**: YAML (js-yaml)
- **终端美化**: Chalk + Ora

## 开发

```bash
# 安装依赖
npm install

# 类型检查
npm run check

# 构建
npm run build

# 开发模式（监听文件变化）
npm run dev

# 运行测试
npm test
```

## 目录结构（源码）

```
src/
├── cli/                    # CLI 入口与命令
│   ├── index.ts            # Commander.js 主入口
│   ├── commands/           # 15 个命令实现
│   ├── prompts/            # 交互式提示
│   └── utils/              # CLI 工具函数
├── agents/                 # 11 个 Agent 实现
│   ├── base-agent.ts       # Agent 基类（含风格锚定）
│   └── ...                 # 各 Agent 具体实现
├── core/                   # 核心编排
│   ├── orchestrator.ts     # 流水线编排器
│   ├── pipeline.ts         # 阶段定义与依赖
│   ├── state-tracker.ts    # 状态追踪
│   ├── update-propagator.ts # 修改传播
│   └── series-manager.ts   # 系列管理
├── tools/                  # Agent 工具集
├── schemas/                # TypeBox Schema 定义
├── config/                 # 模型注册与默认配置
├── utils/                  # 通用工具
└── templates/              # 项目骨架生成
templates/
└── agents/                 # 11 个 Agent 的 System Prompt
    ├── genre-analyst/system.md
    ├── architect/system.md
    └── ...
```

## License

MIT
