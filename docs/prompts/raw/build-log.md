# 构建记录 · 从 0 到 Intent2Exam

> 本文件是开发过程的审计摘要。原始人类/AI 消息见 [session-transcript.md](session-transcript.md)，机器可读消息见 [session-messages.jsonl](session-messages.jsonl)。
> 开发工具：DeepSeek Harness（`deepseek-flash`）；开发日期：2026-12-25。
> 注：本记录止于 2026-12-25 的开发阶段；视频、旁白与三条现场会话已在 2026-12-26 的 P19—P22 补入，当前状态见仓库 README 与 P04。

## 1. 时间线（真实）

| 时间（2026-12-25） | 事件 |
|---|---|
| 20:37 | 收到官方赛题与作品请求；AI 给出三案并询问方向 |
| 20:50 | 人类选择方案 A，并明确“放弃旧作品、从零新建” |
| 20:50—21:30 | AI 连续完成：契约编译器、JSON store、示例种子、mock/OpenAI Provider、SSE 生成任务、判分/学情、全栈 UI、单测与 E2E |
| 21:32 | 应用跑通后，按模块整理为 7 个提交（P01—P07）；打 `v0.1` |
| 21:4x 起 | 继续补充 README、Prompt 证据、技术文档、视频脚本与提交检查 |

> 7 个模块提交是“应用跑通后按模块整理”的快照，时间集中在 21:32；没有改写提交时间，也没有把 AI 代码伪装成人类手写。开发顺序的更细证据是会话日志、工具调用与测试输出。

## 2. 模块提交

> 本表的 `P01`—`P07` 是提交编号（与提交信息一致）；`docs/prompts/P01`—`P03` 是功能迭代链编号，两者不是一一对应。映射见 `docs/EVOLUTION.md` 第 3 节。

| 提交 | Prompt | 内容 | 主要文件 |
|---|---|---|---|
| `3ab6b9f` | P01 | 工作区、构建链路、环境模板、示例大纲、许可证 | `package.json`、`pnpm-workspace.yaml`、`web/vite.config.ts`、`samples/` |
| `db264f3` | P02 | 共享契约类型、示例课程/题库、zod 校验、配置与工具 | `shared/types.ts`、`server/src/fixtures.ts`、`server/src/schemas.ts` |
| `f08a741` | P03 | 契约校验、最大余数难度分配、蓝图编译、种子与演示班级 | `server/src/contract.ts`、`seed.ts`、`demoAttempts.ts`、`db.ts` |
| `1244923` | P04 | mock 演示引擎与 OpenAI 兼容 Provider；`chatJson` 泛型修复；短答完全一致给满分 | `server/src/ai/` |
| `fba71b8` | P05 | 后台任务/SSE、逐题生成与重试、客观/主观判分、学情、REST API；`/api/sample` 返回 `examId` | `jobs.ts`、`generation.ts`、`grading.ts`、`routes.ts`、`index.ts` |
| `bb2a237` | P06 | 纸墨设计系统、工作台、命题工坊、生成现场、学生端、答题报告、班级学情、新建课程弹窗 | `web/src/` |
| `f188a99` | P07 | 9 个契约/种子单测、Playwright 全链路 E2E、验收截图 | `contract.test.ts`、`scripts/e2e.mjs`、`screenshots/` |
| `0701ff8` | P08 | README、Prompt 索引、EVOLUTION、技术文档、视频脚本、Provider 适配层测试 | `docs/`、`README.md`、`scripts/testing/` |
| tag `v1.0` | P09 | 最终回填：P08 hash、报告 tag 行、视频脚本文档 hash；用户身份/视频仍待补 | `docs/` |
| `c5a2698` | P10 | 身份回填；真实 Key 验收脚本 `pnpm test:openai` 与说明 | `docs/REAL_MODEL_TEST.md`、`scripts/testing/` |
| tag `v1.1` | P11 | 版本号、报告 tag、EVOLUTION 最终回填 | `docs/`、`README.md` |
| `ce62b5a` | P12 | 视频字卡：开场/AI 复盘说明/片尾 | `video/cards/` |
| `046df6b` | P13 | b-roll 截图索引、7:50 剪辑时间线 | `video/contact-sheet.png`、`video/EDITING.md` |
| `ee6db1a` | P14 | 干净快照 install/build/test/e2e；修复 E2E 首屏标题等待竞态（F8） | `scripts/e2e.mjs`、`docs/REPRO_CLEAN_INSTALL.md` |
| P15（本批） | P15 | 按 7:50 分镜生成字幕底稿 | `scripts/build-video-subtitles.mjs`、`video/subtitles.srt` |
| `aea69d7` | P16 | 可见的真实模型配置入口与批处理 | `真实模型配置说明.md`、`填真实模型Key.bat` |
| `e65460b` | P17 | 修正 raw 会话记录的视频脚本链接 | `docs/prompts/raw/session-transcript.md` |
| P18（本批） | P18 | 蓝/红/白 + 绿色成功状态；页面简化；报告/两页总览/视频字卡/截图索引统一 | `web/src/`、`screenshots/`、`docs/`、`video/`、`scripts/` |

## 3. 真实修复记录

### F1 · OpenAI Provider 泛型返回 `unknown`

- 现象：`node node_modules/typescript/bin/tsc --noEmit` 在 `server/src/ai/openai.ts` 报 `content`/`raw`/`result` is of type `unknown`，`analyzeCourse/parseIntent/generateQuestion/gradeShortAnswer` 的返回值都无法推断。
- 根因：`chatJson<T>` 使用 `ZodType<T>`，`z.preprocess` 包装后的 schema 推断不出输出类型。
- 修复：改为 `chatJson<T extends z.ZodTypeAny>(..., schema: T, ...): Promise<z.infer<T>>`，返回时 `parsed.data as z.infer<T>`；对 intent 结果显式落为 `ExamContract`。
- 验证：`tsc --noEmit` 通过；`pnpm test` 9/9。

### F2 · `/api/sample` 缺少 `examId`

- 现象：`GET /api/sample` 返回 `{ courseId, intent, contract }`，`examId` 为空；工作台「查看示例试卷」入口无法稳定显示。
- 根因：路由返回对象漏字段。
- 修复：补 `examId: SAMPLE_EXAM_ID`。
- 验证：`GET /api/sample` 返回 `examId=exam_calculus_midterm`；E2E 可进入示例试卷。

### F3 · mock 短答“完全一致”只得 75%

- 现象：学生提交与参考答案完全相同的短答，`gradeWithHeuristic` 因没有“关键步骤”关键词只给 0.75 满分；示例作答总分不稳定。
- 根因：判分器先找方法关键词，再找结果数字；参考答案本身可能只是最终结果。
- 修复：在归一化后先判断 `studentAnswer === referenceAnswer`，相等直接满分；保留客观题规则判分与部分分逻辑。
- 验证：`pnpm e2e` 中示例作答稳定为 `54/100`；`contract.test.ts` 与 E2E 均通过。

### F4 · 示例种子试卷显示 0% 进度

- 现象：打开的示例试卷没有后台任务，左侧却显示 0% 进度条和空时间线。
- 修复：无 `jobId` 时不渲染进度条与时间线；真实生成任务仍显示 SSE 进度、蓝图、逐题结果与失败校验。
- 验证：修复后示例页不显示进度/时间线；真实生成任务显示 SSE 进度（`screenshots/03-generation.png`、`04-exam-ready.png`）。

### F5 · E2E 选择器精确匹配

- 现象：`getByRole('link', { name: '班级学情' })` 同时匹配“返回班级学情”和“班级学情”。
- 修复：改为 `exact: true`。这是测试代码问题，不是产品 Bug。
- 验证：E2E 第二次运行通过。

### F6 · 演示作答中的 `x^2` 被误判为结果 2

- 现象：演示作答 q5 写成“原函数为 x^2+x，代入上下限得 1”，mock 判分把指数 `2` 当成最终结果 `2`。
- 修复：改为“原函数求对，代入上下限后算成了 1”，避免指数与结果数字混淆；示例作答稳定 54 分。
- 验证：`pnpm e2e` 的 `liveScore === "54"`。

### F7 · mock 生成节奏与演示可见性

- 现象：mock 题库几乎瞬时返回，录屏时看不到逐题状态流转。
- 修复：仅 mock 模式在每题前后加入 320/220/240ms 的演示节奏；真实模型不加任何人为延迟。
- 验证：`screenshots/03-generation.png` 显示 37% 进度与 2/6 题已落盘。

### F8 · 干净快照下 E2E 首屏 h1 竞态

- 现象：把 `git archive HEAD` 解压到无 `node_modules/`、`data/`、`dist/` 的干净目录，执行 `pnpm install --frozen-lockfile → pnpm build → pnpm test → pnpm e2e`。安装、构建、9/9 单测通过；E2E 在“工作台 → 开始命题”后报 `未进入命题工坊`。工作区里同一 E2E 可通过。
- 根因：E2E 在 `waitForLoadState('networkidle')` 后立即读第一个 `<h1>`；干净环境首帧/数据加载存在竞态，读到的是标题尚未渲染的状态。不是产品 Bug，是测试等待条件不充分。
- 修复：改为显式等待一级标题 `/命题契约/`（`timeout: 15000`）；新建课程后的同类断言也改为等待标题。
- 验证：修复后重跑干净快照 E2E 通过（`{ok:true, liveScore:"54"}`）；详见 `docs/REPRO_CLEAN_INSTALL.md`。

## 4. 验证记录

```text
$ node node_modules/typescript/bin/tsc --noEmit
（无输出，exit 0）

$ pnpm test
Test Files  1 passed (1)
Tests       9 passed (9)

$ pnpm e2e
{
  "ok": true,
  "liveScore": "54"
}
浏览器 console error：0
```

- 生成示例：6 题 / 100 分 / 5 个知识点 / 2 基础 + 3 中等 + 1 拔高。
- 示例班级：78 / 65 / 94，平均 79，薄弱点 `kp_mvt`、`kp_indef`、`kp_limits`。
- 新卷流程（E2E）：生成新卷 → 学生示例作答 54 分 → 补充 3 份演示班级 → 4 份作答 / 平均 72.8 / 2 个薄弱点 / 3 题补偿卷。
- 实测截图：`screenshots/01-dashboard.png` ~ `10-new-course.png`。
- 干净快照复现：无 `node_modules/`、`data/`、`dist/` 的 `git archive HEAD` 完成 `pnpm install --frozen-lockfile → build → test → e2e`；记录见 `docs/REPRO_CLEAN_INSTALL.md`。

## 5. 人类 / AI 分工

| 角色 | 实际承担 |
|---|---|
| 人类（参赛者） | 提供官方赛题与约束；选择方案 A；明确 48 小时与从零新建；确认演示模式/真实模型边界；提出“子智能体 + 视频 AI 协同引导”需求；最终核对报名、组别、仓库、视频与提交 |
| AI（DeepSeek Harness / deepseek-flash） | 需求拆解、架构、领域建模、契约编译器、mock/OpenAI Provider、SSE 任务、判分与学情、全栈 UI、测试、E2E、文档初稿与修复 |

## 6. 未验证 / 边界

- 真实 OpenAI 兼容 Key 的端到端尚未用真实 Key 运行；当前验证覆盖 typecheck、契约单测、mock 全链路 E2E，以及用本地模拟 OpenAI 服务验证适配层（`pnpm test:provider`：6 题、1 次 JSON 重试、判分、学情解读，`attemptScore: 80`）；已提供 `pnpm test:openai`，参赛者填入 `.env` 后复测。
- 当前版本不支持 PDF/DOCX 文件上传；教师可粘贴大纲文本，或使用内置示例大纲。
- 单进程 JSON 存储，面向本机单用户/小团队；未做并发压测与多租户鉴权。
- 示例课程、试卷与演示班级均为虚构/演示数据，不是真实学校数据。
