<div class="cover">
  <div class="cover-top">
    <span class="cover-eyebrow">NATIONAL FINAL · VIBE CODING</span>
    <span class="cover-seal">契</span>
  </div>
  <h1>题契 Intent2Exam</h1>
  <p class="cover-sub">把命题意图，写进一张可校验的卷子</p>
  <p class="cover-kicker">技术文档</p>
  <div class="cover-rule"></div>
  <table class="cover-meta">
    <tr><th>赛事</th><td>全国高校 Vibe Coding 开发挑战赛 · 国赛</td></tr>
    <tr><th>参赛组别</th><td>A 组</td></tr>
    <tr><th>参赛选手</th><td>潘欣微</td></tr>
    <tr><th>学校</th><td>广州理工学院</td></tr>
    <tr><th>指导教师</th><td>待定（如有）</td></tr>
    <tr><th>作品版本</th><td>v1.2（可运行基线 v0.1，2026-12-25）</td></tr>
    <tr><th>技术栈</th><td>React 18 · Vite 6 · TypeScript · Express 4 · JSON store · SSE · KaTeX</td></tr>
    <tr><th>开发 AI</th><td>DeepSeek Harness（deepseek-flash）</td></tr>
    <tr><th>运行时 AI</th><td>mock 演示引擎 / OpenAI 兼容接口（DeepSeek、OpenAI、通义千问等）</td></tr>
  </table>
  <p class="cover-date">2026 年 12 月</p>
</div>
<div class="page-break"></div>

# 摘要

高校教师出一份覆盖面、难度、分值都合理的卷子通常要 2—4 小时；通用 AI 出题“像题但不贴大纲、结构不可控、不可溯源”；学生只拿到分数，看不到错因和下一步；教师也看不到班级在知识点上的掌握结构。**题契 Intent2Exam** 把“命题”拆成一条可审计的流水线：教师用自然语言描述意图，系统把它编译成可编辑、可校验的 `ExamContract`；服务端再把契约编译成题目蓝图，锁定题型、分值、知识点和难度；AI 只负责填写每道题的题干、选项、答案、解析与评分细则；单题与整卷通过三层校验后才允许发布。学生作答后，客观题由规则引擎判分，简答题由 AI 按 rubric 判分；班级掌握热力图把作答聚合到知识点，教师可一键生成只覆盖薄弱点的补偿卷。

本作品的核心不是“让 AI 生成更多题”，而是**让 AI 在结构约束下生成可验证的题**。围绕这一点，我们做了五层分离（意图 / 契约 / 蓝图 / 内容 / 发布）、最大余数难度分配、逐题生成与失败修复、SSE 生成现场、确定性 mock 演示引擎、真实 OpenAI 兼容 Provider、9 个单测与真实 Chrome 全链路 E2E。默认 `AI_MODE=mock` 时，评委不需要任何 API Key、不需要联网，10 分钟内即可走完“大纲 → 契约 → 生成 → 发布 → 学生作答 → 学情 → 补偿卷”的完整闭环；切换 `AI_MODE=openai` 即可接入真实模型。

> 关键词：意图控制、命题契约、题目蓝图、结构锁定、校验修复、可复现、SSE、教育测评

<div class="page-break"></div>

# 目录

1. 作品定位与问题定义
2. 意图控制策略
3. 架构设计
4. 可复现性论证
5. 产品体验与关键界面
6. 工程质量、验证与安全
7. 评审对照
8. 结论与下一步

附录 A　复现命令与测试结果  
附录 B　关键文件、提交与证据索引

<div class="page-break"></div>

# 1. 作品定位与问题定义

## 1.1 用户与场景

- **教师 / 助教**：需要在期中、随堂测验、补考或分层练习中快速出一份符合教学大纲的卷子。
- **学生**：需要知道“哪道题错了、错在哪个知识点、下一步练什么”。
- **课程负责人**：需要看到班级在知识点上的掌握结构，而不是只有一个平均分。

典型场景：一门高等数学（上）课程，有 5 个核心知识点；教师希望出一份 100 分的期中模拟卷，单选 4 道每题 10 分、简答 2 道每题 30 分，难度按基础 30%、中等 50%、拔高 20% 分布，覆盖全部知识点，重点考极限与导数。用传统方式，这份卷子需要找题、改题、配分、排版、做答案与评分细则；用通用 AI，教师还要担心它把结构改乱、把题目出到没考的知识点上、公式渲染失败、题目重复，或者根本说不清“为什么这道题在这里”。

## 1.2 现有做法与痛点

| 做法 | 问题 |
|---|---|
| 手工组卷 | 2—4 小时；难度、覆盖、配分靠经验；修改成本高 |
| 题库拼题 | 题库覆盖有限；组卷规则与校本大纲不一定一致；解析/评分细则缺失 |
| 通用 AI 直接生成整卷 | 结构漂移（总分、题型、覆盖面）；LaTeX 与选项格式不稳定；失败后整卷重来；来源不可追溯 |
| 通用 AI 只做“题目生成” | 教师仍要手工配分、排版、做答案、做学情；没有闭环 |
| 只看分数 | 学生不知道错因；教师不知道知识点级薄弱点；没有补偿练习 |

## 1.3 本作品的解法

**把“命题”从一次生成，变成一条可校验的流水线。**

1. 教师粘贴大纲或选择示例课程，系统抽取出可命题知识点。
2. 教师用自然语言描述意图；AI 把它解析成可编辑的 `ExamContract`。
3. 服务端校验契约，并由确定性算法编译出题目蓝图；AI 不能改题型、分值、知识点、难度。
4. AI 逐题填充内容；每道题都经过题型格式、选项数量、答案、LaTeX、重复度、评分细则等校验；失败带错误反馈重试。
5. 整卷校验通过后发布；学生作答；客观题规则判分，简答 AI 按 rubric 判分。
6. 班级掌握热力图、薄弱点、AI 学情解读；一键生成只覆盖薄弱点的补偿卷。

## 1.4 边界与不做什么

- 不替教师写教学大纲，不做“自动写申报书/论文”。
- 不预测奖项，不做高利害考试的自动评分。
- 当前版本不做多租户、真实学校数据对接、PDF/DOCX 文件上传（教师可粘贴文本）。
- 默认 mock 模式是内置示例题库，不是通用生成器；任意课程/任意意图需切真实模型。

## 1.5 关键结果

示例课程“高等数学（上）· 期中冲刺”：

| 项目 | 结果 |
|---|---|
| 知识点 | 5 个 |
| 示例试卷 | 6 题 / 100 分 / 2 基础 + 3 中等 + 1 拔高 |
| 演示班级 | 种子示例卷自带 3 份：78、65、94 分；平均 79。新建卷 + 学生 54 分 + 3 份演示班级（视频流程）则为 4 份 / 72.8 / 2 个薄弱点 |
| 示例作答 | 54 / 100；全对 3 题、部分得分 2 题、未得分 1 题 |
| 补偿卷 | 2 或 3 题，只覆盖报告中的薄弱知识点 |

# 2. 意图控制策略

这是本作品最核心的部分：**如何让 AI 生成，但不让 AI 失控。**

## 2.1 五层分离

| 层 | 谁负责 | 能否被 AI 改动 | 产物 |
|---|---|---|---|
| 意图层 | 人类 | — | 自然语言“想考什么” |
| 契约层 | 人类确认 + 服务端校验 | AI 只能提议 | `ExamContract` |
| 蓝图层 | 服务端确定性算法 | 否 | `BlueprintSlot[]` |
| 内容层 | AI | 是 | 题干、选项、答案、解析、评分细则 |
| 发布层 | 服务端三重校验 | 否 | 整卷校验通过才可发布 |

**核心判断**：AI 擅长“写一道题”，不擅长“同时守住总分、题型、知识点覆盖、难度分布、去重、公式与评分细则”。把后者交给服务端的确定性代码，是让 AI 可靠工作的前提。AI 的自由度被压缩到“内容层”，但这不是削弱 AI，而是把 AI 放在最擅长的位置。

## 2.2 自然语言 → 可编辑契约

教师输入示例：

> 出一份 100 分的期中模拟卷：单选题 4 道，每题 10 分；简答题 2 道，每题 30 分。覆盖全部 5 个知识点，难度按基础 30%、中等 50%、拔高 20% 分布；重点考查「极限与连续」和「导数与微分」，不要出现超纲的级数内容。

系统把它解析成：

```json
{
  "totalScore": 100,
  "durationMinutes": 60,
  "questionTypes": [
    { "type": "single", "count": 4, "scoreEach": 10 },
    { "type": "short", "count": 2, "scoreEach": 30 }
  ],
  "difficulty": { "easy": 30, "medium": 50, "hard": 20 },
  "coverage": [
    { "kpId": "kp_limits", "minCount": 1 },
    { "kpId": "kp_derivatives", "minCount": 1 },
    { "kpId": "kp_mvt", "minCount": 1 },
    { "kpId": "kp_indef", "minCount": 1 },
    { "kpId": "kp_def", "minCount": 1 }
  ],
  "excludedKpIds": [],
  "focusKpIds": ["kp_limits", "kp_derivatives"],
  "styleNotes": "题干简洁、计算量适中；选择题四个选项；简答题写出关键步骤；公式统一用 LaTeX。"
}
```

契约不是只读结果：教师可以在表单中修改总分、题型数量/分值、难度百分比、覆盖/重点/排除、风格说明；客户端即时做一次“契约体检”，服务端再做一次严格的语义校验。**AI 提议，教师确认，服务端守门。**

## 2.3 服务端编译蓝图

`compileBlueprint` 的确定性规则：

1. 按 `questionTypes` 顺序展开槽位；
2. 按 `coverage` 顺序分配最少题数；
3. 剩余槽位优先给 `focusKpIds`，否则在非排除知识点间循环；
4. 难度按百分比用最大余数法分配；
5. 生成 6 个槽位（题型、分值、知识点、难度）。

以 30/50/20、6 道题为例：`6 × 30% = 1.8`、`6 × 50% = 3.0`、`6 × 20% = 1.2`；先取 1/3/1，还剩 1 个，按小数余数最大者给“基础”，得到 **2 基础 / 3 中等 / 1 拔高**。同一契约每次编译出同一蓝图，不依赖模型随机性。

## 2.4 三层校验

| 层 | 函数 | 检查内容 |
|---|---|---|
| 契约语义 | `validateContract` | 总分=题型合计；难度合计 100；覆盖/排除/重点冲突；最少题数不超总题数；知识点存在 |
| 单题内容 | `validateGeneratedQuestion` | 题干/答案/解析非空；单选 4 选项、答案 A—D；判断 2 选项；多选字母合法；简答有 rubric；LaTeX 可渲染；选项唯一；题干去重 |
| 整卷结构 | `validateExamStructure` | 缺题；总分；知识点覆盖；难度分布；单题校验状态 |

校验结果不是“控制台警告”，而是用户可见的状态：单题失败显示原因，整卷失败禁止发布。

## 2.5 失败修复与状态提示

生成链路：

```text
AI 生成题目 JSON
  → zod 校验
  → 单题业务校验（题型/答案/LaTeX/重复/rubric）
     ├─ 通过 → 落盘 → SSE question 事件
     └─ 失败 → SSE validation 事件 → 带校验错误重试（最多 2 次）
           └─ 仍失败 → question_failed 事件；不落盘该题；整卷 needs_review
整卷结束 → validateExamStructure → ready / needs_review
```

“带校验错误重试”是本作品与“让 AI 重写一次”的本质区别：重试 Prompt 会明确告诉模型上一版错在哪里，例如“单选题必须正好有 4 个选项”“答案必须是 A/B/C/D 之一”“$ 符号未成对闭合”“题干与第 2 题高度重复”。模型面对的是可执行的问题清单，而不是一句“再来一次”。

前端通过 SSE 展示任务时间线、进度、蓝图、逐题落盘、失败原因与整卷校验；刷新页面会通过 SSE replay 恢复现场。mock 模式只加 320/220/240ms 的演示节奏，方便录屏看清状态流转；真实模型不加人为延迟。

## 2.6 上下文与 Prompt 设计

|  AI 调用 | 上下文 | 约束 | 输出校验 |
|---|---|---|---|
| 大纲解析 | 课程名 + 大纲文本 | 5—8 个知识点、中文、ID 唯一 | zod；重新编号 |
| 意图解析 | 课程知识点列表（ID/标题/摘要）+ 教师原话 | 只能使用给定 ID；题型分值合计=总分；难度合计 100；覆盖/排除/重点不冲突；JSON | zod + `validateContract` |
| 单题生成 | 课程、试卷标题、槽位（题型/分值/知识点/难度）、风格、已有题干、上一轮校验错误 | 只填内容；题型格式；公式用 `$...$`；选项唯一；简答 rubric；JSON | zod + `validateGeneratedQuestion` |
| 短答判分 | 题干、参考答案、评分细则、满分、学生作答 | 0—满分；反馈具体；错因标签限定 | zod + clamp |
| 学情解读 | 人数、平均分、知识点掌握度、薄弱点 | 引用具体数字；给下一步建议 | 失败时回退确定性模板 |

**上下文控制**：每次生成单题时，只带当前槽位、当前课程知识点和最近 8 条题干（用于去重），不把整份大纲、全部历史对话塞进上下文。这样既减少 token，也降低“模型被无关信息带偏”的概率。

## 2.7 人工干预点

- 大纲抽取的知识点可查看；新建课程时需教师确认后保存。
- 自然语言解析出的契约可在表单中逐项修改；客户端即时体检。
- 生成中可查看每道题；失败槽位可整卷重试。
- 发布前必须整卷校验通过。
- 学情报告由教师查看；补偿卷可再次编辑/发布，形成闭环。

## 2.8 与传统“AI 出题”的差异

| 维度 | 通用 AI 直接出题 | 题契 |
|---|---|---|
| 结构 | 模型自由决定 | 服务端编译蓝图 |
| 总分/题型 | 容易漂移 | 契约校验 + 蓝图锁定 |
| 失败处理 | 整卷重来 | 单题定位、带错误重试 |
| 可解释 | 只有题目 | 槽位、来源、校验、版本、尝试次数 |
| 学情 | 无 | 作答 → 掌握度 → 薄弱点 → 补偿卷 |
| 可复现 | 依赖模型随机性 | mock 固定、真实模型可选 |

<div class="page-break"></div>

# 3. 架构设计

## 3.1 技术栈

React 18 + Vite 6 + TypeScript；Express 4 + Node 24；zod；KaTeX；SSE；JSON store；Vitest；Playwright（Chrome）。

## 3.2 模块与数据流

```text
Presentation (React/Vite/KaTeX)
   │ fetch + EventSource
Interface (Express/zod/SSE)
   │
Application
   ├─ contract: validate / compile / validateGenerated / validateExam / remedial
   ├─ generation: 蓝图 → 逐题 AI → 校验 → 重试 → 整卷
   ├─ jobs: 任务/事件/SSE 重放
   ├─ grading: 客观规则 + 短答 Provider + 掌握度 + 解读
   ├─ ai: mock | openai
   └─ db: db.json + jobs.json（原子写）
```

详细目录见 `docs/architecture.md`。核心文件：

- `shared/types.ts`：共享契约/题目/试卷/报告/任务事件；
- `server/src/contract.ts`：意图控制的核心；
- `server/src/generation.ts` + `jobs.ts`：生成现场；
- `server/src/grading.ts`：判分/学情；
- `server/src/ai/openai.ts` + `mock.ts`：Provider；
- `web/src/pages/*`：教师/学生页面。

## 3.3 数据模型

```ts
ExamContract {
  totalScore, durationMinutes,
  questionTypes: [{ type, count, scoreEach }],
  difficulty: { easy, medium, hard },       // 百分比合计 100
  coverage: [{ kpId, minCount }],
  excludedKpIds, focusKpIds, styleNotes
}
BlueprintSlot { index, type, score, kpId, kpTitle, difficulty }
Question { index, type, score, kpId, difficulty, stem, options, answer,
           explanation, rubric, validation, origin, attempts, estimatedMinutes }
Exam { courseId, title, naturalIntent, contract, blueprint, questions,
       status, validation, jobId, kind, parentExamId }
Attempt { examId, studentName, answers, results, totalScore, maxScore, live }
```

## 3.4 生成任务状态机与 SSE

```text
POST /api/exams / /regenerate / /remedial
  → Exam(status=generating) + Job(type=generate-exam)
  → 返回 examId + jobId
  → EventSource /api/jobs/:id/events
  → replay 已有事件 + 订阅新事件
  → status → blueprint → [status → question → validation]* → done
```

事件类型：`status / blueprint / question / validation / question_failed / done / error`。任务与事件持久化在 `data/jobs.json`；服务重启时未完成任务标记 failed，不会假装还在运行。

前端 `ExamStudio` 对 `question` 事件按 `index` 幂等更新，刷新后从 SSE replay 恢复；无 `jobId` 的示例试卷不显示 0% 进度。

## 3.5 判分与学情

- 客观题：服务端归一化后确定性比较；不调用模型。
- 短答：真实模式 AI 按 rubric 判分；mock 模式完全一致直接满分，否则按方法关键词/结果/相似度给比例分；服务端 clamp。
- 学情：按知识点聚合 `earned/possible`；薄弱点为掌握度 <75% 的最多 3 个；班级平均按每份卷子得分率平均。
- 补偿契约：1 个薄弱点 → 1 单选 40 + 1 简答 60；2 个薄弱点 → 2 单选 20 + 1 简答 60；复用同一生成/校验/发布链路。

## 3.6 Provider 抽象与 mock/真实

`AiProvider` 统一了 `analyzeCourse / parseIntent / generateQuestion / gradeShortAnswer / generateInsight`。`mock` 使用内置示例题库与确定性启发式；`openai` 使用任意 OpenAI 兼容接口，JSON 输出经 zod 校验，解析失败会带错误反馈重试一次，再失败由任务层重试。

- `AI_MODE=mock`：无 Key、无网络可复现；界面明确标注“演示引擎/演示题库”。
- `AI_MODE=openai`：需要 `OPENAI_BASE_URL / OPENAI_API_KEY / OPENAI_MODEL`；真实模式失败不会静默伪装成功。
- 已用本地模拟 OpenAI 服务验证适配层：`pnpm test:provider`（6 题、1 次 JSON 重试、判分、学情解读）；真实 Key 端到端需参赛者填入 `.env` 后复测。

## 3.7 持久化与 API

`data/db.json`：courses/exams/attempts；`data/jobs.json`：任务与事件。API 覆盖课程、契约、试卷、发布、作答、个人报告、班级学情、补偿卷与 SSE 任务流。完整 API 表见 `docs/architecture.md`。

## 3.8 对 AI 生成的工程约束

- 服务端编译结构；AI 只填内容；
- AI 输出必须过 zod + 业务校验；
- LaTeX 必须能被 KaTeX 渲染；
- 题干去重；
- 真实模型失败有错误态，不静默降级；
- 所有示例数据/演示班级在 UI 中标注“演示”；
- 不执行 AI 生成的代码/命令；AI 只产出结构化题目 JSON。

<div class="page-break"></div>

# 4. 可复现性论证

## 4.1 确定性 mock 与种子

- `data/db.json` 首次启动写入：1 门示例课程、1 份 6 题示例卷、3 份演示班级作答（78/65/94）。
- mock 引擎无随机数：固定题库、确定性蓝图、确定性判分；同一天同一输入得到同一结果。
- `data/` 删除即可重置；演示班级与示例作答均由公开的 `demoAttempts` 规则生成。

## 4.2 测试与 E2E

```text
$ pnpm test
Test Files  1 passed (1)
Tests       9 passed (9)

$ pnpm e2e
{"ok": true, "liveScore": "54"}
浏览器 console error：0

$ pnpm test:provider
{"ok": true, "mode": "openai", "questions": 6,
 "generateQuestionCalls": 7, "attemptScore": 80}

$ pnpm test:openai   # 可选：真实 Key；需先填 .env
```

- `contract.test.ts`：示例契约、6 槽位蓝图（题型/知识点/难度/分值）、总分不一致拒绝、示例题库覆盖、单题校验、非法 LaTeX、种子校验、演示班级分数、补偿契约。
- `scripts/e2e.mjs`：独立端口 8791 + `data-e2e`，真实 Chrome 走完“解析意图 → 生成 → 发布 → 学生 54 分 → 班级学情 → 补偿卷 → 新建课程”。
- `scripts/testing/fake-openai-test.mjs`：本地模拟 OpenAI 服务，验证真实模式适配层与 JSON 重试。
- `scripts/testing/real-openai-smoke.mjs`：真实 Key 端到端验收脚本（`pnpm test:openai`），待填入 `.env` 后运行；使用独立数据目录，不打印 Key。
- 干净快照：在无 `node_modules/`、`data/`、`dist/` 的 `git archive HEAD` 中完成 `pnpm install --frozen-lockfile → pnpm build → pnpm test → pnpm e2e`；9/9 与 E2E 通过。详见 `docs/REPRO_CLEAN_INSTALL.md`；期间发现并修复 E2E 首屏标题等待竞态（F8）。

## 4.3 Git 演进与真实性

- 7 个模块提交：P01 脚手架、P02 领域类型/题库、P03 契约/种子、P04 Provider、P05 任务/API、P06 前端、P07 测试；`v0.1` 为可运行基线。
- 说明：应用是在 2026-12-25 一个连续的 AI 会话中从 0 跑通的；7 个提交是跑通后按模块整理的快照，时间集中在 21:32。我们没有改写提交时间，也没有把 AI 代码伪装成人类手写；更细的真实执行顺序在原始会话记录与工具调用中。
- 后续文档、Provider 适配层测试、UI 重做与最终回填继续使用新的增量提交；`v1.2` 为提交版 tag（`v1.1` 为 UI 前版本，`v1.0` 为文档阶段 tag）。
- 注意：提交信息里的 `[P01]`—`[P07]` 是模块提交编号；`docs/prompts/P01`—`P04` 是 Prompt 链/视频编号，二者不是一一对应；映射见 `docs/EVOLUTION.md` 第 3 节。

## 4.4 Prompt 证据与原始会话

- `docs/prompts/raw/session-transcript.md`：从 DeepSeek Harness 会话日志导出的脱敏可读记录；包含人类原文（赛题与作品请求、选择方案 A、子智能体询问）、AI 可见回复与人类选择。
- `docs/prompts/raw/session-messages.jsonl`：机器可读消息快照；`initial-brief.md` 为完整首条输入；`build-log.md` 为构建与 7 个真实 Bug 修复记录。
- `docs/prompts/P01—P03`：人类原 Prompt、契约/蓝图迭代、生成/判分/端到端迭代；P02/P03 明确标注为“AI 自主执行迭代”，不冒充人类逐条 Prompt。
- `docs/prompts/P04`（已录制）：2026-12-26 完成 3 条现场 Prompt 链录制，AI 段 2:30 剪入成片；脱敏截图与录屏片段在 `raw/assets/`，三条现场会话的可读记录与过滤后 JSONL 在 `raw/live-sessions/`，完整原始录屏与 `.jsonl.zstd` 保留在本机。未把计划伪装成已发生的人类对话。

## 4.5 10 分钟复现

```bash
git clone https://github.com/kppqwprkmn-afk/Intent2Exam.git
cd Intent2Exam
cp .env.example .env
pnpm install
pnpm build
pnpm start
# http://127.0.0.1:8790
```

Node 24.16 / pnpm 11.28.5 / Windows 11 验证；安装依赖后构建约 2 秒（Vite 1.6s + tsup 0.03s，不含依赖下载）；10 分钟内可完成安装、启动、主流程、单测与 E2E。详细排障见 README。

## 4.6 未验证项与风险

- 本次提交按 mock 演示；真实 OpenAI 兼容 Key 模式保留为可选能力，适配层已用本地模拟服务验证；未用真实 Key 做端到端实测（可选脚本 `pnpm test:openai`）。
- 未做真实教师/学生访谈；示例课程、试卷、演示班级为虚构；真实用户验证是建议补充项。
- 当前不解析 PDF/DOCX；教师需粘贴大纲文本。
- 单进程 JSON store，未做并发压测/多租户/鉴权。
- 生成是逐题落盘的状态流，不是 token 级流式；题目质量仍依赖模型与教师复核。

<div class="page-break"></div>

# 5. 产品体验与关键界面

## 5.1 主流程

工作台 → 开始命题 → 解析意图 → 契约自检 → 生成试卷 → 生成现场 → 发布 → 学生端 → 答题报告 → 班级学情 → 补偿卷。

<figure>
  <img src="../screenshots/02-studio.png" alt="命题工坊" />
  <figcaption>图 1　命题工坊：左侧大纲与知识点，右侧自然语言意图与可编辑契约；客户端即时体检。</figcaption>
</figure>

## 5.2 生成现场

<figure>
  <img src="../screenshots/03-generation.png" alt="生成现场" />
  <figcaption>图 2　生成现场：蓝色面板显示 SSE 任务时间线、进度与命题蓝图；右侧按槽位逐题落盘；单题失败显示原因。</figcaption>
</figure>

## 5.3 学生端与个人报告

<figure>
  <img src="../screenshots/07-attempt.png" alt="答题报告" />
  <figcaption>图 3　个人答题报告：54/100；全对/部分/未得分；知识点掌握条；逐题回看与 AI 判分反馈。</figcaption>
</figure>

## 5.4 班级学情与补偿卷

<figure>
  <img src="../screenshots/08-report.png" alt="班级学情" />
  <figcaption>图 4　班级学情：知识点 × 学生热力图、薄弱点卡、引用具体数字的 AI 学情解读、一键生成补偿卷。</figcaption>
</figure>

## 5.5 设计系统

- 蓝/红/白主色，绿色只用于通过、正确、高掌握等成功状态；无衬线标题与正文；生成现场蓝色面板与白色题目卡对比；
- 状态徽标（生成中/待发布/待复核/已发布）、AI 模式徽标（演示引擎/真实模型/未配置 Key）；
- 空/错/加载态；失败原因列表；打印时隐藏操作栏、保留题目与报告；
- 移动端单栏、表格横向滚动、按钮自动换行。

<div class="page-break"></div>

# 6. 工程质量、验证与安全

## 6.1 类型、校验与测试

- TypeScript strict；`tsc --noEmit` 作为构建一部分；
- API 入参全部经 zod；AI 输出经 zod + 业务校验；
- 9 个单测 + E2E + Provider 适配层测试；真实 Key 验收脚本 `pnpm test:openai`（待填 `.env`）；
- 前端 `QuestionBody` 三模式复用选项/公式/答案渲染；SSE 幂等更新。

## 6.2 安全与数据边界

- 默认绑定 `127.0.0.1`；单用户本地；
- `.env` 在 `.gitignore`；Key 只在服务端；前端不接触 Key；
- 示例课程/试卷/演示班级为虚构；不存真实学校数据；
- AI 只产出结构化 JSON，不执行 AI 生成的代码/命令；
- 真实模型失败有状态；不会静默伪装成功；
- 题目数上限 50；单题重试最多 2 次；成本/延迟可观察。

## 6.3 性能与成本

- 单进程、无原生依赖；构建/启动快；
- mock 零外部调用；真实模式按题调用，避免整卷大 JSON 的重复生成；
- 蓝图/校验在服务端；单题失败只重试该题，不重跑整卷；
- 逐题落盘，刷新/断线可恢复。

## 6.4 已知限制

- 不解析 PDF/DOCX；不支持 OCR；
- 单进程 JSON store，未做多用户/并发/权限；
- 无 token 级流式；无服务端 PDF 导出（浏览器打印）；
- 真实 Key 未用于本次提交，按 mock 演示；
- 未做真实用户访谈；
- 题目/评分仍需教师复核。

<div class="page-break"></div>

# 7. 评审对照

| 维度（权重） | 证据 | 当前边界 |
|---|---|---|
| 过程可复现 25% | 7 个模块提交 + v0.1/v1.6；原始会话/人类原文；P01—P04；9 单测 + E2E + Provider 测试；10 分钟复现；截图；无伪造历史声明 | 7 个提交是跑通后按模块整理的快照；P04 为复盘式录屏，非原始开发会话逐字回放 |
| 实用价值 25% | 教师出卷/学生错因/班级薄弱点的完整闭环；6 题/100 分示例；54 分作答；种子班级 79 / 视频流程 4 份 72.8；补偿卷；打印 | 真实教师/学生访谈待补；示例数据虚构 |
| 方法创新 20% | 五层分离；最大余数难度分配；三层校验；失败修复；SSE；补偿契约；mock/真实可切换；学情解读引用数字 | 无 token 级流式；无对话式命题教练；真实 Key 质量未评估 |
| 工程质量 15% | TS strict、zod、模块解耦、JSON 原子写、SSE 重放、单进程、单测/E2E/Provider 测试、错误态 | 无多用户/并发/鉴权；无 CI 配置；真实 Key 未用于本次提交 |
| 用户体验 15% | 蓝/红/白设计；KaTeX；生成现场；逐题落盘；答题卡；热力图；打印；响应式 | 真实可用性测试待补；题目质量依赖模型 |

## 7.1 创新点总结

1. **契约先行**：不是让 AI 直接写卷，而是先把教师意图固化成可编辑、可校验的契约。
2. **结构锁定**：服务端编译蓝图，AI 只填内容；AI 无法改总分、题型、知识点、难度。
3. **可修复的生成**：单题校验 + 带错误反馈重试 + 整卷校验；失败可见、可定位、可重试。
4. **闭环**：出卷 → 作答 → 判分 → 学情 → 补偿卷；补偿卷复用同一契约/蓝图/校验。
5. **可复现**：确定性 mock + 种子 + 测试 + 原始会话/提交证据；真实模型可选。

<div class="page-break"></div>

# 8. 结论与下一步

题契 Intent2Exam 把“AI 出题”从一次不可控的生成，变成一条可解释、可校验、可修复、可复现的命题流水线。教师保留意图与确认权，AI 负责内容生成，服务端负责结构、校验与状态，学生端与学情端把结果接回教学闭环。

在 48 小时国赛冲刺中，我们选择把有限时间投入到最关键的约束上：**意图控制、结构校验、失败可见、可复现演示、完整闭环**；而不是堆更多页面或功能。当前作品已具备可运行的全栈闭环、可复现的 mock 演示、真实 Provider 适配层、单测/E2E/Provider 测试与真实的 Prompt/构建证据。下一步：

1. 用真实 OpenAI 兼容 Key 复测真实模式的内容质量与稳定性；
2. 补 PDF/DOCX 大纲解析、教师题库与人工编辑题目；
3. 补多用户/并发存储、鉴权、云端部署；
4. 做真实教师/学生可用性验证，完善题目难度与评分校准；
5. 已把视频中的 3 条现场 Prompt 链脱敏素材补入 `docs/prompts/raw/assets/`；旁白已补录，字幕仍保留在成片中。

> 契约负责结构，AI 负责内容，校验负责底线，证据负责可复现。

<div class="page-break"></div>

# 附录 A　复现命令与测试结果

```bash
# 环境：Node >= 20, pnpm >= 9
pnpm install
pnpm build
pnpm start
# http://127.0.0.1:8790

pnpm test          # 9 个单测
pnpm e2e           # 独立 8791 + data-e2e + Chrome 全链路
pnpm test:provider # 本地模拟 OpenAI 服务，验证真实模式适配层
pnpm test:openai   # 可选：真实 Key；先按 docs/REAL_MODEL_TEST.md 填 .env
```

```text
Test Files  1 passed (1)
Tests       9 passed (9)
E2E          {"ok": true, "liveScore": "54"}
Provider     {"ok": true, "mode": "openai", "questions": 6,
              "generateQuestionCalls": 7, "attemptScore": 80}
浏览器 console error：0
```

真实模式：

```bash
cp .env.example .env
# AI_MODE=openai
# OPENAI_BASE_URL=https://api.deepseek.com/v1
# OPENAI_API_KEY=...
# OPENAI_MODEL=deepseek-chat
pnpm start
```

# 附录 B　关键文件、提交与证据索引

| 内容 | 位置 |
|---|---|
| 10 分钟复现与产品说明 | `README.md` |
| 架构细节/API | `docs/architecture.md` |
| Prompt 索引与三条链 | `docs/prompts/README.md`、`P01—P04` |
| 原始会话/首条赛题/构建记录 | `docs/prompts/raw/` |
| 真实模型验收 | `docs/REAL_MODEL_TEST.md`、`pnpm test:openai` |
| 演进记录/未采纳建议/失败修复 | `docs/EVOLUTION.md` |
| 评审对照 | `docs/competition-mapping.md` |
| 原始截图 | `screenshots/` |
| 测试/验收 | `server/src/contract.test.ts`、`scripts/e2e.mjs`、`scripts/testing/fake-openai-test.mjs` |
| 可运行基线 | 提交 `f188a99` / tag `v0.1` |
| 提交版 | tag `v1.2` |

> 仓库/视频链接与指导教师由参赛者最终确认；本报告中的示例数据均为虚构演示数据。
