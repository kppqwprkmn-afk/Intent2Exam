# 题契 Intent2Exam｜把命题意图，写进一张可校验的卷子

> 全国高校 Vibe Coding 开发挑战赛 · 国赛作品  
> 组别：A 组　姓名：潘欣微　学校：广州理工学院  
> 版本：`v0.1` 可运行基线（2026-12-25）→ `v1.6` 提交版  
> 仓库：[kppqwprkmn-afk/Intent2Exam](https://github.com/kppqwprkmn-afk/Intent2Exam)　技术文档：`docs/technical-report.pdf`　演示视频：`video/Intent2Exam-demo.mp4`（7:50，字幕已烧录）  
> Git 提交历史中文索引：[docs/git-history-zh.md](docs/git-history-zh.md)
> 国赛作品介绍（提交版）：[docs/submission-introduction.md](docs/submission-introduction.md)
> 开发 AI：DeepSeek Harness（`deepseek-flash`）　运行时 AI：mock 演示引擎 / OpenAI 兼容接口（DeepSeek、OpenAI、通义千问等）

![题契工作台](screenshots/01-dashboard.png)

## 0. 一句话

**教师用自然语言描述“想考什么”，系统把它编译成可编辑、可校验的命题契约；AI 只负责填充内容，题型、分值、知识点和难度由服务端锁定。**

这不是“让 AI 随便出一套题”，而是一条可审计的命题流水线：

```text
大纲/知识点 → 自然语言意图 → ExamContract（可编辑）
→ 服务端编译题目蓝图（题型/分值/知识点/难度）
→ AI 逐题生成 → 单题校验 → 失败修复 → 整卷校验
→ 发布 → 学生作答 → 客观题规则判分 + 简答题 AI 按 rubric 判分
→ 班级掌握热力图 → 薄弱点 → 一键生成补偿卷
```

## 1. 它在解决什么问题

| 角色 | 现在怎么做 | 真实痛点 |
|---|---|---|
| 高校教师 / 助教 | 手工出卷、从题库拼题、用通用 AI 生成后逐题改 | 出一份覆盖面、难度、分值都合理的卷子要 2—4 小时；通用 AI 出题“像题但不贴大纲、不可控、不可溯源”；公式排版和评分细则还要返工 |
| 学生 | 做完卷子只拿到一个分数 | 不知道错在哪个知识点，也没有针对薄弱点的下一步练习 |
| 课程负责人 | 看平均分、及格率 | 看不到班级在具体知识点上的掌握结构，不知道下一节课该补什么 |

题契把“命题意图”变成一份**结构化的契约**，再把“出题”变成**可校验、可失败、可修复的流水线**；学生作答后，错因和知识点聚合回学情报告，教师可以一键生成只覆盖薄弱点的补偿练习。

**它不做什么**：不替教师写教学大纲；不预测奖项；不做多租户/真实学校数据对接；当前版本不解析 PDF/DOCX 文件（教师可粘贴大纲文本）。

## 2. 评审 3 分钟路径

1. 打开 `http://127.0.0.1:8790`。首页看一句话定位和“契约预览”。
2. 点击 **开始命题** → 进入示例课程 → 点击 **解析为契约** → 检查契约字段 → 点击 **生成试卷**。
3. 进入 **生成现场**：左侧是 SSE 任务时间线与命题蓝图；右侧的 6 个槽位逐题被 AI 填满；单题校验失败会显示原因并自动重试；结束后整卷校验。
4. 点击 **发布试卷** → **进入学生端** → 点击 **演示：填入示例作答** → **提交答卷** → 看到 `54 / 100` 的个人报告。
5. 点击 **班级学情** → 点击 **补充演示班级** → 查看热力图、薄弱点和 AI 解读 → 点击 **AI 生成补偿卷** → 看到 3 道针对性练习。
6. 给老师/评审的材料：先看 [两页总览](docs/teacher-overview.pdf)，再看 [技术报告](docs/technical-report.pdf) 与 [10 张截图](screenshots/)；分镜和录制素材在 [video/](video/)。

> 默认 `AI_MODE=mock`：不需要任何 Key、不需要联网即可走通上述全部流程。界面明确标注“演示引擎/演示题库”，不把 mock 说成真实大模型。

## 3. 10 分钟极速复现

### 3.1 环境要求

| 依赖 | 版本 | 说明 |
|---|---|---|
| Node.js | ≥ 20（验证：24.16.0） | 运行前后端、构建、测试 |
| pnpm | ≥ 9（验证：11.28.5） | 包管理 |
| Chrome / Edge | 任意现代版本 | 仅 `pnpm e2e` 截图测试需要 |
| Python / 数据库 / Docker | 不需要 | 单进程 + `data/*.json` |
| API Key | 不需要 | 默认 mock；真实模型可选 |

### 3.2 启动命令

```bash
git clone https://github.com/kppqwprkmn-afk/Intent2Exam.git
cd Intent2Exam
cp .env.example .env   # 可选；默认 mock 不需要改
pnpm install
pnpm build
pnpm start
# 打开 http://127.0.0.1:8790
```

Windows PowerShell：

```powershell
git clone https://github.com/kppqwprkmn-afk/Intent2Exam.git
cd Intent2Exam
Copy-Item .env.example .env
pnpm install
pnpm build
pnpm start
```

开发模式（可选）：`pnpm dev`，API 在 8790，Vite 在 5173；前端通过 `/api` 代理到 8790。

### 3.3 环境变量

| 变量 | 必需 | 默认 | 说明 |
|---|---|---|---|
| `PORT` | 否 | `8790` | 服务端口 |
| `AI_MODE` | 否 | `mock` | `mock` 演示引擎；`openai` 真实模型 |
| `OPENAI_BASE_URL` | 真实模式必需 | `https://api.openai.com/v1` | 任意 OpenAI 兼容接口；DeepSeek 填 `https://api.deepseek.com/v1` |
| `OPENAI_API_KEY` | 真实模式必需 | 空 | 不提交到仓库 |
| `OPENAI_MODEL` | 否 | `gpt-4o-mini` | 例：`deepseek-chat`、`qwen-plus` |
| `OPENAI_TIMEOUT` | 否 | `60000` | 单次模型请求超时（毫秒） |
| `DATA_DIR` | 否 | `./data` | JSON 持久化目录 |

- `.env.example` 只放占位值；`.env` 已写入 `.gitignore`。
- `AI_MODE=openai` 但没有 Key 时，服务端会回退到 mock 并在日志/徽标中提示“未配置 Key”。
- 真实模式：复制 `.env.example` 为 `.env`，填好 Key 与 Base URL，重启 `pnpm start`；顶栏徽标变为“真实模型 · 模型名”，题目卡片来源变为“AI 生成”。
- 找不到 `.env.example`：双击仓库根目录的 `填真实模型Key.bat`，它会生成 `.env` 并打开记事本；说明见 [真实模型配置说明.md](真实模型配置说明.md)。
- 真实模式失败时不会静默伪装成功：解析/判分失败会显示错误；生成任务会标记失败题目并允许重试。
- 真实模式验收：见 `docs/REAL_MODEL_TEST.md`；填好 `.env` 后可运行 `pnpm test:openai`（会消耗 API 额度，不打印 Key）。

### 3.4 演示数据与重置

- 首次启动自动写入：`data/db.json`（示例课程、6 题示例试卷、3 份演示班级作答）和 `data/jobs.json`（任务记录）。
- 重置：停止服务，删除 `data/` 再重启。`data-e2e/` 是 E2E 测试专用目录，可单独删除。
- 示例内容为虚构的“高等数学（上）· 期中冲刺”，不涉及真实学校、教师或学生数据。

### 3.5 测试与自检

```bash
pnpm build        # tsc --noEmit + Vite + tsup
pnpm test         # 9 个契约/种子单测
pnpm e2e          # 启动独立 mock 服务（8791），真实 Chrome 走完整链路
pnpm test:provider # 本地模拟 OpenAI 服务，验证真实模式适配层/JSON 重试/判分/学情
pnpm test:openai   # 可选：真实 Key 的端到端验收；需先填 .env，会消耗 API 额度
# 文档/视频素材重建（通常只在改版时执行）
pnpm build:report   # 21 页技术报告 PDF
pnpm build:overview # 2 页老师总览 PDF
pnpm build:cards    # 3 张 1920×1080 视频字卡
pnpm build:contact  # 1920×1080 b-roll 截图索引
```

预期：

```text
Test Files  1 passed (1)
Tests       9 passed (9)
E2E          {"ok": true, "liveScore": "54"}
Provider     {"ok": true, "mode": "openai", "questions": 6, "generateQuestionCalls": 7, "attemptScore": 80}
浏览器 console error：0
```

`pnpm e2e` 使用独立端口 8791 和 `data-e2e/`，不会污染 `data/`；它需要 `pnpm build` 先生成 `server/dist` 与 `web/dist`。如果 Chrome 不在默认路径，编辑 `scripts/e2e.mjs` 的 `CHROME` 变量。

`pnpm test:provider` 是一个**测试替身**（`scripts/testing/fake-openai-test.mjs`）：在 8792 启动应用、8794 启动假的 OpenAI 兼容服务，验证真实模式的 `/courses/analyze → /intent → /exams → 生成 → 发布 → 作答 → 学情`。它故意让第一次题目生成返回非 JSON，确认 Provider 的 JSON 重试生效；`generateQuestionCalls: 7` 即 6 题 + 1 次重试。它不是产品运行时，不会在视频里冒充真实模型。

`pnpm test:openai` 是**真实 Key**的端到端验收（可选，会消耗 API 额度）：先按 `docs/REAL_MODEL_TEST.md` 填好 `.env`，再运行。脚本不打印 Key，使用独立 `data-real-smoke/`，不会污染演示数据。

干净快照验证记录见 [docs/REPRO_CLEAN_INSTALL.md](docs/REPRO_CLEAN_INSTALL.md)：从 `git archive HEAD`（无 `node_modules/`、`data/`、`dist/`）执行 install/build/test/e2e，9/9 与 E2E 均通过；其中发现并修复了 E2E 首屏标题等待竞态（F8）。

### 3.6 预期结果

| 检查项 | 预期 |
|---|---|
| 示例试卷 | 6 题 / 100 分 / 5 个知识点 / 2 基础 + 3 中等 + 1 拔高 |
| 演示班级 | 种子示例卷自带 3 份：78、65、94 分；平均 79；薄弱点 3 个。若新建卷 + 学生 54 分 + 3 份演示班级（视频流程），则为 4 份 / 平均 72.8 / 薄弱点 2 个 |
| 示例作答 | 54 / 100；全对 3 题、部分得分 2 题、未得分 1 题 |
| 补偿卷 | 2 或 3 题；只覆盖报告中的薄弱知识点 |
| 浏览器 | 无 console error |

### 3.7 常见问题

- **`pnpm install` 报 `ERR_PNPM_IGNORED_BUILDS` / esbuild 被拦截**：运行 `pnpm approve-builds --all`，再执行 `pnpm install`。本仓库在 `pnpm-workspace.yaml` 中为 esbuild 配置了 `allowBuilds`，pnpm 11 下应自动允许。
- **端口 8790 被占用**：`PORT=8899 pnpm start`；如果使用 `pnpm dev`，同时修改 `web/vite.config.ts` 的代理端口。
- **没有 API Key**：保持 `AI_MODE=mock`；所有功能可演示。真实模型只影响内容生成/判分质量，不影响契约结构。
- **想清空演示数据**：删除 `data/` 后重启。
- **`pnpm e2e` 找不到 Chrome**：安装 Chrome，或修改 `scripts/e2e.mjs` 中的 `CHROME`。
- **Node 版本不对**：使用 Node 20/22/24；本项目用 Node 24.16 验证。
- **Windows 路径问题**：建议克隆到不含中文和空格的短路径。

## 4. 产品闭环与界面

### 4.1 命题工坊：自然语言 → 契约

![命题工坊](screenshots/02-studio.png)

- 左侧读课程大纲与知识点；右侧接收教师意图。
- “解析为契约”调用 AI，把“100 分、单选 4 道每题 10 分、简答 2 道每题 30 分、难度 30/50/20、重点考极限与导数”变成可编辑结构。
- 客户端即时契约体检 + 服务端语义校验；总分、难度、覆盖、排除、重点任一不自洽都会明确阻止生成。

### 4.2 生成现场：契约蓝图 + 逐题落盘

![生成现场](screenshots/03-generation.png)

- 左侧蓝色面板：SSE 任务时间线、进度、命题蓝图；右侧按蓝图槽位逐题出现。
- 单题校验失败会显示原因（如选项数量、答案格式、LaTeX 不闭合、与已有题重复），并按反馈重试；失败槽位保留“生成失败”状态。
- 整卷校验检查：缺题、总分、知识点覆盖、难度分布；校验不通过不能发布。

### 4.3 学生作答与个人报告

![学生端](screenshots/06-practice.png)

![答题报告](screenshots/07-attempt.png)

- 学生视角：单选/判断/多选/简答；客观题规则引擎判分，简答题由 AI 按 rubric 判分（mock 模式用确定性启发式，界面标注“演示引擎”）。
- 报告：总分、全对/部分/未得分、逐题反馈、错因标签、知识点掌握条；简答题展示参考答案、评分细则与解析。

### 4.4 班级学情与补偿卷

![班级学情](screenshots/08-report.png)

![补偿卷](screenshots/09-remedial.png)

- 热力图按知识点 × 学生聚合；颜色越深掌握越高。
- 薄弱点由聚合掌握度自动选出；AI 解读引用具体数字（人数、平均分、掌握率）。
- “AI 生成补偿卷”调用同一套契约编译器：1 个薄弱点生成 1 单选 40 + 1 简答 60；2 个薄弱点生成 2 单选 20 + 1 简答 60；目标总分 100，时长 30 分钟。

### 4.5 新建课程

![新建课程](screenshots/10-new-course.png)

- 粘贴大纲 → AI 解析知识点 → 教师确认 → 保存课程。
- 当前版本以文本粘贴为主，不解析 PDF/DOCX；示例课程可直接用于演示。

## 5. 意图控制与架构

### 5.1 三层分离：意图 / 契约 / 内容

| 层 | 谁负责 | 可否被 AI 改动 | 产物 |
|---|---|---|---|
| 意图层 | 人类 | — | 自然语言“想考什么” |
| 契约层 | 人类确认 + 服务端校验 | AI 只能提议，不能直接决定 | `ExamContract`（总分、时长、题型、难度、覆盖、排除、重点、风格） |
| 蓝图层 | 服务端确定性算法 | 否 | `BlueprintSlot[]`（题型、分值、知识点、难度） |
| 内容层 | AI | 是 | 题干、选项、答案、解析、评分细则 |
| 发布层 | 服务端校验 | 否 | 整卷校验通过后才允许发布 |

**关键设计**：AI 不决定“考什么结构”，只填“这道题的内容”。即使 AI 输出漂移，题型、分值、知识点、难度也不会被改坏；失败可以逐题重试。

### 5.2 难度分配：最大余数法

`compileBlueprint` 按契约的题型顺序展开槽位，先满足覆盖要求，再按重点/活跃知识点分配剩余槽位；难度按百分比用最大余数法取整。示例 30/50/20 在 6 道题时严格得到 2/3/1，而不是随机取整。

### 5.3 三层校验

1. **契约语义校验**（`validateContract`）：总分 = 题型合计；难度合计 100；覆盖/排除/重点不冲突；覆盖最少题数不超过题数；知识点存在。
2. **单题内容校验**（`validateGeneratedQuestion`）：题型格式、选项数量、答案格式、LaTeX 可渲染、与已有题不重复、简答评分细则存在。
3. **整卷结构校验**（`validateExamStructure`）：缺题、总分、知识点覆盖、难度分布、单题校验状态。

### 5.4 失败修复链路

```text
AI 生成 → JSON/zod 校验 → 单题校验
  ├─ 通过 → 落盘 → SSE question 事件
  └─ 失败 → SSE validation 事件 → 带校验错误重试（最多 2 次）
        └─ 仍失败 → question_failed 事件；题目不落盘，整卷标记 needs_review
整卷结束 → validateExamStructure → ready / needs_review → 发布前再检查
```

### 5.5 架构图

```text
┌──────────────────────────────────────────────────────────────┐
│ Browser · React 18 + Vite + TypeScript + KaTeX              │
│ Dashboard / Studio / ExamStudio / Practice / Report         │
└──────────────────────────┬───────────────────────────────────┘
                           │ /api + SSE
┌──────────────────────────▼───────────────────────────────────┐
│ Express 4                                                    │
│ routes + zod + SSE + static web/dist                        │
│ contract(validate/compile) · generation(job) · grading      │
│ jobs(SSE replay) · db(JSON) · AI provider(mock|openai)      │
└───────────────┬──────────────────────────────┬───────────────┘
                │                              │
        data/db.json + jobs.json       OpenAI-compatible /v1
```

### 5.6 数据模型（核心）

```ts
ExamContract {
  totalScore, durationMinutes,
  questionTypes: [{ type, count, scoreEach }],
  difficulty: { easy, medium, hard },        // 百分比，合计 100
  coverage: [{ kpId, minCount }],
  excludedKpIds, focusKpIds, styleNotes
}
BlueprintSlot { index, type, score, kpId, kpTitle, difficulty }
Question { index, type, score, kpId, difficulty, stem, options, answer, explanation, rubric, validation, origin, attempts }
Exam { contract, blueprint, questions, status, validation, jobId }
Attempt { studentName, answers, results, totalScore, maxScore, live }
```

完整类型见 `shared/types.ts`；架构细节见 `docs/architecture.md`；技术报告见 `docs/technical-report.pdf`。

## 6. 可复现性证据

- **Git**：7 个模块提交（P01—P07）覆盖脚手架、领域类型、契约/种子、AI Provider、生成/判分/API、前端、测试；`v0.1` 为可运行基线。后续文档、验证、身份回填与 UI 重做继续以新的小提交推进，`v1.6` 为提交版 tag（`v1.5` 为旁白版，`v1.4` 为字幕简化版，`v1.3` 为视频补入版，`v1.2` 为视频补入前版本，`v1.1` 为 UI 前版本，`v1.0` 为文档阶段 tag）。
- **编号说明**：提交信息里的 `[P01]`—`[P07]` 是模块提交编号；`docs/prompts/P01`—`P04` 是 Prompt 链/视频编号，两者不是一一对应；映射见 `docs/EVOLUTION.md` 第 3 节。
- **原始 Prompt**：`docs/prompts/raw/` 包含脱敏的会话消息、首条赛题输入、构建记录与导出说明；原始会话 `.jsonl.zstd` 保留在参赛者本机，评审可索取。三条核心链的快速核对表见 `docs/prompts/README.md` 顶部。
- **测试**：`server/src/contract.test.ts` 覆盖契约、蓝图、种子、补偿卷；`scripts/e2e.mjs` 覆盖真实 Chrome 全链路（9 个单测 + E2E）。
- **10 分钟复现**：见第 3 节；本机验证 Node 24.16 / pnpm 11.28.5 / Windows 11。
- **截图**：`screenshots/01-dashboard.png` ~ `10-new-course.png` 为真实浏览器截图；`scripts/visual-check.mjs` 可复跑。
- **可复现的 mock**：无随机数、内置题库、固定示例课程/试卷/班级数据；删 `data/` 即可重置。

> 说明：本作品是在 2026-12-25 一个连续的 AI 会话中从 0 跑通的应用；7 个模块提交是在应用跑通后按模块整理的快照，提交时间集中在 21:32，没有改写时间或伪造历史。更细的真实开发顺序见 `docs/prompts/raw/`。这一“48 小时 Vibe Coding 冲刺”的真实节奏本身也是作品过程的一部分。

## 7. 评分映射

| 维度（权重） | 本作品的证据 |
|---|---|
| 过程可复现性与演进链路（25%） | 7 个模块提交 + v0.1/v1.2；真实会话日志（含人类原文与 AI 回复）；三条核心链映射、Prompt 链与构建记录；9 个单测 + E2E；10 分钟复现；截图；无伪造历史声明 |
| 解题有效性与实用价值（25%） | 教师出卷/学生错因/班级薄弱点的完整闭环；示例课程 6 题 100 分；示例作答 54 分；种子班级平均 79 / 视频流程 4 份平均 72.8；薄弱点→补偿卷；可打印/PDF |
| 方法创新性与意图控制（20%） | “意图 → 契约 → 蓝图 → 内容 → 校验”分层；最大余数难度分配；三层校验；失败逐题修复；SSE 状态；mock/真实模型可切换 |
| 工程质量与架构设计（15%） | TypeScript strict；zod；契约/生成/判分/Provider 解耦；JSON store 原子写；SSE 重放；单进程交付；错误态；单测 + E2E |
| 用户体验与产品精细度（15%） | 蓝/红/白设计系统 + 绿色成功状态；KaTeX 公式；逐题落盘的生成现场；失败原因；学生答题卡；掌握热力图；打印样式；响应式 |

## 8. AI 使用声明

- **开发 AI**：DeepSeek Harness（`deepseek-flash`）；人类通过会话给出任务、约束、方向选择与验收。
- **运行时 AI**：默认 mock 演示引擎（无 Key/无网络可复现）；可选 OpenAI 兼容接口（DeepSeek/OpenAI/通义千问等），用于大纲解析、意图解析、题目生成、短答判分、学情解读。
- **AI 参与环节**：领域建模、契约编译器、mock/真实 Provider、SSE 任务、判分/学情、全栈 UI、测试、E2E、文档初稿。
- **人类负责环节**：赛题理解、选题决策、48 小时时间约束、放弃旧作品从零新建、真实模型/演示模式边界、最终验收与提交；报名、缴费、组别与身份信息由参赛者本人确认。
- **过程记录**：`docs/prompts/` 与 `docs/prompts/raw/`；视频中的 AI 协同段为 2026-12-26 的 DSH 现场录屏，脱敏截图与录屏片段见 `docs/prompts/raw/assets/`，三条现场会话的可读记录与过滤后 JSONL 见 `docs/prompts/raw/live-sessions/`。

## 9. 已知限制与下一步

- 当前不支持 PDF/DOCX 文件上传；教师可粘贴大纲文本；下一步可接 `mammoth` / `pdf-parse`。
- mock 模式是内置示例题库，不是通用生成器；任意课程/任意意图需切真实模型。
- 本次提交按 mock 演示；真实模型模式是可选能力，适配层已通过本地模拟 OpenAI 服务验证（`pnpm test:provider`，6 题、1 次 JSON 重试、判分、学情解读），并提供 `pnpm test:openai`；未用真实 Key 做端到端实测。
- 单进程 JSON 存储，面向本机单用户；未做并发压测、鉴权、多租户与云端部署。
- 未做真实教师/学生访谈；示例课程、演示班级为虚构数据。真实用户验证是提交前建议补充项。
- 题目生成是“逐题完成再落盘”的状态流，不是 token 级流式；题目失败不会静默消失。
- 打印/PDF 依赖浏览器打印；没有服务端 PDF 导出。

## 10. 提交前确认

1. GitHub Public 仓库已推送；确认链接在无痕窗口可访问，且最新 tag 与视频版本一致。
2. 组别/姓名/学校已填；组别必须与学籍匹配。
3. 7:50 演示视频已剪入 `video/Intent2Exam-demo.mp4`，已补录旁白并烧录字幕；保留同一时间点与字幕底稿。
4. DSH 脱敏截图/录屏与 3 条 Prompt 链已放入 `docs/prompts/raw/assets/` 与 `docs/prompts/raw/live-sessions/`；完整原始录屏与原始 `.jsonl.zstd` 保留在本机。
5. 编辑 `docs/technical-report.md` 封面身份信息后执行 `pnpm build:report`，生成/更新 `docs/technical-report.pdf`（≤30 页）。
6. 确认国赛报名、缴费、组别；按官方个人中心的精确截止时间提交。
7. 提交前逐项对照 `SUBMISSION.md`。

## 11. 许可与第三方

- 代码许可：MIT（见 `LICENSE`）。
- 依赖：React、Vite、TypeScript、Express、zod、KaTeX、lucide-react、tsup、tsx、Vitest、Playwright 等，均为公开基础库。
- 示例课程、题目、演示班级为原创虚构内容，仅用于演示；没有引入已有开源项目的业务代码。
- 题目中的数学内容为示例教学材料；实际使用请由教师复核。
