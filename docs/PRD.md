# Fictia - Product Requirements Document (PRD)

> AI Agent 驱动的全流程小说创作框架

**版本**: 1.0.0
**日期**: 2026-05-20
**状态**: Draft

---

## 1. 产品概述

### 1.1 产品定义

Fictia 是一个基于 AI Agent 的全流程小说创作 CLI 框架。用户通过命令行与多个专业化 AI Agent 对话，按照精心设计的流水线，从零开始完成一部高质量小说的全部创作环节——从题材分析到最终定稿。

Fictia 不是一个"一键生成小说"的工具。它是一个**人机协作的创作系统**：AI Agent 负责专业分析、方案产出和文本生成，人类创作者负责审美判断、方向把控和最终决策。每个环节都经过"产出 → 审核 → 修改"的循环，确保作品质量。

### 1.2 解决的问题

| 问题 | 传统方式 | Fictia 方案 |
|------|----------|-------------|
| 创作门槛高 | 需要多年写作训练 | Agent 提供专业级分析和建议 |
| 前期规划不足 | 写到一半才发现结构问题 | 前置完整的架构和风格设计 |
| 一致性难维护 | 人物性格前后矛盾、设定自相冲突 | 全链路上下文共享 + 一致性校验 Agent |
| 风格漂移 | 写到后期文风偏离初衷 | 风格锚定机制，每个 Agent 共享 Style Guide |
| 系列创作困难 | 多本书之间设定混乱 | 统一的世界观/人物库，跨项目引用 |
| 修改成本高 | 改了前面的设定，后面全部要改 | 修改自动触发下游 Agent 重新处理 |

### 1.3 目标用户

| 用户画像 | 特征 | 核心需求 |
|----------|------|----------|
| **业余写作爱好者** | 有故事想法但缺乏系统写作能力 | 结构化引导，降低创作门槛 |
| **网文作者** | 需要高产出，注重套路和节奏 | 加速产出，保持更新频率 |
| **剧本/故事创作者** | 需要完整的角色弧和情节设计 | 专业的架构和人物分析工具 |
| **内容创作者** | 需要故事性内容（播客、游戏叙事等） | 快速产出结构化故事 |

### 1.4 产品原则

1. **人机协作，而非 AI 替代**：Agent 提供方案，人类做决策。没有"自动完成"模式。
2. **文件即真相**：所有配置和产出都是人类可读的文件（MD/JSON/YAML），无数据库。
3. **一致性优先**：风格统一和逻辑一致是系统的核心承诺。
4. **渐进式创作**：从宏观到微观，从设定到正文，层层递进。
5. **可回溯可修改**：任何阶段的产出都可以修改，修改自动传播到下游。

---

## 2. Agent 系统设计

### 2.1 Agent 总览

Fictia 由 **11 个专业化 Agent** 和 **1 个编排器（Orchestrator）** 组成。每个 Agent 都是独立的 AI 会话，拥有专属的 System Prompt、工具集和产出规范。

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

### 2.2 Agent 详细定义

#### Agent ① : Genre Analyst (题材分析师)

**职责**：分析用户选定的题材，提取该题材的核心要素、读者期待、常见套路和创新空间。

**输入**：
- 用户的题材选择和初步想法
- 可选：参考作品列表

**输出**：`genre-analysis.md`
```yaml
genre: "玄幻"
sub_genre: "东方玄幻"
core_elements:          # 核心要素
  - "修炼体系"
  - "势力争斗"
  - "升级打怪"
reader_expectations:    # 读者期待
  - "主角要有明确的升级路径"
  - "每卷要有高潮对决"
common_patterns:        # 常见套路
  - "废材逆袭"
  - "天才流"
innovation_space:       # 创新空间
  - "可以融合科幻元素"
  - "非传统修炼体系"
reference_works:        # 参考作品分析
  - title: "xxx"
    strengths: "..."
    lessons: "..."
```

**用户交互**：
- Agent 分析完成后展示结果
- 用户可以：确认 / 修改分析方向 / 补充参考作品
- 确认后进入下一阶段

---

#### Agent ② : Architect (架构设计师)

**职责**：基于题材分析结果，设计小说的整体叙事架构。

**输入**：
- `genre-analysis.md`（题材分析结果）
- 用户的目标字数、卷数要求

**输出**：`blueprint.md`
```yaml
total_words: 300000
volumes: 3
structure_type: "三幕式"    # 三幕式/英雄之旅/起承转合/custom
acts:
  - name: "第一幕：起始"
    chapters: [1, 2, 3, 4, 5]
    purpose: "建立世界观，引入主角，制造初始冲突"
    word_count: 50000
    key_plot_points:
      - "主角获得金手指"
      - "第一次遭遇强敌"
  - name: "第二幕：发展"
    ...
  - name: "第三幕：高潮与结局"
    ...
pacing_strategy:            # 节奏策略
  tension_curve: "波浪式上升"
  rest_chapters: [5, 10, 15]  # 低潮/喘息章节
  climax_chapters: [18, 19, 20]
```

**用户交互**：
- 展示整体架构和各幕概要
- 用户可以：确认 / 调整结构类型 / 修改章节分配 / 调整节奏
- 确认后进入下一阶段

---

#### Agent ③ : Style Designer (风格设计师)

**职责**：定义小说的语言风格、叙事视角和文风规范，产出的 Style Guide 将作为锚点注入后续所有 Agent。

**输入**：
- `genre-analysis.md`
- `blueprint.md`
- 用户的风格偏好描述

**输出**：`style-guide.md`
```markdown
# Style Guide

## 叙事视角
- 主视角：第三人称有限视角（跟随主角）
- 辅助视角：特定章节可切换至反派视角

## 语言风格
- 基调：热血、爽快、偶尔深沉
- 句式偏好：短句为主，战斗场景用碎片化句式
- 对话风格：简洁有力，符合人物性格

## 文学手法偏好
- 允许：比喻、排比、通感
- 限制：避免过度心理描写
- 禁止：说教式旁白、打破第四面墙

## 节奏规范
- 战斗场景：快节奏，段落不超过3句
- 日常场景：适度舒缓，允许细节描写
- 转折场景：留白，用短段落制造紧张感

## 参考风格
- 战斗描写参考：xxx 的写法
- 人物对话参考：xxx 的风格
```

**用户交互**：
- 展示风格方案，附带示例文本（Agent 按此风格写 2-3 段示范）
- 用户可以：确认 / 调整任何维度 / 要求重新生成示范
- 确认后 `style-guide.md` 成为全局锚定文件

---

#### Agent ④ : Art Director (艺术设计师)

**职责**：设计小说的文学艺术手法——意象体系、象征系统、叙事技巧。

**输入**：
- `genre-analysis.md`
- `style-guide.md`
- `blueprint.md`

**输出**：`art-design.md`
```yaml
imagery_system:           # 意象体系
  core_motif: "星辰"      # 核心意象
  recurring_symbols:
    - symbol: "破碎的星辰"
      meaning: "命运的转折"
      usage_chapters: [3, 10, 18]
    - symbol: "黎明"
      meaning: "希望与新生"
      usage_chapters: [1, 15, 20]

narrative_techniques:      # 叙事技巧
  foreshadowing:           # 伏笔计划
    - seed_chapter: 2
      reveal_chapter: 15
      content: "主角的身世之谜"
  flashback:               # 回忆穿插
    - chapter: 8
      purpose: "补充反派动机"
  unreliable_narrator: false

emotional_beats:           # 情感节拍
  - chapter: 1
    target_emotion: "好奇与期待"
  - chapter: 5
    target_emotion: "震撼与热血"
  - chapter: 10
    target_emotion: "失落与反思"
```

**用户交互**：
- 展示艺术设计方案
- 用户可以：确认 / 调整意象 / 修改伏笔计划 / 增删叙事技巧
- 确认后进入下一阶段

---

#### Agent ⑤ : Narrative Weaver (叙事编织师)

**职责**：设计小说的叙事线索网络——伏笔体系、支线设计、彩蛋规划，以及三者的交织节奏。这是保证小说"耐读"和"有嚼劲"的核心 Agent。

**输入**：
- `genre-analysis.md`
- `blueprint.md`
- `art-design.md`（意象体系和情感节拍）
- `style-guide.md`

**输出**：`narrative-weave.md`

```yaml
# === 伏笔体系 ===
foreshadowing:
  - id: "FO-01"
    name: "玉简星辰纹"
    seed:                        # 埋设
      chapter: 1
      scene: "林家旧宅废墟"
      method: "环境细节描写，不解释含义"
      text_hint: "玉简背面刻着细密的星辰纹路，在月光下微微发亮"
    trigger:                     # 触发（读者开始怀疑）
      chapter: 8
      method: "主角在古籍中看到相同纹路"
    reveal:                      # 揭示
      chapter: 15
      method: "反派道出真相"
      impact: "震撼，重新理解前14章的多个细节"
    linked_characters: ["林尘", "陈玄"]
    linked_world_rules: ["上古纪 - 星辰之力"]
    thematic_connection: "命运与选择"

  - id: "FO-02"
    name: "苏婉的伤疤"
    seed:
      chapter: 3
      method: "苏婉下意识遮掩手腕"
    reveal:
      chapter: 12
      method: "战斗中伤疤暴露，引出她的过去"
    ...

# === 支线设计 ===
subplots:
  - id: "SP-01"
    name: "宗门内斗线"
    theme: "权力腐蚀"
    chapters: [4, 7, 11, 16]      # 活跃章节
    start_chapter: 4
    end_chapter: 16
    resolution_method: "与主线在第16章汇合"
    linked_characters: ["长老李远", "内门弟子周平"]
    main_plot_intersection:
      - chapter: 7
        event: "内斗暴露宗门秘密，影响主角决策"
      - chapter: 16
        event: "内斗结果直接导致主线高潮事件"
    emotional_arc: "隐忧 → 爆发 → 代价"
    thematic_echo: "呼应主线'权力与责任'主题"

  - id: "SP-02"
    name: "苏婉身世线"
    theme: "身份认同"
    chapters: [3, 6, 9, 12, 17]
    ...

# === 彩蛋设计 ===
easter_eggs:
  - id: "EE-01"
    type: "互文致敬"
    location: "ch05 - 青云宗藏书阁"
    content: "书架上有一本名为《九州风云录》的古籍"
    reference: "致敬《诛仙》"
    reader_reward: "熟悉网文的读者会心一笑"

  - id: "EE-02"
    type: "隐藏线索"
    location: "ch02 - 集市场景"
    content: "一个算命先生对主角说'星辰坠落之日，便是命运逆转之时'"
    hidden_meaning: "字面是迷信，实际暗示第18章的星辰坠落事件"
    discovery_difficulty: "二读才能发现"

  - id: "EE-03"
    type: "名字彩蛋"
    location: "贯穿全书"
    content: "主角名字'林尘'拆开是'木中微尘'，暗示他从卑微中崛起"

# === 交织节奏表 ===
weave_schedule:
  - chapter: 1
    foreshadowing: ["FO-01 (埋设)"]
    subplot_activity: []
    easter_eggs: ["EE-02"]
  - chapter: 2
    foreshadowing: []
    subplot_activity: []
    easter_eggs: ["EE-02 (隐藏线索)"]
  - chapter: 3
    foreshadowing: ["FO-02 (埋设)"]
    subplot_activity: ["SP-02 (启动)"]
    easter_eggs: []
  ...
  - chapter: 15
    foreshadowing: ["FO-01 (揭示)"]
    subplot_activity: ["SP-01 (推进)"]
    easter_eggs: []
```

**用户交互**：
- 分三个模块展示：伏笔体系 / 支线设计 / 彩蛋设计
- 每个模块可以：确认 / 修改 / 增删条目
- 最后展示交织节奏表，用户可以：确认 / 调整某些章节的线索密度
- 确认后进入世界观构建

---

#### Agent ⑥ : World Builder (世界观构建师)

**职责**：构建小说世界的完整设定——地理、历史、社会、规则体系。

**输入**：
- `genre-analysis.md`
- `blueprint.md`
- `art-design.md`

**输出**：`world/setting.md`, `world/rules.md`, `world/timeline.md`

```yaml
# world/setting.md
world_name: "天元大陆"
geography:
  continents:
    - name: "东域"
      description: "灵气充沛，宗门林立"
      key_locations: ["青云宗", "天机城"]
    - name: "西域"
      description: "蛮荒之地，妖兽横行"
history:
  epochs:
    - name: "上古纪"
      events: ["天地初开", "神魔大战"]
    - name: "中古纪"
      events: ["宗门兴起", "修炼体系确立"]
society:
  power_structure: "宗门 > 世家 > 散修 > 凡人"
  economy: "灵石为货币"

# world/rules.md
cultivation_system:
  stages: ["炼气", "筑基", "金丹", "元婴", "化神", "大乘", "渡劫"]
  breakthrough_rules: "..."
  limitations: "..."
combat_system:
  techniques: "..."
  restrictions: "..."
magic_system:
  source: "天地灵气"
  categories: "..."
```

**用户交互**：
- 分模块展示世界观设定
- 用户可以：逐模块确认 / 修改任何设定 / 要求扩展某个方面
- 确认后进入人物设计

---

#### Agent ⑦ : Character Designer (人物设计师)

**职责**：设计小说的完整角色体系——主角、配角、反派，包括性格、背景、成长弧线。

**输入**：
- `world/setting.md`（世界观）
- `blueprint.md`（架构）
- `style-guide.md`（风格）
- `art-design.md`（艺术设计，人物关系的象征意义）
- `narrative-weave.md`（支线涉及的角色需求）

**输出**：`characters/protagonist.md`, `characters/antagonist.md`, `characters/supporting/*.md`, `characters/relationships.md`

```yaml
# characters/protagonist.md
name: "林尘"
role: "主角"
age: 16 → 25（故事时间跨度）
personality:
  core_traits: ["坚韧", "重情义", "隐忍"]
  flaws: ["过于执着", "不善表达"]
  growth_arc: "从隐忍少年到敢于担当的强者"
background:
  origin: "东域小城"
  family: "..."
  secrets: "真实身世与上古纪有关"
abilities:
  initial: "炼气三层"
  final: "化神境"
  unique_power: "星辰之力（与意象体系呼应）"
motivation:
  surface: "为父报仇"
  deep: "寻找自我认同"
key_relationships:
  - character: "苏婉（女主）"
    dynamic: "相互扶持 → 产生隔阂 → 最终和解"
  - character: "陈玄（反派）"
    dynamic: "同门师兄 → 理念分歧 → 宿命对决"

# characters/relationships.md
relationship_web: "..."
conflict_matrix: "..."
```

**用户交互**：
- 逐一展示主要角色设定（主角 → 反派 → 重要配角）
- 每个角色可以：确认 / 修改性格 / 调整成长弧线 / 调整关系
- 全部确认后进入故事设计

---

#### Agent ⑧ : Story Designer (故事设计师)

**职责**：基于所有前置产出，设计每一章的详细故事——场景、事件、对话要点、情感走向。必须将叙事编织师设计的伏笔埋设、支线推进、彩蛋植入落实到具体的章节大纲中。

**输入**：
- 所有前置产出（blueprint, style-guide, art-design, narrative-weave, world/*, characters/*）

**输出**：`outline/act-1.md`, `outline/act-2.md`, `outline/act-3.md`, `outline/chapters/*.md`

```yaml
# outline/chapters/ch01.md
chapter_number: 1
title: "星辰坠落"
pov: "林尘"
setting: "东域青石镇"
scenes:
  - scene_number: 1
    location: "林家旧宅"
    characters: ["林尘"]
    purpose: "建立主角处境，制造悬念"
    events:
      - "林尘在废墟中发现父亲留下的玉简"
      - "玉简中隐藏的信息引出身世之谜"
    emotional_arc: "平静 → 好奇 → 震惊"
    key_dialogue_hints:
      - "林尘自言自语，展现隐忍性格"
    foreshadowing: "玉简上的星辰纹路（呼应核心意象）"
    weave_notes:               # 叙事编织指令（来自 narrative-weave.md）
      foreshadowing: "FO-01 埋设：描写星辰纹路但不解释"
      subplot: "无"
      easter_egg: "EE-02 埋设：算命先生的预言"
  - scene_number: 2
    ...
word_count_target: 3000
style_notes: "开篇用环境描写建立氛围，短句为主"
continuity_checkpoints:        # 连续性检查点
  - "林尘此时不知道自己的真实身世"
  - "青石镇尚未被妖兽侵袭"
```

**用户交互**：
- 按幕/按章展示大纲
- 用户可以：确认 / 调整场景 / 修改事件 / 调整情感走向
- 确认后进入章节写作

---

#### Agent ⑨ : Chapter Writer (章节写手)

**职责**：根据章节大纲和所有设定文件，产出完整的小说正文。

**输入**：
- 章节大纲（`outline/chapters/chXX.md`，含 weave_notes）
- `style-guide.md`（风格锚定）
- `art-design.md`（艺术手法）
- `narrative-weave.md`（伏笔/支线/彩蛋的详细规范）
- 相关 `characters/*.md`（出场角色）
- `world/setting.md`（场景相关设定）
- 前一章正文（保持连续性）

**输出**：`chapters/act-1/ch01.md`

写作规范：
- 严格遵循 `style-guide.md` 的所有规范
- 参考 `art-design.md` 中的意象和叙事技巧
- 人物对话必须符合角色设定
- 章节末尾的连续性状态必须明确记录

**用户交互**：
- 展示完整章节正文
- 用户可以：确认 / 要求局部修改（如"这段战斗描写再激烈一些"）/ 要求重写
- 确认后进入编辑审核

---

#### Agent ⑩ : Editor (编辑审核员)

**职责**：对已产出的章节进行全面的质量审核。

**审核维度**：
1. **文学质量**：语言流畅度、修辞运用、节奏感
2. **风格一致性**：是否偏离 Style Guide
3. **人物一致性**：对话和行为是否符合角色设定
4. **逻辑一致性**：事件是否自洽，有无矛盾
5. **情节有效性**：场景是否推进了故事，有无冗余
6. **艺术达成度**：是否达到了 art-design 中的情感目标
7. **叙事编织达成度**：伏笔埋设是否自然、支线推进是否到位、彩蛋是否融入得当

**输入**：
- 待审核章节正文
- 所有设定文件（用于交叉校验）

**输出**：`reviews/ch01-review.md`
```yaml
chapter: "ch01.md"
overall_score: 8.5    # 1-10
dimension_scores:
  literary_quality: 8
  style_consistency: 9
  character_consistency: 8
  logic_consistency: 9
  plot_effectiveness: 8
  artistic_achievement: 8

issues:                 # 发现的问题
  - severity: "minor"
    location: "第3段"
    description: "此处句式过长，与 style-guide 中'战斗场景短句为主'的规范不符"
    suggestion: "拆分为2-3个短句"
  - severity: "major"
    location: "第7段对话"
    description: "林尘此处的语气过于外露，与'隐忍'性格设定矛盾"
    suggestion: "改为更含蓄的表达方式"

strengths:              # 亮点
  - "开篇氛围营造出色"
  - "伏笔埋设自然"
```

**用户交互**：
- 展示审核报告
- 用户可以：接受修改建议（自动触发修改）/ 驳回某些意见 / 手动指定修改方向
- 修改后重新审核，循环直到用户满意

---

#### Agent ⑪ : Consistency Checker (一致性校验员)

**职责**：跨章节、跨阶段的一致性全面校验。这是一个**全局扫描 Agent**，不只检查单个章节。

**校验维度**：
1. **设定一致性**：世界观规则是否被违反
2. **人物一致性**：角色性格、能力、外貌描述是否前后一致
3. **时间线一致性**：事件顺序、时间跨度是否合理
4. **伏笔回收**：已埋伏笔是否按计划回收
5. **支线连续性**：支线是否按计划推进和收束
6. **风格漂移检测**：文风是否在不知不觉中改变
7. **意象一致性**：核心意象的使用是否连贯

**输入**：
- 所有已产出的章节正文
- 所有设定文件
- `narrative-weave.md`（伏笔/支线/彩蛋追踪表）
- `art-design.md`（意象体系）

**输出**：`reviews/consistency-report.md`
```yaml
scan_scope: "ch01-ch05"
scan_date: "2026-05-20"

issues:
  - category: "设定一致性"
    severity: "critical"
    location: "ch03.md 第5段"
    description: "主角在此处使用了筑基期才能使用的法术，但根据时间线此时应为炼气巅峰"
    related_files: ["world/rules.md", "outline/chapters/ch03.md"]
    
  - category: "人物一致性"
    severity: "warning"
    location: "ch04.md 对话"
    description: "苏婉的说话方式从温柔变为强势，缺少性格转变的铺垫"
    related_files: ["characters/supporting/suwan.md"]

  - category: "风格漂移"
    severity: "info"
    location: "ch04.md 整体"
    description: "第4章的段落平均长度比前3章增加了40%，开始偏离短句为主的风格"

  - category: "伏笔状态"
    tracked_foreshadowing:
      - id: "FO-01"
        seed: "ch01 - 玉简上的星辰纹路"
        status: "未回收"
        expected_reveal: "ch15"
      - id: "FO-02"
        seed: "ch03 - 苏婉的伤疤"
        status: "未回收"
        expected_reveal: "ch12"

  - category: "支线状态"
    tracked_subplots:
      - id: "SP-01"
        name: "宗门内斗线"
        status: "进行中"
        last_activity: "ch07"
        next_expected: "ch11"
      - id: "SP-02"
        name: "苏婉身世线"
        status: "进行中"
        last_activity: "ch06"
        next_expected: "ch09"

  - category: "彩蛋状态"
    tracked_easter_eggs:
      - id: "EE-01"
        planted: true
        discovery_hint_added: true
      - id: "EE-02"
        planted: true
        payoff_expected: "ch18"

summary:
  critical: 1
  warning: 3
  info: 5
  consistency_score: 7.5
```

**用户交互**：
- 展示一致性报告
- 用户可以：逐一处理问题 / 批量接受修复 / 忽略某些问题
- 严重问题（critical）必须修复后才能继续

---

### 2.3 Orchestrator (编排器)

编排器不是 LLM Agent，而是一个**程序逻辑层**，负责：

**核心职责**：
1. **流水线管理**：按顺序调度 Agent，传递上下文
2. **用户交互**：在每个阶段的产出后暂停，等待用户确认
3. **状态追踪**：记录每个阶段的完成状态
4. **增量更新**：当用户修改某个阶段的产出时，自动标记下游阶段需要重新处理
5. **系列管理**：管理多本书之间的共享资源

**流水线状态**：
```
[未开始] → [进行中] → [待确认] → [已确认] → [需更新]
```

**增量更新传播规则**：
| 被修改的阶段 | 需要重新处理的下游阶段 |
|-------------|----------------------|
| 题材分析 | 所有后续阶段 |
| 架构设计 | 叙事编织、故事设计、章节写作 |
| 风格设计 | 章节写作、编辑审核 |
| 艺术设计 | 叙事编织、人物设计、故事设计、章节写作 |
| 叙事编织 | 故事设计、章节写作 |
| 世界观 | 人物设计、故事设计、章节写作 |
| 人物设计 | 故事设计、章节写作 |
| 故事设计 | 章节写作 |
| 某一章的编辑修改 | 后续章节的一致性校验 |

---

## 3. 用户工作流

### 3.1 新项目创建流程

```
用户: fictia new "我的小说"
  │
  ├─ 交互式引导（题材、目标字数、风格偏好等）
  │
  └─ 生成项目骨架目录和 project.yaml

用户: fictia start
  │
  ├─ ① 题材分析 → 产出 genre-analysis.md → [用户确认]
  │
  ├─ ② 架构设计 → 产出 blueprint.md → [用户确认]
  │
  ├─ ③ 风格设计 → 产出 style-guide.md → [用户确认]
  │
  ├─ ④ 艺术设计 → 产出 art-design.md → [用户确认]
  │
  ├─ ⑤ 叙事编织 → 产出 narrative-weave.md → [用户确认]
  │     （伏笔体系 + 支线设计 + 彩蛋规划 + 交织节奏表）
  │
  ├─ ⑥ 世界观构建 → 产出 world/*.md → [用户确认]
  │
  ├─ ⑦ 人物设计 → 产出 characters/*.md → [用户确认]
  │
  ├─ ⑧ 故事设计 → 产出 outline/*.md → [用户确认]
  │     （大纲中包含每个场景的 weave_notes）
  │
  ├─ ⑨ 章节写作 → 产出 chapters/*.md → [用户确认]
  │     └─ 每章完成后自动触发 ⑩ 编辑审核
  │         └─ 审核问题 → 修改 → 重新审核（循环）
  │
  └─ ⑪ 一致性校验 → 每完成 N 章自动触发
```

### 3.2 日常创作流程

```bash
# 继续上次的工作
fictia resume

# 查看当前进度
fictia status

# 写下一章
fictia write next

# 修改已确认的章节
fictia edit ch05

# 重新运行某个阶段（修改了架构后的场景）
fictia redo style

# 运行一致性校验
fictia check

# 导出完整小说
fictia export --format epub
```

### 3.3 系列小说流程

```bash
# 创建系列
fictia series new "星辰传说"

# 在系列下创建第一本书
fictia series add-book "第一卷：觉醒"

# 创建第二本书（自动继承系列设定）
fictia series add-book "第二卷：风暴"

# 编辑系列共享设定
fictia series edit world
fictia series edit characters
```

---

## 4. 项目文件结构

### 4.1 单本小说

```
my-novel/
├── project.yaml                    # 项目元数据
├── style-guide.md                  # 风格指南（全局锚定）
│
├── genre-analysis.md               # ① 题材分析
├── blueprint.md                    # ② 整体架构
├── art-design.md                   # ④ 艺术设计
├── narrative-weave.md              # ⑤ 叙事编织（伏笔/支线/彩蛋）
│
├── world/                          # ⑥ 世界观
│   ├── setting.md                  #   世界设定
│   ├── rules.md                    #   规则体系
│   └── timeline.md                 #   时间线
│
├── characters/                     # ⑦ 人物设定
│   ├── protagonist.md              #   主角
│   ├── antagonist.md               #   反派
│   ├── supporting/                 #   配角
│   │   ├── suwan.md
│   │   └── ...
│   └── relationships.md            #   人物关系图
│
├── outline/                        # ⑧ 故事大纲
│   ├── act-1.md                    #   第一幕概要
│   ├── act-2.md                    #   第二幕概要
│   ├── act-3.md                    #   第三幕概要
│   └── chapters/                   #   各章详细大纲
│       ├── ch01.md
│       ├── ch02.md
│       └── ...
│
├── chapters/                       # ⑨ 正文
│   ├── act-1/
│   │   ├── ch01.md
│   │   ├── ch02.md
│   │   └── ...
│   ├── act-2/
│   │   └── ...
│   └── act-3/
│       └── ...
│
└── reviews/                        # ⑩⑪ 审核报告
    ├── ch01-review.md
    ├── ch02-review.md
    ├── consistency-report.md
    └── ...
```

### 4.2 系列小说

```
star-chronicles/
├── series.yaml                     # 系列元数据
├── world/                          # 系列共享世界观
│   ├── setting.md
│   ├── rules.md
│   └── timeline.md
├── characters/                     # 系列共享人物库
│   ├── protagonist.md
│   ├── antagonist.md
│   └── supporting/
├── books/
│   ├── book-01-awakening/          # 第一本书
│   │   ├── project.yaml
│   │   ├── style-guide.md
│   │   ├── art-design.md
│   │   ├── outline/
│   │   ├── chapters/
│   │   └── reviews/
│   ├── book-02-storm/              # 第二本书
│   │   └── ...
│   └── ...
└── cross-book/
    ├── plot-continuity.md          # 跨书情节连续性
    └── character-growth.md         # 跨书角色成长追踪
```

### 4.3 project.yaml 格式

```yaml
# 项目元数据
name: "星辰坠落"
author: "用户笔名"
created: "2026-05-20"
last_modified: "2026-05-20"
version: 1

# 创作目标
genre: "玄幻"
target_words: 300000
target_volumes: 1
chapter_target_words: 3000        # 每章目标字数

# Agent 配置覆盖（可选）
agent_config:
  chapter_writer:
    model: "claude-opus-4-5"       # 写作用高级模型
    thinking_level: "high"
  editor:
    model: "claude-sonnet-4-6"     # 审核用中档模型
    thinking_level: "medium"
  consistency_checker:
    model: "claude-sonnet-4-6"
    thinking_level: "medium"

# 流水线状态
pipeline:
  genre_analysis:
    status: "confirmed"
    confirmed_at: "2026-05-20T10:00:00Z"
  architecture:
    status: "confirmed"
    confirmed_at: "2026-05-20T11:00:00Z"
  style:
    status: "in_progress"
  art_design:
    status: "not_started"
  world:
    status: "not_started"
  characters:
    status: "not_started"
  story:
    status: "not_started"
  chapters:
    status: "not_started"
    completed: []
    total: 20
```

---

## 5. 命令参考

### 5.1 项目管理

| 命令 | 说明 |
|------|------|
| `fictia new <name>` | 创建新项目，交互式引导 |
| `fictia start` | 从当前阶段开始/继续流水线 |
| `fictia resume` | 继续上次的工作 |
| `fictia status` | 查看项目进度和各阶段状态 |
| `fictia init` | 在已有目录初始化 fictia 项目 |

### 5.2 阶段控制

| 命令 | 说明 |
|------|------|
| `fictia run <stage>` | 运行指定阶段（如 `fictia run style`） |
| `fictia redo <stage>` | 重新运行指定阶段 |
| `fictia confirm` | 确认当前阶段产出 |
| `fictia edit <target>` | 修改指定产出（如 `fictia edit ch05`） |

### 5.3 创作操作

| 命令 | 说明 |
|------|------|
| `fictia write next` | 写下一章 |
| `fictia write ch05` | 写指定章节 |
| `fictia review ch05` | 审核指定章节 |
| `fictia check` | 运行全局一致性校验 |
| `fictia revise ch05` | 根据审核意见修改章节 |

### 5.4 系列管理

| 命令 | 说明 |
|------|------|
| `fictia series new <name>` | 创建新系列 |
| `fictia series add-book <name>` | 在系列中添加新书 |
| `fictia series edit <target>` | 编辑系列共享资源 |

### 5.5 输出与导出

| 命令 | 说明 |
|------|------|
| `fictia export` | 导出完整小说 |
| `fictia export --format epub` | 导出为 EPUB |
| `fictia export --format txt` | 导出为纯文本 |
| `fictia export --format docx` | 导出为 Word |

### 5.6 配置

| 命令 | 说明 |
|------|------|
| `fictia config` | 查看/修改配置 |
| `fictia config model <agent> <model>` | 为指定 Agent 设置模型 |
| `fictia config list` | 列出所有可用模型 |

---

## 6. 非功能需求

### 6.1 性能

- 单章写作（3000字）：预期 30-90 秒
- 一致性校验（20章）：预期 2-5 分钟
- Agent 切换延迟：< 1 秒

### 6.2 可靠性

- 所有 Agent 产出自动持久化为文件，中断不丢失
- 支持从任意阶段恢复工作
- Agent 产出的文件格式有 schema 验证

### 6.3 可扩展性

- 用户可以自定义 Agent（通过扩展机制）
- 用户可以自定义 prompt 模板
- 支持自定义导出格式

### 6.4 兼容性

- 支持 Windows / macOS / Linux
- Node.js 18+
- 终端需支持 UTF-8

---

## 7. 成功指标

| 指标 | 目标 | 衡量方式 |
|------|------|----------|
| 单章产出时间 | < 2分钟（含用户审核） | 计时 |
| 一致性问题率 | < 5% 的章节有 critical 问题 | consistency-report 统计 |
| 风格漂移度 | Editor 评分中 style_consistency > 8 | review 评分 |
| 用户满意度 | 用户接受率 > 80%（首次产出无需大改） | 用户确认行为 |

---

## 8. 范围界定

### 8.1 V1.0 范围（本版本）

- 完整的 10 Agent 流水线
- 单本小说创作
- CLI 交互
- 基础的增量更新传播
- 导出为 TXT/MD

### 8.2 V2.0 规划

- 系列小说支持
- EPUB/DOCX 导出
- 自定义 Agent 和 Prompt 模板
- Web UI（可选）

### 8.3 明确排除

- 不提供在线协作功能
- 不提供发布平台集成
- 不自动生成封面/插图
- 不支持非中文小说（V1.0）
