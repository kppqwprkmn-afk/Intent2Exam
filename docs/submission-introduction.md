# 题契 Intent2Exam · 作品介绍（国赛提交版）

> 参赛者：潘欣微　学校：广州理工学院　组别：A 组（个人）  
> 作品形态：教师命题 Web 应用 + 7:50 演示视频 + 技术文档 + 公开 Git 仓库  
> 公开仓库：<https://github.com/kppqwprkmn-afk/Intent2Exam>  
> 技术报告：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/docs/technical-report.pdf>  
> 两页总览：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/docs/teacher-overview.pdf>

## 1. 项目详情及使用方式

**题契 Intent2Exam** 把“教师出题”拆成一条可审计、可校验的流水线：

```text
教师自然语言意图
→ 可编辑、可校验的 ExamContract
→ 服务端编译题目蓝图（题型、分值、知识点、难度锁定）
→ AI 逐题填充内容
→ 单题校验 + 失败带原因重试 + 整卷校验
→ 发布 → 学生作答 → 客观题规则判分 + 简答按 rubric 判分
→ 个人报告 → 班级学情热力图 → 薄弱点补偿卷
```

它面向高校教师、助教和学生，解决三个具体问题：

- 教师出卷时，知识点覆盖、难度配比和总分对齐要同时满足；
- 用通用 AI 出题时，题型、分值和知识点容易被模型改掉，结果不可控；
- 学生只看到一个总分，错因和下一步练什么没有形成闭环。

**使用方式**：

```bash
git clone https://github.com/kppqwprkmn-afk/Intent2Exam.git
cd Intent2Exam
pnpm install
pnpm build
pnpm start
# 打开 http://127.0.0.1:8790
```

默认 `AI_MODE=mock`：不填 API Key、不联网也能跑通完整链路。界面会明确标注「演示引擎 / 演示题库 / 演示班级」。真实模型是同一个 `AiProvider` 接口，配置 `.env` 后可切换，不改变契约、蓝图和校验链。

演示数据：5 个知识点、6 道题、100 分；示例学生作答 54 分；班级演示 4 份作答、平均 72.8 分、2 个薄弱知识点，并生成 3 题补偿卷。

## 2. 项目亮点

1. **契约先行，AI 只填内容**：总分、题型、分值、知识点、难度、覆盖与排除项在 ExamContract 中锁定；AI 改不了结构。难度 30/50/20 由最大余数法精确分配为 2/3/1。
2. **校验先行，失败可见**：单题校验失败会带原因重试，最多两次；整卷校验通过后发布接口才允许发布；失败不会静默消失。
3. **可追溯闭环**：每道题记录知识点、难度和来源；学生作答后按知识点拆分掌握度，形成个人报告、班级热力图和补偿卷。
4. **可复现演示**：默认 mock 无随机性，无需 Key；干净快照已验证 install/build/test/e2e；真实模型适配层用本地模拟 OpenAI 服务验证。
5. **真实 AI 协同证据**：7:50 成片中有 2:30 的真实 DSH 现场录屏、三条 Prompt 链、6 张 DSH 截图与 3 条现场会话记录；不是后期伪造的 AI 对话。
6. **完整的教师/学生体验**：蓝/红/白界面、KaTeX 公式、SSE 生成现场、逐题落盘、答题卡、掌握热力图、打印样式和响应式布局。

## 3. AI 测试技术落地使用情况概述

### 3.1 开发阶段的 AI 协同

- 开发工具：DeepSeek Harness（`deepseek-flash`）。
- 协作方式：人类给出赛题、目标、边界和验收要求，AI 在同一会话中自主拆解并完成主体实现；不是把 AI 输出当成不可检查的黑箱。
- 真实过程证据：原始开发会话的脱敏摘录、机器可读消息、8 项真实 Bug 修复记录、7 个模块提交和后续迭代提交均在仓库中。
- 现场验证：另录三条真实 Prompt 链，分别覆盖契约/蓝图核对、完全一致短答只得 75% 的 Bug、Playwright 选择器重复匹配；Prompt、AI 回复、工具调用与命令结果均可查看。
- 证据入口：`docs/prompts/`、`docs/prompts/raw/live-sessions/`、`video/Intent2Exam-demo.mp4`（5:00—7:30）。

### 3.2 产品运行时的 AI

- 默认模式是确定性的 Mock 演示引擎：内置示例题库、启发式短答判分、可复现的班级数据；不把 Mock 说成真实大模型。
- 真实模式是 OpenAI 兼容 Provider：用于大纲/意图解析、题目生成、短答判分和学情解读；接口、配置和失败处理均在仓库中。
- 本次按 mock 模式提交；真实 Key 未用于端到端实测，真实模式适配层通过 `pnpm test:provider` 的本地模拟 OpenAI 服务验证。
- 产品内 AI 结果受契约、zod 校验和三层校验约束；客观题由确定性规则判分，不能由模型自行改分。

### 3.3 测试与验收

- 9 个契约/种子/补偿卷单测通过；
- Playwright 全链路 E2E 通过，示例作答稳定 54 分、console error 为 0，并生成 8 张 E2E 截图；
- 本地模拟 OpenAI Provider 测试通过：6 题生成、1 次 JSON 重试、判分与学情解读；
- 干净快照 `git archive HEAD` 在无 `node_modules/`、无 `data/`、无 `dist/` 的目录中完成 install/build/test/e2e；
- 真实 Key 的 `pnpm test:openai` 保留为可选验收脚本，不在本次 mock 提交中强制运行。

> 54 分是演示引擎下的整链回归基线，不是真实大模型跑出来的结果；真实模式下简答判分可能不同。

## 4. 项目中涉及的关键技术

- **领域建模**：ExamContract、Blueprint、Question、Attempt、Mastery 等共享类型；zod 结构校验。
- **契约编译与约束**：最大余数法难度分配、题型/分值/知识点/难度锁定、覆盖与排除规则、补偿契约束。
- **AI 适配层**：Mock 演示引擎与 OpenAI 兼容 Provider 共用同一接口；JSON 校验、重试和错误处理。
- **生成与可观测性**：后台任务、SSE 事件流、逐题生成/校验/重试、整卷校验、失败原因展示。
- **判分与学情**：客观题规则判分、短答 rubric/启发式判分、知识点掌握度、班级热力图、薄弱点补偿卷。
- **前端**：React + Vite + TypeScript、KaTeX、lucide-react、SVG 图表、响应式与打印样式。
- **测试**：Vitest、Playwright（真实 Chrome）、本地模拟 OpenAI 服务、干净快照复现。
- **交付工程**：pnpm workspace、JSON 原子存储、Express REST/SSE、README/技术报告/总览/视频/证据链同源维护。

## 5. 项目相关图片

![工作台首页](../screenshots/01-dashboard.png)

![命题工坊与契约编辑](../screenshots/02-studio.png)

![生成现场与逐题落盘](../screenshots/03-generation.png)

![个人报告：示例作答 54 分](../screenshots/07-attempt.png)

![班级学情热力图](../screenshots/08-report.png)

![AI 现场协同：完全一致短答的 75% Bug](prompts/raw/assets/chain2-mock-75.png)

说明：以上均为真实浏览器截图或真实 DSH 现场录屏截图；示例课程、试卷和演示班级均为虚构演示数据，不含真实学校、教师或学生信息。

## 6. 项目之前是否发表过或获奖

否。题契 Intent2Exam 为本次国赛新作，提交前未在其他渠道公开发表，也未获得其他奖项。

## 7. 项目是否在其他项目基础上优化

否。本项目从零新建。开发会话开头曾讨论过旧省赛作品，但人类明确选择放弃旧作品、从零创建 Intent2Exam；旧作品代码和材料没有进入本仓库。开发过程与人类决策见 `docs/prompts/raw/session-transcript.md` 与 `docs/prompts/raw/build-log.md`。

## 8. 补充链接

- 7:50 演示视频文件（仓库内）：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/video/Intent2Exam-demo.mp4>
- 技术报告 PDF：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/docs/technical-report.pdf>
- 两页总览 PDF：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/docs/teacher-overview.pdf>
- AI 协同脚本与三条现场链：<https://github.com/kppqwprkmn-afk/Intent2Exam/blob/master/docs/prompts/P04-video-ai-collaboration.md>
- 三条现场会话记录：<https://github.com/kppqwprkmn-afk/Intent2Exam/tree/master/docs/prompts/raw/live-sessions>
