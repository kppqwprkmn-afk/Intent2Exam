# AI 协同过程复现 · 录屏脚本

> 用途：国赛演示视频中 **2 分 30 秒～3 分钟** 的「AI 协同过程复现」段。  
> 配套整片分镜：`docs/video-storyboard.md`；成片建议：`video/Intent2Exam-demo.mp4`。  
> 适用仓库：`intent2exam`。当前基线：7 个模块提交（P01—P07）、9 个单测、E2E 示例作答 54 分。  
> 开发 AI：DeepSeek Harness（`deepseek-flash`）。产品默认 `AI_MODE=mock`（演示引擎），真实模型模式通过 OpenAI 兼容接口接入。
> 执行状态：2026-12-26 已按本文完成 3 条链录制并剪入 7:50 成片（AI 段 2:30）；脱敏截图与录屏片段见 `docs/prompts/raw/assets/`。

## 0. 先看三件事

1. **不伪造 AI 对话。** 你录屏时打开真实的 AI 编程工具，真实输入 Prompt，真实读取回复。本文档的「预计 AI 会说什么」只是路标；它说得不一样，按本文的纠偏分支继续，不要事后补一段假的 AI 回复。
2. **代码已经修复，录屏是「复盘式复现」。** 链 2、链 3 的真实 Bug 已在主线修复。最真实的做法是在临时分支把对应修复回退，重现故障，再让 AI 重新定位、修复。回退只发生在临时分支，主线代码始终保留最终状态。
3. **演示引擎不是真实大模型。** 产品默认 `AI_MODE=mock`，题目来自内置示例题库，判分用确定性启发式规则；界面会标「演示引擎 / 演示题库 / 演示班级」。真实模型模式是同一个 `AiProvider` 接口，配置 `.env` 后切换。产品段如实说「演示引擎」，不把 mock 说成真实大模型。

**AI 回复不一致时，按这几条处理：**

- **只给解释、不落地**：让它先给最小 diff 或测试，再运行命令；不要停在“我理解了”。
- **和当前代码对不上**：让它先读你贴出的函数/文件，以当前分支为准；如果它说的和 `contract.test.ts` / `build-log.md` 冲突，用测试和行号核对。
- **想改超出范围的文件**：明确说“只改 `scripts/e2e.mjs` / 只加测试”等；超出范围的改动不要接受。
- **直接说“已经修好了 / 已经覆盖了”**：让它给证据（测试名、命令、行号）；你再用临时分支或回退代码验证，不要只信口头结论。
- **回复很长或等待很久**：录屏可以剪掉等待，保留 Prompt、关键结论和命令；不要伪造回复内容。剪掉的内容可以在字幕里用“等待 AI 分析”一笔带过。
- **要求 Key / 联网**：产品演示用 mock，不需要 Key；AI 工具自身的账号页不要录进画面。

## 1. 真实事实与录屏边界

| 项目 | 真实已发生的事实 | 本录屏怎么用 |
|---|---|---|
| 真实开发 | 2026-12-25 20:50—21:30，DeepSeek Harness 从 0 跑通全链路；应用跑通后按模块整理为 P01—P07 共 7 个提交（时间集中在 21:32，未改写时间） | 视频不重演全部开发，只复盘 3 条链；原始记录见 `docs/prompts/raw/` |
| 链 1 素材 | `server/src/contract.ts` 已实现 `allocateDifficultyCounts` / `compileBlueprint`；30/50/20 在 6 题时编译为 2/3/1；`server/src/contract.test.ts` 已覆盖该结果 | 在**当前代码**上让 AI 解释 + 找一个未覆盖边界并补测试；不假装是从零生成 |
| 链 2 素材 | `server/src/ai/mock.ts` 的 F3：完全一致的简答旧逻辑只得 75%（30 分题 23 分）；现已在入口加「归一化后完全相等直接满分」 | 临时分支回退入口相等分支，真实重现 75% → 让 AI 修复；或按当前代码做 review + 回归测试 |
| 链 3 素材 | `scripts/e2e.mjs` 的 F5：`getByRole('link', { name: '班级学情' })` 同时匹配「返回班级学情」和「班级学情」；已改为 `exact: true` | 临时分支去掉 `exact: true`，真实重现 strict mode violation → 让 AI 定位并修复 → 跑完整 E2E |
| 产品演示 | 默认 `AI_MODE=mock`；契约结构、蓝图、校验、SSE、判分、学情、补偿卷都是真实代码；mock 的题目/判分是确定性演示 | 产品段如实标注「演示引擎」；真实模型模式可切换，不宣称 mock 是真实大模型 |
| AI 协同段 | 参赛者真实打开 AI 编程工具，真实录屏 | 三条链都是真实的复盘式录屏；原始开发证据在 `docs/prompts/raw/`，不互相替代 |

**原始证据位置（已有）：**

- `docs/prompts/raw/session-transcript.md`：原始会话的可读记录（人类原文 + AI 可见回复 + 人类选择）。
- `docs/prompts/raw/session-messages.jsonl`：机器可读版本。
- `docs/prompts/raw/initial-brief.md`：首条赛题输入。
- `docs/prompts/raw/build-log.md`：P01—P07、F1—F7 的真实修复与验证记录。
- `docs/prompts/raw/assets/`：放本次现场录屏的截图/原始文件；不要放 `.env`、Key、个人数据。

> 说明：原始会话中人类只给了少数几条高层指令，大量实现由 AI 自主完成；这是本作品真实的协作方式。本段的 3 条现场 Prompt 链是参赛者对已发生模块/Bug 的**复盘式重演**，用来证明「人如何引导 AI」，不是把原始会话改写成聊天剧本。

## 2. 推荐录法：哪条链回退，哪条链不回退

| 链 | 最真实、最省时的做法 | 是否需要临时分支 | 不建议 |
|---|---|---|---|
| 链 1 契约 → 蓝图 | 当前代码上让 AI 解释 30/50/20 → 2/3/1，找测试缺口，补边界测试 | 不需要；在主线/干净分支即可 | 为了「像生成」删掉业务函数重写；48 小时内不必要，且可能引入新问题 |
| 链 2 mock 75% Bug | 临时分支只删 `gradeWithHeuristic` 入口的 `if (answer === reference) { ... }`，重现 75%，让 AI 修回 | 需要；这是最真实的 Bug 重演 | 在主线删代码；伪造 75% 截图；让 AI 背台词 |
| 链 3 E2E 选择器 Bug | 临时分支去掉 `exact: true`，重现 strict mode，让 AI 修回 | 需要；或回退到「当前代码 review + 直接跑 E2E」 | 改产品文案来绕过；用 `.first()` 掩盖问题且不解释 |

### 2.1 临时分支安全操作

> 需要 Git 命令行；当前仓库主分支是 `master`。只在临时分支回退，录完恢复。不要在主线提交回退代码。

```powershell
# 1) 确认主线干净（至少不要有未提交的代码改动）
git switch master
git status --short

# 2) 建临时分支
git switch -c demo/ai-collab

# 3) 只在这个分支做回退；录完恢复
#    - 链 2：删掉 server/src/ai/mock.ts 的 if (answer === reference) { ... }
#    - 链 3：删掉 scripts/e2e.mjs 第 107 行的 exact: true
#    注意：链 2 只删 if 块，保留 const reference = normalizeMath(question.answer);

# 4) 录完后恢复（按你实际改过的文件）
Remove-Item scripts/tmp-grade-check.ts -ErrorAction SilentlyContinue
git restore server/src/ai/mock.ts scripts/e2e.mjs

# 5) 回主线、删临时分支（确认恢复无误后再删）
git switch master
git branch -D demo/ai-collab
git status --short
```

**硬规则：**

- 临时回退**不要提交**；`git log` 里不能出现「回退修复」的提交。
- 录完 `git diff` 必须为空（或只剩你准备正式提交的测试/文档）。
- 如果有新增回归测试想留在仓库：回 `master` 后再加、再提交；不要把临时分支的回退一起合并。
- 如果只有 chat 式 AI 工具（不能读写仓库），把相关文件片段贴给它，并明确说「以我贴出的临时分支代码为准」。

### 2.2 录屏前 60 秒环境

- 录屏用 `1920×1080`、`30fps`、MP4；浏览器和终端字号调到 1080p 下可读。
- 产品演示保持 `AI_MODE=mock`；顶栏应显示「演示引擎」。
- 录链 2 前先跑一次临时脚本，确认输出是 75% 档（30 分题 23 分）；录链 3 前先跑一次 E2E，确认 strict mode 报错真实出现。
- **不要**在画面里出现 `.env`、终端里的 `get-childitem env:`、`Get-Content .env`、浏览器 DevTools 的请求头。

## 3. 三条链总览

| # | 链 | 关键文件 | 目标时长 | 验证 |
|---|---|---|---|---|
| 1 | 契约 → 蓝图：30/50/20 在 6 题里为什么是 2/3/1 | `server/src/contract.ts`、`server/src/contract.test.ts` | 45—55 秒 | `pnpm test`、`pnpm typecheck` |
| 2 | 真实 Bug：完全一致的简答为什么只得 75% | `server/src/ai/mock.ts`、`server/src/ai/types.ts`、`server/src/grading.ts` | 50—60 秒 | 临时用例 23/30 → 30/30；`pnpm test`；`pnpm e2e` 整链 54 |
| 3 | 回归验证：E2E 为什么在「班级学情」卡住 | `scripts/e2e.mjs`、`web/src/pages/AttemptReport.tsx` | 45—55 秒 | `pnpm e2e`：`ok: true`、`liveScore: "54"`、console error 0 |

> 剪辑后按 **2:30** 使用（50 秒 × 3）；如果 AI 思考/等待较长，最多拉到 3:00。整片若超过 8 分钟，优先压缩产品段，详见 `docs/video-storyboard.md`。

---

## 链 1：契约 → 蓝图（30/50/20 在 6 题里为什么是 2/3/1）

### 1.1 场景与目标

- 对应真实功能：`server/src/contract.ts` 的 `allocateDifficultyCounts`（按比例取整、最大余数法）和 `compileBlueprint`（把契约编译成 6 个槽位）；`server/src/contract.test.ts` 的「示例契约编译为 6 个可解释的槽位」已覆盖 2/3/1。
- 真实开发事实：先 `validateContract` 校验总分/难度/覆盖，再编译蓝图；题型、分值、知识点、难度由服务端锁定，AI 只填内容。30/50/20 在 6 题时严格得到 2 基础 + 3 中等 + 1 拔高。
- 这条链证明：人类用契约约束结构，AI 在结构内解释、找缺口、写测试；不是「让 AI 随便生成一套题」。
- 录屏定位：**当前代码上的复盘式 review + 测试补强**，不回退业务代码。目标 45—55 秒。

### 1.2 你输入的 Prompt（可直接复制）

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

### 1.3 预计 AI 第一轮会给出的关键产出（摘要，不是逐字台词）

- 解释 `allocateDifficultyCounts`：精确值 = 比例 × 总题数；先 `Math.floor`；余数 = 精确值 − floor；剩余名额按余数降序分；余数并列时按 `DIFFICULTY_ORDER`（easy → medium → hard）。
- 对 30/50/20、6 题：floor 是 1/3/1，余数是 0.8/0.0/0.2；剩余 1 题给 easy，最终 2/3/1。6 个槽位的难度数组应为 easy、easy、medium、medium、medium、hard。
- 可能指出 `contract.test.ts` 的「示例契约编译为 6 个可解释的槽位」已经断言了这个难度数组，因此 30/50/20 已被覆盖。
- 可能建议一个未覆盖边界，例如 33/33/34、7 题：base 2/2/2，余数 0.31/0.31/0.38，剩余 1 题给 hard → 2/2/3；也可能建议一个余数并列的例子。它应当先给计算、再问是否加测试。
- 可能只输出测试代码，不动 `contract.ts`；如果它想改业务代码，先按 1.5 的纠偏 Prompt 阻止。

### 1.4 看到 AI 输出后的追问 / 纠偏

**如果 AI 第一轮就做对：**

```text
你指出示例 30/50/20 已经被 contract.test.ts 覆盖，很好。现在只针对一个未覆盖边界：
把难度比例改成 33/33/34、总题数 7（题型/总分可自行构造，但必须能通过 validateContract），先说明每个难度的 floor、余数和最终计数；确认无误后，只把这个测试加到 server/src/contract.test.ts（不要改 contract.ts），运行 pnpm test 并贴出结果。
```

**如果 AI 算错/漏掉：**

```text
请重新核对 allocateDifficultyCounts 的实现：先对每个比例 × 总题数取 Math.floor，再按余数降序分配剩余名额；余数并列时按 DIFFICULTY_ORDER（easy → medium → hard）。30/50/20 × 6 的余数分别是 0.8/0.0/0.2，因此剩余 1 题应给 easy，结果是 2/3/1，而不是其他。请指出你刚才哪一步算错，并给出修正后的解释。
```

**如果 AI 想改业务代码：**

```text
先不要改 contract.ts；这条链只做解释和测试。除非你发现真实 Bug，否则不要改变业务逻辑。请把改动限制在 contract.test.ts。
```

**如果 AI 说「现有测试已经覆盖，没有缺口」：**

```text
如果你认为 33/33/34 或余数并列也已经被覆盖，请给出具体测试名；如果没有，请按上一条补一个最小边界测试。不要为了录屏硬造一个不存在的缺口。
```

**如果新测试失败：**

```text
先不要改期望值来让它通过。请确认是测试构造问题还是业务 Bug：如果是业务 Bug，先解释并修复；如果是测试构造问题，修正测试。录屏保留真实失败和修复过程。
```

### 1.5 验证命令与预期

```powershell
pnpm test
# 预期：Test Files 1 passed (1) / Tests 9 passed (9)
# 如果你补了一个边界测试：Tests 10 passed (10)，并同步更新 README 里的「9 个单测」数字

pnpm typecheck
# 预期：无输出，exit 0
```

> 当前 9 个单测在 `server/src/contract.test.ts`，覆盖契约、蓝图、种子、补偿卷。若你新增测试，务必同步 README 第 3.5 节和技术文档里的单测数量；不要在视频里说「9 个」但实际是 10 个。

### 1.6 录屏时展示什么

- `server/src/contract.ts`：`allocateDifficultyCounts`（约 33—59 行）和 `compileBlueprint`（约 176—235 行）；可用编辑器搜索函数名。
- `server/src/contract.test.ts`：断言 6 个槽位难度数组的测试（约 30—58 行）。
- AI 工具：输入 1.2 的 Prompt；展示它如何拆解 floor/余数；展示 1.4 的追问；如果它写测试，展示 `contract.test.ts` 的 diff。
- 终端：`pnpm test`（9/9 或 10/10）；`pnpm typecheck`。
- 产品画面（可选 cutaway）：`screenshots/03-generation.png` 或 `screenshots/04-exam-ready.png` 里的「基础 2 · 中等 3 · 拔高 1」和 6 个蓝图槽位；最好实时录 `/exam/<id>` 的蓝图条。
- 字幕要点：`Prompt 1 / 契约先于生成 / 30-50-20 → 2-3-1 / 先解释，再补测试`。

### 1.7 最终仓库证据

- 代码：`server/src/contract.ts` 的 `allocateDifficultyCounts`、`compileBlueprint`、`validateGeneratedQuestion`、`validateExamStructure`。
- 测试：`server/src/contract.test.ts`（现有 9 个单测；新增边界测试 hash 待补）。
- 提交：`f08a741`（P03，契约/蓝图/种子）、`f188a99`（P07，9 个单测与 E2E）。
- 原始记录：`docs/prompts/raw/build-log.md` 的 P03/P07。
- 本文档的提交 hash：`0701ff8`（P08）；新增边界测试的 hash 待补。

### 1.8 录屏用字幕/旁白（短句，可直接用）

> 第一条链聚焦结构。难度比例 30/50/20 在 6 道题中应严格分配为 2/3/1；AI 可先解释并寻找测试缺口，但契约结构应由服务端锁定，AI 仅负责填充内容。

---

## 链 2：真实 Bug——完全一致的简答为什么只得 75%

### 2.1 场景与目标

- 对应真实 Bug：F3。旧版 `gradeWithHeuristic` 先找「方法关键词」和「结果数字」，没有先判断「归一化后完全相等」。当参考答案只是最终结果（例如 `$2$`）、学生写 `2` 时，`hasMethod` 为 false，落到 0.75 档；30 分题只拿 23 分。
- 修复：在 `server/src/ai/mock.ts` 的 `gradeWithHeuristic` 入口，归一化后先比较 `answer === reference`，相等直接满分；保留客观题规则判分与部分分逻辑。
- 这条链证明：AI 可以帮助定位「判分顺序」这类隐蔽 Bug，并给出最小修复；人类用「完全一致」「30 分题」「保留部分分」等约束把它拉回正轨。
- 录屏定位：**临时分支真实回退 + AI 重新修复**。目标 50—60 秒。若时间不够，用 2.3 的「当前代码 review + 回归测试」替代，同样是真实录屏。

### 2.2 先准备临时复现（录屏前做）

1. 建临时分支：`git switch -c demo/ai-collab`。
2. 打开 `server/src/ai/mock.ts`，只删除 `gradeWithHeuristic` 里的这个提前返回块：

   ```ts
   if (answer === reference) {
     return {
       score: max,
       feedback: '与参考答案一致，关键步骤与结果都正确。',
       errorTags: [],
     };
   }
   ```

   **保留** `const reference = normalizeMath(question.answer);`，因为后面的分支还要用 `reference`。
3. 建一个临时脚本 `scripts/tmp-grade-check.ts`（录完删除，不提交）：

   ```ts
   import { MockProvider } from '../server/src/ai/mock';

   const provider = new MockProvider();
   const result = await provider.gradeShortAnswer({
     question: { answer: '$2$', score: 30 },
     studentAnswer: '2',
   });
   console.log(JSON.stringify(result, null, 2));
   ```

4. 运行：

   ```powershell
   pnpm exec tsx scripts/tmp-grade-check.ts
   ```

   旧逻辑下应看到 30 分题约 23 分（75% 档），反馈为「思路基本正确，但步骤或结果不完整，按比例给分。」，错因标签为「步骤缺失」。如果看到的不是 75% 档，先停下来检查回退位置，不要继续录。

### 2.3 你输入的 Prompt（可直接复制）

```text
我正在做一次真实 Bug 的复盘录屏。当前仓库主线已经修复；我在临时分支 demo/ai-collab 里，删除了 server/src/ai/mock.ts 中 gradeWithHeuristic 入口的 `if (answer === reference) { ... }` 提前返回块，保留 `const reference = normalizeMath(question.answer)`，用来重现旧问题。请以我当前工作区的代码为准。

现象：简答题参考答案为 `$2$`、分值 30 时，学生提交 `2`（归一化后完全一致），MockProvider.gradeShortAnswer 只返回 75% 档（30 分题约 23 分）。
请先不要改代码：阅读 gradeWithHeuristic、normalizeMath、simpleKey、containsNumber、hasMethod，用一句话指出根因，并给出一个最小复现。
确认原因后，再给最小修复：只在“归一化后完全相等”这条路径给满分；不要放宽其他情况的判分。
验收：该用例由 75% 档变为满分；现有 pnpm test 仍通过；不要改考试结构/客观题规则。
```

**如果不想回退代码（替代 Prompt）：**

```text
请把 server/src/ai/mock.ts 的 gradeWithHeuristic 当作一次已完成的真实 Bug 修复来复盘：
1) 解释：如果移除入口处 `if (answer === reference) { ... }` 这个提前返回块，一个完全一致的 30 分简答（学生写 2，参考答案 `$2$`）为什么会落到 75% 档；
2) 解释当前代码为什么能避免这个问题；
3) 写一个回归测试，覆盖“归一化后完全一致”，只加测试，不改业务代码；
4) 运行 pnpm test 并说明结果。
```

### 2.4 预计 AI 第一轮会给出的关键产出（摘要，不是逐字台词）

- 根因：入口没有先判断完全相等；`normalizeMath` 会把 `$2$` 和 `2` 归一化成同一个字符串，但旧逻辑继续走 `simpleKey` / `containsNumber` / `hasMethod`。学生只写 `2` 时 `hasMethod` 为 false，`numberHit` 为 true，于是 ratio = 0.75。
- 修复：在归一化后、进入比例逻辑前，加回 `answer === reference` 的完全相等判断，直接返回满分；保持 `simpleKey`、`containsNumber`、`hasMethod` 的比例逻辑不动。
- 可能建议一个回归测试，或要求你提供 `gradeShortAnswer` 的类型签名。
- 可能指出 `gradeWithHeuristic` 的入参只要求 `{ answer, score }`；如果它要求完整 `Question` 类型，让它看 `server/src/ai/types.ts` 的 `AiProvider` 和 `MockProvider` 的实现。

### 2.5 看到 AI 输出后的追问 / 纠偏

**如果 AI 第一轮就修对：**

```text
请把修复限制在 gradeWithHeuristic 入口：在归一化之后先比较 `answer === reference`，相等直接满分；保留后面的比例逻辑。再加一个回归测试，至少覆盖：
- 学生 `2`、参考答案 `$2$` → 满分；
- 只写部分步骤（例如“原函数求对，代入上下限后算成了 1”）→ 仍按部分分，不要满分；
- 客观题的规则判分不变。
运行 pnpm test 和临时用例，贴出结果。
```

**如果 AI 把修复放宽成「数字相等就满分」：**

```text
不行，这样“只写结果、没有步骤”的简答也会满分，违反 rubric。只允许 normalizeMath(studentAnswer) === normalizeMath(question.answer) 时满分；其他情况继续按 simpleKey / containsNumber / hasMethod 的比例给分。请把改动收窄。
```

**如果 AI 说「当前代码已经修好了」：**

```text
请以我贴出的临时分支代码为准：入口的完全相等分支已经被我移除。或者按当前主线做 review + 回归测试，但不要声称你跑过旧代码。我们录的是真实复盘，不需要你假装。
```

**如果 AI 只比较数字、不比较完整字符串：**

```text
不要只比数字。`2` 和 `$2$` 归一化后完全相等才算满分；`2` 和 `1/2` 只是数字命中，不能直接满分。请保持 normalizeMath 的字符串相等语义，并解释为什么。
```

**如果 AI 想改客观题判分：**

```text
不要动客观题规则。这次只修简答题里“完全一致”的提前返回，客观题由 grading.ts 的 gradeObjective 处理，保持不变。
```

**如果 AI 要求完整 `Question` 类型：**

```text
MockProvider.gradeShortAnswer 只依赖 { answer: string; score: number }；请参考 server/src/ai/types.ts 的 AiProvider 接口和 server/src/ai/mock.ts 的实现。临时脚本也只用这两个字段。
```

### 2.6 验证命令与预期

```powershell
# 临时复现（录屏前）
pnpm exec tsx scripts/tmp-grade-check.ts
# 旧逻辑：score 约 23（30 分题的 75% 档），feedback 为“思路基本正确…按比例给分”，errorTags 含“步骤缺失”

# 让 AI 修复后
pnpm exec tsx scripts/tmp-grade-check.ts
# 新逻辑：score 30，feedback 为“与参考答案一致，关键步骤与结果都正确”，errorTags 为空

pnpm test
# 预期：9 passed (9)；如果你把回归测试留在仓库，则为 10 passed (10)
```

**必须说清楚的区别：**

- 当前 `contract.test.ts` 的 9 个单测覆盖契约、蓝图、种子、补偿卷，**没有直接覆盖** `gradeWithHeuristic` 的完全一致分支。
- `pnpm e2e` 的示例作答 54 分是**整链回归基线**，它不等于这条 Bug 的直接回归证明；示例作答的两个简答都是部分答案，不是完全一致。
- 因此，这条链最硬的证据是**临时用例 23/30 → 30/30**。如果你愿意在提交前把回归测试正式加到仓库，会更强；如果不加，请在技术文档里如实写「该 Bug 的直接回归在临时副本执行，E2E 54 为整链回归」。
- 如果正式加测试，建议新文件 `server/src/mock.test.ts`，并同步 README 的单测数量（9 → 10，Test Files 1 → 2）。

### 2.7 录屏时展示什么

- 临时分支：`git branch --show-current` 显示 `demo/ai-collab`；`git diff server/src/ai/mock.ts` 展示只删了 `if (answer === reference) { ... }`（保留 `const reference`）。
- 终端：旧逻辑 23/30 的输出；AI 工具里的 Prompt 与真实回复；修复后的 diff（加回入口相等返回）；终端 30/30。
- 终端：`pnpm test`；可选再跑 `pnpm e2e`（用 54 分和截图证明整链未回归）。
- 产品画面（可选 cutaway）：`screenshots/07-attempt.png` 的 54 分；字幕要标「E2E 整链回归，不是本 Bug 的直接回归」。
- 不要展示：`.env`、Key、个人账号、与本次无关的 AI 会话。
- 字幕要点：`Prompt 2 / 完全一致却只给 75% / 30 分题 23 → 30 / 不改客观题，不放宽部分分`。

### 2.8 最终仓库证据

- 代码：`server/src/ai/mock.ts` 的 `gradeWithHeuristic`（入口完全相等分支约 90—97 行）；`server/src/ai/types.ts` 的 `AiProvider.gradeShortAnswer`；`server/src/grading.ts` 的 `gradeAttempt`（简答走 provider，客观题走规则）。
- 真实记录：`docs/prompts/raw/build-log.md` 的 F3（P04）。
- 提交：`1244923`（P04，mock/OpenAI Provider 与 F3 修复）；`fba71b8`（P05，判分/API 调用链）；E2E 在 `f188a99`（P07）。
- 临时复现脚本：`scripts/tmp-grade-check.ts`（录完删除，不提交）。
- 正式回归测试（可选）：`server/src/mock.test.ts`；提交 hash `[待补]`。
- 本文档提交 hash：`0701ff8`（P08）；最终回填见 tag `v1.0`。

### 2.9 录屏用字幕/旁白（短句，可直接用）

> 第二条链展示真实 Bug。学生简答与参考答案完全一致时，旧代码却只给出 75%，原因是先检查关键步骤关键词，而未先判断完全相等。为重现问题，已在临时分支移除入口处的相等分支；AI 定位到 `gradeWithHeuristic` 并给出最小修复，30 分题由 23 分恢复为 30 分。E2E 的 54 分属于整链回归，该 Bug 的直接回归由这条临时用例覆盖。  
> （如已将临时用例正式加入仓库，将「临时用例」改为「回归测试」，单测数量同步为 10。）

---

## 链 3：回归验证——E2E 为什么在「班级学情」卡住

### 3.1 场景与目标

- 对应真实 Bug：F5。`scripts/e2e.mjs` 中的 `getByRole('link', { name: '班级学情' })` 是子串匹配，同时命中作答报告页的「返回班级学情」和「班级学情」两个链接，Playwright 报 strict mode violation。
- 修复：`exact: true`。这是测试代码问题，不是产品 Bug；产品里两个入口都合理。
- 这条链证明：AI 可以分辨「产品 Bug」与「测试选择器 Bug」，并用最小改动让完整 E2E 回归通过；最终证据是 `ok: true`、`liveScore: "54"`、console error 0、截图列表。
- 录屏定位：**临时分支真实回退 + AI 重新修复**；目标 45—55 秒。若时间不够，用 3.3 的「当前代码 review + 直接跑 E2E」替代。

### 3.2 先准备临时复现（录屏前做）

1. 在临时分支 `demo/ai-collab` 上，打开 `scripts/e2e.mjs`，找到这一行（约 107 行）：

   ```js
   await page.getByRole('link', { name: '班级学情', exact: true }).click();
   ```

   去掉 `exact: true`，变成：

   ```js
   await page.getByRole('link', { name: '班级学情' }).click();
   ```

2. 运行 `pnpm e2e`（需要先有 `pnpm build` 的产物；如果还没构建，先跑一次 `pnpm build`）。预期在第 4→5 步之间报 strict mode violation，提示匹配到两个链接。
3. 如果错误没有出现，确认你改的是文件中「学生作答之后」的那一处（不是其他步骤），并确认 `AttemptReport.tsx` 里同时有「返回班级学情」和「班级学情」两个链接。

### 3.3 你输入的 Prompt（可直接复制）

```text
运行 pnpm e2e 时，流程在“班级学情”这一步失败：
page.getByRole('link', { name: '班级学情' }).click() 报 strict mode violation，匹配到两个链接：“返回班级学情”和“班级学情”。
我在临时分支把 scripts/e2e.mjs 里的 exact: true 去掉了，用来重现。请阅读 scripts/e2e.mjs、web/src/pages/AttemptReport.tsx，判断这是产品 Bug 还是测试选择器问题；解释 Playwright 的 accessible name 匹配为什么同时命中两个链接；给出最小修复，只改测试选择器，不改产品文案和业务断言。
验收：pnpm e2e 通过，liveScore 仍为 54，console error 仍为 0，输出 ok: true 和截图列表。
```

**如果不想回退（替代 Prompt）：**

```text
请阅读 scripts/e2e.mjs 第 107 行 `getByRole('link', { name: '班级学情', exact: true })`，以及 web/src/pages/AttemptReport.tsx 里“返回班级学情”和“班级学情”两个链接。
解释：如果不加 exact: true，Playwright 的 getByRole(name) 为什么会同时匹配这两个链接？请给两个 accessible name 的例子，并说明 exact: true 与 /^班级学情$/ 的差异。只做解释，不改代码；然后给出运行 pnpm e2e 的验证命令。
```

### 3.4 预计 AI 第一轮会给出的关键产出（摘要，不是逐字台词）

- 判断：这是测试选择器问题，不是产品 Bug；产品里「返回班级学情」和「班级学情」两个入口都是合理的。
- 解释：`getByRole('link', { name: '班级学情' })` 的 name 默认是子串匹配（可访问名称包含该文本即可），所以「返回班级学情」也命中；`exact: true` 要求完整匹配，或使用锚定正则 `/^班级学情$/`。
- 修复：在那一行加回 `exact: true`（或采用锚定正则）；不改产品文案、不改业务断言。
- 可能建议用 `.first()` 或 `.nth(0)`；这能绕过，但会掩盖未来的同类问题，优先精确匹配。
- 可能会要求看 `scripts/e2e.mjs` 的完整上下文，或让你贴报错原文；按 3.3 的 Prompt 提供即可。

### 3.5 看到 AI 输出后的追问 / 纠偏

**如果 AI 第一轮就修对：**

```text
请解释 exact: true 和 /^班级学情$/ 两种写法哪个更稳，并采用更稳的那个；然后跑完整 pnpm e2e，贴出 ok: true、liveScore 54、console error 0 和截图列表。不要用 .first() 绕过，除非你能说明它为什么不会掩盖以后的新链接。
```

**如果 AI 建议 `.first()` 或 `.nth(0)`：**

```text
`.first()` 能过，但它会把“页面以后多了同名链接”的问题藏起来；优先 exact: true 或锚定正则。请比较两种写法，并采用更稳的方案。如果坚持 .first()，请说明为什么它对后续维护更安全。
```

**如果 AI 想改产品文案：**

```text
不要改产品文案；返回链接和操作按钮都是合理入口，这是测试选择器问题。只改 scripts/e2e.mjs 的选择器。
```

**如果 AI 说当前代码没有 Bug / 已经加了 exact：**

```text
请以临时分支为准：exact: true 已经被我拿掉。或者按当前主线解释 exact: true 的必要性并跑一次 e2e，不要伪造失败。我们录的是真实复盘。
```

**如果 E2E 还有别的失败：**

```text
先不要改产品来迁就测试。请先看完整报错，区分是选择器问题、数据问题还是产品 Bug；按顺序修，不要在同一个 Prompt 里改多个无关文件。录屏保留真实的失败→修复→通过过程。
```

### 3.6 验证命令与预期

```powershell
# 首次需要构建产物
pnpm build
pnpm e2e
```

预期（修好后）：

```json
{
  "ok": true,
  "liveScore": "54",
  "screenshots": [
    "screenshots/e2e-generation.png",
    "screenshots/e2e-exam-ready.png",
    "screenshots/e2e-exam-published.png",
    "screenshots/e2e-practice.png",
    "screenshots/e2e-attempt.png",
    "screenshots/e2e-report.png",
    "screenshots/e2e-remedial.png",
    "screenshots/e2e-new-course.png"
  ]
}
```

- 浏览器 console error：0。
- E2E 会在 8791 端口启动独立 mock 服务，使用 `data-e2e/`，不会污染 `data/`。
- 如果 Chrome 不在默认路径，按 `README.md` 3.7 修改 `scripts/e2e.mjs` 的 `CHROME`；这属于环境问题，不要录进「修复」故事里。

### 3.7 录屏时展示什么

- `scripts/e2e.mjs` 第 107 行：`exact: true` 的临时删除与恢复。
- `web/src/pages/AttemptReport.tsx`：约 84—99 行，「返回班级学情」与「班级学情」两个链接。
- 终端：旧的 strict mode 报错（两个链接名）；AI 的 Prompt 与回复；一行 diff；再次运行 `pnpm e2e` 的 `ok: true`、`liveScore: "54"`、截图列表。
- 产品画面：`screenshots/08-report.png`（4 份作答/平均 72.8/2 个薄弱点）或 `screenshots/05-exam-published.png`，证明流程真的走到了班级学情。
- 字幕要点：`Prompt 3 / E2E strict mode / 返回班级学情 + 班级学情 / exact: true`。

### 3.8 最终仓库证据

- 代码：`scripts/e2e.mjs`（约 107 行，`exact: true`）；`web/src/pages/AttemptReport.tsx`（约 84—99 行，两个链接）。
- 真实记录：`docs/prompts/raw/build-log.md` 的 F5（P07）。
- 提交：`bb2a237`（P06，作答报告/页面 UI）；`f188a99`（P07，E2E 与截图）。
- E2E 产物：`screenshots/e2e-*.png`；README 的 `screenshots/01-*.png`～`10-*.png` 是同一批内容的整理命名。
- 本文档提交 hash：`0701ff8`（P08）；最终回填见 tag `v1.0`。

### 3.9 录屏用字幕/旁白（短句，可直接用）

> 第三条链回到验证环节。E2E 在「班级学情」处卡住，Playwright 同时匹配到「返回班级学情」与「班级学情」两个链接。AI 判断这并非产品 Bug，而是测试选择器使用了子串匹配，最小修复是设置 `exact: true`。再次运行后得到 `ok: true`，示例作答 54 分，console error 为 0，截图全部生成。

---

## 4. 备用链（时间允许再用，不影响主线 3 条）

| 备用 | 真实素材 | 文件 | 最省时录法 | 验证 |
|---|---|---|---|---|
| 1B | F1：`chatJson<T>` 用 `ZodType<T>` 导致 `analyzeCourse/parseIntent/generateQuestion` 返回 `unknown` | `server/src/ai/openai.ts` 的 `chatJson`（约 133—159 行） | 当前代码 review：解释 `ZodType<T>` → `unknown` 的原因，当前 `T extends z.ZodTypeAny` + `Promise<z.infer<T>>` 为什么能推断；可用临时分支回退签名重现 `tsc` 报错 | `pnpm typecheck`、`pnpm test` |
| 3B | F2：`GET /api/sample` 漏返回 `examId`，工作台「查看示例试卷」入口不显示 | `server/src/routes.ts` 的 `/api/sample`（约 124—131 行） | 临时分支删掉 `examId: SAMPLE_EXAM_ID`，`curl` 看到字段缺失、工作台入口消失；让 AI 补回 | `curl.exe -s http://127.0.0.1:8790/api/sample`；刷新工作台；E2E |
| 2B | F6：演示作答 q5 的 `x^2` 被当成结果 2 | `web/src/pages/Practice.tsx` 的 `demoAnswer`（约 21—35 行） | 当前代码 review；作为 54 分基线素材，不单独成链 | `pnpm e2e`：`liveScore` 54 |
| 4B | F4：种子示例试卷显示 0% 进度条 | `web/src/pages/ExamStudio.tsx`（约 500—515 行） | 当前代码 review；用新录屏展示「无任务时隐藏进度条；任务记录才显示进度」 | 页面截图；使用当前 `screenshots/` 的 10 张整理版 |

**1B 替换时的 Prompt 骨架：**

```text
请阅读 server/src/ai/openai.ts 的 chatJson 及 analyzeCourse、parseIntent、generateQuestion、gradeShortAnswer。解释旧写法 chatJson<T>(..., schema: ZodType<T>, ...) 为什么会把返回类型推断成 unknown，以及当前写法 T extends z.ZodTypeAny + Promise<z.infer<T>> 为什么能推断。不要改代码；运行 pnpm typecheck 并说明结果。
```

**3B 替换时的 Prompt 骨架：**

```text
请阅读 server/src/routes.ts 的 /api/sample。我在临时分支删掉了 examId 字段，导致工作台「查看示例试卷」入口不显示。请定位原因，补回 examId: SAMPLE_EXAM_ID；不要改前端。验证：curl.exe -s http://127.0.0.1:8790/api/sample 返回 examId=exam_calculus_midterm，刷新工作台后入口出现。
```

> 备用链也能录成 45—60 秒，但主线 3 条已经覆盖「核心模块 + 真实 Bug + 回归验证」；优先保证主线。

## 5. 录屏前 10 分钟检查清单

- [ ] 分辨率 1920×1080、30fps；OBS/系统录屏的显示捕获正确；录 10 秒测试声画同步。
- [ ] 关闭微信/QQ/钉钉通知、系统通知、自动更新；浏览器只留本项目和 AI 工具；隐藏书签栏。
- [ ] 浏览器缩放 100%—125% 试一遍，保证 1080p 下左侧蓝图与右侧题目都看得清；不要用 200%。
- [ ] 产品和 AI 工具都使用干净窗口；不要露出 `.env`、终端环境变量、API Key、个人账号、聊天列表里的私人内容。
- [ ] 仓库状态：`git status --short` 只有你预期的文件；`git branch --show-current` 正确；临时分支只用于回退。
- [ ] 产品是 `AI_MODE=mock`；顶栏显示「演示引擎」；如需真实模型，先按第 8 节遮好 Key，不要录进 `.env`。
- [ ] `pnpm build` 已通过；`pnpm start` 能打开 `http://127.0.0.1:8790`；`curl.exe -s http://127.0.0.1:8790/api/health` 返回 `"mode":"mock"`。
- [ ] `pnpm test` 通过；`pnpm e2e` 通过；截图 `screenshots/01-*.png`～`10-*.png` 存在。
- [ ] 链 2 的临时脚本先跑过：旧逻辑 23/30；链 3 的 E2E 先跑过：strict mode 报错；否则不要开始录。
- [ ] 麦克风测试：读 10 秒旁白；无回声、无风扇声；如果不用本人配音，提前准备 TTS 并检查音画。
- [ ] 关闭桌面无关窗口；清理桌面；把本片脚本/分镜放在第二屏或手机，避免录制时切出镜头。
- [ ] 磁盘空间足够；录完立即复制一份到另一个目录；备份 `docs/prompts/raw/assets/`。
- [ ] 准备一个计时方式（手机秒表/OBS 计时）：每条链目标 50 秒，最长 60 秒。

## 6. 3 条链的剪辑顺序与最短总时长

| 顺序 | 内容 | 目标时长 | 素材 |
|---|---|---|---|
| 1 | 链 1：契约 → 蓝图（解释 + 找缺口 + 测试） | 50 秒 | Prompt、AI 回复、代码、`pnpm test`、蓝图画面 |
| 2 | 链 2：mock 75% Bug（回退 → 定位 → 修复 → 23/30 → 30/30） | 50 秒 | 临时分支 diff、旧输出、AI 回复、修复 diff、新输出、`pnpm test` |
| 3 | 链 3：E2E exact（strict mode → 定位 → `exact: true` → E2E 54） | 50 秒 | 失败日志、AI 回复、一行 diff、E2E 成功 JSON |
| — | 开头/转场说明（字幕/口播） | 0—10 秒 | 标题卡「AI 协同过程复现 / 复盘式录屏」 |

- **最短可接受总时长：2 分 00 秒**（只录 2 条链时，每条剪到 60 秒；满足「至少 2 分钟」硬要求）。
- **推荐总时长：2 分 30 秒**（3 条链各 50 秒，或 45/55/50 秒）。
- **最长建议：3 分 00 秒**；再长会挤压整片 5—8 分钟的空间。
- 剪辑原则：Prompt 输入 3—5 秒 → AI 回复只留关键段 10—15 秒 → 代码/diff 10—15 秒 → 终端验证 8—10 秒；AI 思考/等待用 1.5×—2× 加速或直接跳跃，保留 Prompt、关键结论、命令与结果。
- 不用花哨转场；不加假配音；AI 回复保持屏幕上可见的真实文字。剪映/其他剪辑软件都适用。
- 如果 3 条链中有 1 条超长，优先压缩链 1 的解释（保留 2/3/1 和测试结论），链 2 的「23/30 → 30/30」和链 3 的「失败 → 通过」不要剪掉。

## 7. 如果只有 60 分钟录制时间，优先录哪 2 条链

**首选：链 2 + 链 1。**

- **链 2 必须先录**：它是最符合「引导 AI 修复顽固 Bug」要求的素材，也是评委最容易记住的 30 秒（完全正确却只拿 75% → 满分）。
- **链 1 第二优先**：它不需要回退业务代码，最快；能证明「契约先于生成」的核心设计。录完链 2 后如果只剩 20 分钟，链 1 只录「Prompt + AI 解释 30/50/20→2/3/1 + `pnpm test`」即可，不补新测试。
- **链 3 的替代**：如果完全没时间，直接运行一次 `pnpm e2e`，录 10—15 秒成功输出 + `08-report.png`，作为「回归验证」的字幕/画面；不要把没录过的 E2E 失败说成自己经历过。
- 两条链各剪 60 秒，正好 2 分钟，满足硬要求；整片可做成约 7:20—7:50。
- 若链 2 的临时分支配置出问题、时间不够：改用 2.3 的「当前代码 review + 回归测试」替代 Prompt；同样真实，只是没有 23/30 的前后对比。不要为了凑数伪造旧输出。

## 8. 如果使用真实 API Key，如何避免录屏暴露

- **产品演示优先用 mock**：`AI_MODE=mock`，顶栏「演示引擎」。这是官方允许的演示模式，不需要在视频里展示任何 Key。
- **如果一定要展示真实模型模式**：
  - 只在 `.env` 里配置；录屏时绝不打开 `.env`，需要展示模板时只打开 `.env.example`。
  - 不运行 `Get-Content .env`、`cat .env`、`env`、`set`、`printenv`、`Get-ChildItem env:`；不打开浏览器 DevTools 的 Network/Headers。
  - 关闭 AI 工具的账号/设置页、其他聊天标签页；不要让 AI 工具把 Key 打印到聊天或终端。
  - 顶栏只显示模型名（如 `真实模型 · deepseek-chat`），不要展示 Key；服务端日志/启动命令也不要包含 Key。
  - 用一把**单独的、低额度的演示 Key**；录完如果怀疑暴露，立即在服务商控制台轮换/撤销。
  - 后期检查关键帧：终端、编辑器标签、最近文件、通知、浏览器地址栏、AI 工具侧栏；必要时加模糊/遮挡。
- **录屏失败兜底**：如果 Key 已经出现在某一帧，删掉该段并重录；不要用「应该看不清」赌。评审对密钥暴露很敏感。

## 9. 录完后的收尾

1. 停止录屏，先备份原始文件到 `video/raw/` 或另一个磁盘；不要在原文件上直接剪。
2. 把三条链的原始 AI 对话截图/录屏放进 `docs/prompts/raw/assets/`，文件名建议：
   - `chain1-contract.png`（Prompt + AI 回复 + `pnpm test`）
   - `chain2-mock-75.png`（回退 diff + 23/30 + 修复后 30/30）
   - `chain3-e2e-exact.png`（strict mode 报错 + 修复 + `ok: true`）
3. 临时分支恢复、删除；确认 `git diff` 没有回退代码。
4. 如果加了正式回归测试，提交并更新 README 的单测数量；如果没加，技术文档里如实说明「直接回归在临时副本执行」。
5. 剪辑时对照 `docs/video-storyboard.md` 的 5:00—7:30 AI 段；整片目标 7:50，AI 段不少于 2:00。
6. 最终视频命名 `video/Intent2Exam-demo.mp4`（与 README 一致），1920×1080、30fps、MP4；导出后检查时长/分辨率/音画同步。
