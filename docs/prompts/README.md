# Prompt 链索引

> 赛事要求：至少 3 个核心功能迭代的完整 Prompt 链，包含提问、AI 修改建议、引导修复 Bug 的过程；需能导出，不能导出则截图或录屏。
> 本作品使用 DeepSeek Harness（`deepseek-flash`）；原始会话日志已脱敏导出到 `raw/`。
> 注意：本文件的 `P01`—`P03` 是**功能迭代 Prompt 链编号**；提交信息里的 `[P01]`—`[P07]` 是**模块提交编号**，两者不是一一对应；映射见 `docs/EVOLUTION.md` 第 3 节。

## 索引

| 编号 | 主题 | 性质 | 关联提交 | 原始记录 | 视频时间点 |
|---|---|---|---|---|---|
| P01 | 选题收敛与方案 A 决策 | **人类原文** | P01—P07（总目标） | `raw/session-transcript.md`、`raw/initial-brief.md` | 待回填 |
| P02 | 契约与蓝图：把意图编译成结构 | AI 自主执行（人类总目标触发） | `db264f3`（P02）、`f08a741`（P03）、`f188a99`（P07） | `raw/build-log.md`、`raw/session-transcript.md` | 待回填 |
| P03 | 生成、判分与端到端：真实 Bug 修复 | AI 自主执行（人类总目标触发） | `1244923`（P04）、`fba71b8`（P05）、`bb2a237`（P06）、`f188a99`（P07） | `raw/build-log.md`、`raw/session-transcript.md` | 待回填 |
| P04 | 人类现场 Prompt：视频 AI 协同三条链 | **人类现场输入**（2026-12-26 已录制） | 见视频分镜 | `P04-video-ai-collaboration.md`、`docs/video-ai-collaboration-script.md`、`raw/assets/` | 约 2 分 30 秒 |

> 真实性说明：P01 是会话中真实的人类原文；P02/P03 是人类给定总目标后由 AI 自主完成的功能迭代，**不是**人类逐条输入的 Prompt，本文档不把 AI 内部计划伪装成人类原话。P04 是 2026-12-26 在视频录屏中现场输入的三条 Prompt 链；脱敏截图与录屏片段在 `raw/assets/`，完整原始录屏保留在本机。这三类证据共同构成“人类定义意图 + AI 自主执行 + 人类验收”的真实链路。

## P01 · 选题收敛与方案 A 决策

- 工具/模型：DeepSeek Harness / `deepseek-flash`
- 日期：2026-12-25
- 目标：从官方 10 个方向中，在 48 小时内选出一个能做出可演示闭环、且能承载“意图控制”的国赛作品。
- 人类原文（节选，完整见 `raw/initial-brief.md`）：

```text
参加国赛中 我要创建作品 请你根据官方推荐的选题为我做出三个题材方案 尽可能返回问我意见
```

- AI 回复（摘要）：给出 A `Intent2Exam`（教师大纲→含 LaTeX 考卷评测）、B `RepoPulse`（GitHub 情绪晴雨表）、C `Mock Defense Arena`（多角色答辩沙盘）三个方案；A 被标为“48 小时从零成功率最高”，并提醒“如果已有可提交的省赛作品，优先不要换题”。
- 人类选择（原始工具返回，网盘链接已脱敏）：

```json
{
  "status": "已有省赛作品，优先在原作品上升级",
  "choice": "A · Intent2Exam（最稳，推荐）",
  "constraints": "只有约 48 小时",
  "existing": "旧作品：答辩预演舱-完整作品（链接受限，已隐去；后续决定放弃）"
}
```

- 人类最终纠偏（原文）：

```text
我选择呢放弃省赛作品再创建一个新的 选择方案a
```

- AI 的下一步：接受“从零新建”的决策，锁定 48 小时最小闭环：
  - 教学大纲 → 知识点 → 自然语言命题意图 → 可编辑契约；
  - 服务端蓝图锁定题型/分值/知识点/难度；
  - AI 逐题生成 + 三层校验 + 失败修复；
  - 学生作答 → 判分 → 学情 → 补偿卷；
  - 默认 mock 模式保证评委无 Key 可复现，真实模型可选。
- 验证：应用跑通并整理为 7 个模块提交（P01—P07）；9 个单测、E2E 全链路通过。
- 说明：AI 的第一轮建议是“优先升级已有作品”，人类明确选择放弃旧作品、从零新建；这是本作品中一次真实的“人类意图覆盖 AI 建议”。旧作品代码未进入本仓库。

## P02 · 契约与蓝图：把意图编译成结构

> 本条是 AI 在 P01 总目标下的自主执行迭代，不是人类逐条 Prompt；真实执行记录见 `raw/build-log.md`。

- 目标：把“老师想考什么”变成可编辑、可校验、可编译的 `ExamContract`，并让 AI 无法改动题型/分值/知识点/难度。
- AI 产出：
  - `shared/types.ts`：`ExamContract`、`BlueprintSlot`、`Question`、`Exam`、`Attempt`、`Report` 等共享契约；
  - `server/src/contract.ts`：`validateContract`、`compileBlueprint`、`validateGeneratedQuestion`、`validateExamStructure`、`buildRemedialContract`；
  - `server/src/fixtures.ts`：示例高等数学课程、5 个知识点、10 题演示题库；
  - `server/src/seed.ts` / `demoAttempts.ts`：6 题示例试卷与 78/65/94 三份演示班级作答。
- 关键规则：
  - 题型数量 × 单题分值必须等于总分；
  - 难度三档百分比合计 100，按最大余数法分配到题目数；
  - 覆盖知识点最少题数之和不得超过总题数；
  - 排除、覆盖、重点三者不能冲突；
  - 示例：30/50/20 在 6 道题时编译为 2 基础 / 3 中等 / 1 拔高（最大余数，不是随机取整）。
- 真实修复/自查：
  - 演示题库 fallback 最初会退到“任意同题型题”，可能把不同知识点的题挂到槽位；改为只退到“同知识点 + 同题型”，否则明确失败；
  - 契约校验的错误文案最初用了一个别扭的标签替换；清理为按题型标签输出。
- 验证：

```text
$ pnpm test
Test Files  1 passed (1)
Tests       9 passed (9)
```

- 产物：`server/src/contract.ts`、`shared/types.ts`、`server/src/seed.ts`、`server/src/contract.test.ts`；提交 `db264f3`、`f08a741`、`f188a99`。

## P03 · 生成、判分与端到端：让失败可见、让修复可验证

> 本条是 AI 在 P01 总目标下的自主执行迭代；真实 Bug 与验证记录见 `raw/build-log.md`。视频 P04 已把同类问题以人类现场 Prompt 再走一遍，录屏、截图与会话记录见 `raw/assets/`、`raw/live-sessions/`。

- 目标：把契约变成一条可观察、可重试、可验收的后台生成链路，并打通学生端与学情闭环。
- AI 产出：
  - `server/src/ai/`：mock 演示引擎 + OpenAI 兼容 Provider；
  - `server/src/jobs.ts` / `generation.ts`：后台任务、SSE 事件、逐题重试、整卷校验；
  - `server/src/grading.ts`：客观题规则判分、短答 AI 判分、掌握度聚合；
  - `server/src/routes.ts`：课程/契约/试卷/作答/学情/补偿卷 REST + SSE；
  - `web/src/`：工作台、命题工坊、生成现场、学生端、答题报告、班级学情、新建课程。
- 真实修复（详见 `raw/build-log.md`）：
  1. `chatJson<T>` 使用 `ZodType<T>` 导致返回 `unknown` → 改为 `T extends z.ZodTypeAny` + `z.infer<T>`；
  2. `/api/sample` 漏返回 `examId` → 补 `SAMPLE_EXAM_ID`；
  3. mock 短答与参考答案完全一致却只给 75% → 归一化后完全相等直接满分；
  4. 示例种子试卷显示 0% 进度 → 无任务时隐藏进度/时间线，改示例说明；
  5. E2E 的“班级学情”选择器匹配两个链接 → `exact: true`；
  6. 演示作答的 `x^2` 被误判为结果 `2` → 改写演示作答，稳定 54 分；
  7. mock 生成几乎瞬时 → 仅 mock 加入 320/220/240ms 演示节奏，让状态流转可见。
- 验证：

```text
$ node node_modules/typescript/bin/tsc --noEmit   # 通过
$ pnpm test                                         # 9/9
$ pnpm e2e                                          # {"ok": true, "liveScore": "54"}
浏览器 console error：0
```

- 产物：提交 `1244923`、`fba71b8`、`bb2a237`、`f188a99`；截图 `screenshots/03-generation.png` ~ `09-remedial.png`。

## P04 · 视频 AI 协同三条链（人类现场输入）

- 已录制：2026-12-26 在 DSH 中完成 3 条 Prompt 链（契约/蓝图、75% Bug、E2E 选择器）；每条链保留 Prompt、AI 回复与验证结果。
- 原始证据位置：`raw/assets/`（6 张脱敏 DSH 截图 + `ai-collab-2m30.mp4`）。
- 已剪入 7:50 成片的 AI 段（5:00—7:30）；完整原始录屏保留在本机 `Videos`。
- 完整原始录屏另含桌面与侧栏，不随包提交；展示口径为“复盘式录屏”。

## 真实性检查

- [x] 原始会话日志已从 DSH 导出并脱敏；人类原文与 AI 回复保持原顺序；
- [x] P01 是人类真实原文；P02/P03 已标注为 AI 自主执行，不冒充人类逐条 Prompt；
- [x] P04 的现场录屏/截图已补充到 `raw/assets/`（脱敏版）；
- [x] 密钥、个人网盘链接、本地用户名路径已脱敏；
- [x] 每条链能对应到真实提交、文件或测试；
- [x] 示例课程与演示班级为虚构数据。
