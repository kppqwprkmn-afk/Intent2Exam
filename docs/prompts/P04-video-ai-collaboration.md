# P04 · 视频 AI 协同三条链（人类现场输入）

> 状态：**已录制并剪入 7:50 成片（2026-12-26，DSH 现场录屏；最终 AI 段 2:30）**。  
> 详细 Prompt、AI 回复预期、追问/纠偏分支、临时分支操作见 `docs/video-ai-collaboration-script.md`；整片 7:50 分镜见 `docs/video-storyboard.md`。  
> 本文件保留索引与验收口径；原始脱敏素材见 `raw/assets/`。

## 工具与场景

- 工具/模型：DeepSeek Harness（`deepseek-flash`）；实际录屏可用同一工具。
- 日期：2026-12-25 设计；2026-12-26 录制（DSH 画面显示 `DeepSeek-V4.1-Flash Max`）。
- 位置：整片 5:00—7:30，共 2 分 30 秒；3 条链各约 45—60 秒。
- 性质：**复盘式真实录屏**。真实 Bug 在临时分支回退，主线保持修复后的代码；录完恢复临时分支，主线不留回退提交。

## 三条链

### 链 1 · 契约 → 蓝图：30/50/20 在 6 题里为什么是 2/3/1

- 真实功能：`server/src/contract.ts` 的 `allocateDifficultyCounts` / `compileBlueprint`；`server/src/contract.test.ts` 已有 6 槽位难度断言。
- 录法：当前代码上让 AI 解释 floor/余数/剩余名额分配，并找一个未覆盖边界（如 33/33/34、7 题）补最小测试；不改业务代码。
- 首条 Prompt（可直接复制，完整分支见视频脚本 1.2/1.4）：

```text
请先不要改代码。你在仓库 intent2exam 中，工作目录是仓库根目录。

请阅读：
- server/src/contract.ts 的 allocateDifficultyCounts、compileBlueprint
- server/src/contract.test.ts
- docs/prompts/raw/build-log.md 中 P03/P07 的记录

任务：
1. 解释示例契约（总分 100、单选 4×10、简答 2×30、难度 30/50/20、共 6 题）如何得到基础/中等/拔高 = 2/3/1。请写出 floor、余数、剩余名额的分配过程。
2. 判断当前 contract.test.ts 是否已经覆盖这个结果；如果覆盖，指出具体测试名/行；如果没有，只给出一个最小 vitest 测试用例，不要修改业务代码。
3. 再找一个当前测试没有覆盖的边界（例如 33/33/34、共 7 题，或余数并列），先手算期望结果并说明 tie-break 规则，先不要改代码。

约束：只读当前仓库；不要修改 server/src/contract.ts；不要引入新依赖；测试用中文描述。验收：解释能对应到函数，测试能通过 pnpm test。
```

- 验证：`pnpm test`（9/9）；若正式新增边界测试则 10/10，并同步 README/技术文档的单测数量；`pnpm typecheck`。
- 预期 AI 产出：floor 1/3/1、余数 0.8/0.0/0.2、剩余 1 给 easy → 2/3/1；指出已有测试；给出一个边界测试。

### 链 2 · 真实 Bug：完全一致的简答为什么只得 75%

- 真实 Bug：F3；`server/src/ai/mock.ts` 的 `gradeWithHeuristic` 旧逻辑先找方法关键词/结果数字，完全一致的简答只给 75%（30 分题 23 分）。
- 录法：临时分支删除入口的 `if (answer === reference) { ... }` 提前返回块（保留 `const reference`），用临时用例重现 23/30；让 AI 定位并修回；录完恢复。
- 首条 Prompt（可直接复制，完整分支见视频脚本 2.3/2.5）：

```text
我正在做一次真实 Bug 的复盘录屏。当前仓库主线已经修复；我在临时分支 demo/ai-collab 里，删除了 server/src/ai/mock.ts 中 gradeWithHeuristic 入口的 `if (answer === reference) { ... }` 提前返回块，保留 `const reference = normalizeMath(question.answer)`，用来重现旧问题。请以我当前工作区的代码为准。

现象：简答题参考答案为 `$2$`、分值 30 时，学生提交 `2`（归一化后完全一致），MockProvider.gradeShortAnswer 只返回 75% 档（30 分题约 23 分）。
请先不要改代码：阅读 gradeWithHeuristic、normalizeMath、simpleKey、containsNumber、hasMethod，用一句话指出根因，并给出一个最小复现。
确认原因后，再给最小修复：只在“归一化后完全相等”这条路径给满分；不要放宽其他情况的判分。
验收：该用例由 75% 档变为满分；现有 pnpm test 仍通过；不要改考试结构/客观题规则。
```

- 验证：临时用例 23/30 → 30/30；`pnpm test`（9/9 或 10/10）；`pnpm e2e` 整链 54 分。
- 说明：E2E 的 54 分是整链回归，不是该 Bug 的直接回归；直接回归是临时用例。若正式新增回归测试，请同步单测数量。

### 链 3 · 回归验证：E2E 为什么在「班级学情」卡住

- 真实 Bug：F5；`scripts/e2e.mjs` 的 `getByRole('link', { name: '班级学情' })` 同时匹配「返回班级学情」和「班级学情」，Playwright strict mode violation。
- 录法：临时分支去掉 `exact: true` 重现；让 AI 定位并修回；再跑完整 E2E。主线保留 `exact: true`。
- 首条 Prompt（可直接复制，完整分支见视频脚本 3.3/3.5）：

```text
运行 pnpm e2e 时，流程在“班级学情”这一步失败：
page.getByRole('link', { name: '班级学情' }).click() 报 strict mode violation，匹配到两个链接：“返回班级学情”和“班级学情”。
我在临时分支把 scripts/e2e.mjs 里的 exact: true 去掉了，用来重现。请阅读 scripts/e2e.mjs、web/src/pages/AttemptReport.tsx，判断这是产品 Bug 还是测试选择器问题；解释 Playwright 的 accessible name 匹配为什么同时命中两个链接；给出最小修复，只改测试选择器，不改产品文案和业务断言。
验收：pnpm e2e 通过，liveScore 仍为 54，console error 仍为 0，输出 ok: true 和截图列表。
```

- 验证：`pnpm build`（首次）、`pnpm e2e`；预期 `{"ok": true, "liveScore": "54"}`、console error 0、截图列表完整。
- 说明：这是测试选择器问题，不是产品 Bug；不要用 `.first()` 掩盖。

## 现场会话导出（2026-12-26）

- 三条链是分别在 `ai-collab-recording/chain1`、`chain2`、`chain3` 工作区中真实输入的；对应 DSH 会话列表见工作区截图 `raw/assets/dsh-workspaces-chain123.png`。
- 脱敏可读记录、过滤后 JSONL 与工具执行轨迹：
  - `raw/live-sessions/chain1-session.md` / `.jsonl`
  - `raw/live-sessions/chain2-session.md` / `.jsonl`
  - `raw/live-sessions/chain3-session.md` / `.jsonl`
- 导出规则：保留人类 Prompt、AI 可见回复、工具调用与结果；过滤内部推理、系统提示、工作区/技能注入与系统提醒。原始 `.jsonl.zstd` 保留在本机，未公开。
- 三条链的工具调用数：链 1 为 21 次、链 2 为 28 次、链 3 为 11 次；最终答案与验证结果见各链记录。

## 录屏与提交检查

- [x] 录屏前：主仓库干净；使用独立录屏副本做回退，主仓库未改动。
- [x] 录屏：原始录屏 2560×1600/60fps；最终剪入成片为 1920×1080/30fps；不出现 `.env`、Key、个人账号、系统通知。
- [x] 录屏内容：3 条链均保留 Prompt、AI 回复、代码 diff 与验证结果；AI 段合计 2:30。DSH 对话区可见工具调用与命令结果，未另录独立终端/编辑器窗口。
- [x] 录完：主仓库保持修复版；临时副本未提交回滚代码。
- [x] 原始文件：脱敏裁剪版放 `docs/prompts/raw/assets/`；完整原始文件保留在本机。
- [x] 未正式新增边界/回归测试；临时用例 23/30→30/30，E2E 整链 54 分。
- [x] 没有伪造 AI 回复。

## 录屏后的回填项

- 录屏日期/工具/模型；
- 每条链的实际 Prompt、AI 关键回复摘要、实际验证命令输出；
- 原始文件路径（截图/录屏）、视频时间点；
- 是否新增正式回归测试及提交 hash；
- 最终 `v1.0` tag 对应 hash。
