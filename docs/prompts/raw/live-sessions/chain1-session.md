# chain1 · 难度配额分配逻辑与测试覆盖分析

> 对应 P04 链：链 1：契约 → 蓝图，解释 30/50/20 在 6 题里的 2/3/1，并追问 33/33/34 边界。
> 来源：DeepSeek Harness 会话 `session-3c53d75b-f711-4618-82f9-c775cbd632da`；工作区 `ai-collab-recording/chain1`；会话创建 2026-12-26 16:02:06；录屏时间 2026-12-26 16:05。
> 模型：DeepSeek Harness / `deepseek-flash`（界面显示 `DeepSeek-V4.1-Flash Max`）。
> 成片位置：`video/Intent2Exam-demo.mp4` 的 5:12—5:58。

> 导出说明：保留真实人类 Prompt、AI 可见回复、工具调用与结果；过滤内部推理、系统提示、技能/工作区注入与系统提醒。完整原始 `.jsonl.zstd` 保留在本机，未公开。

## 1. 人类 Prompt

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

## 2. AI 可见回复

### 1. 示例契约如何得到 2/3/1

关键点：在 [contract.ts:214](<server/src/contract.ts#L214>) 中，`allocateDifficultyCounts` 接收的 `total` 是**题目槽位数**，即 [contract.ts:183–188](<server/src/contract.ts#L183-L188>) 展开题型后得到的 6，并非总分 100。示例契约见 [fixtures.ts:100–118](<server/src/fixtures.ts#L100-L118>)。

`allocateDifficultyCounts` 位于 [contract.ts:33–60](<server/src/contract.ts#L33-L60>)，按照 [shared/types.ts:218](<shared/types.ts#L218>) 中 `DIFFICULTY_ORDER = ['easy', 'medium', 'hard']` 的顺序处理：

| 难度 | 比例 | 精确份额 `比例 × 6` | `Math.floor` 初始分配 | 余数 |
|---|---:|---:|---:|---:|
| 基础 easy | 30% | 1.8 | 1 | 0.8 |
| 中等 medium | 50% | 3.0 | 3 | 0 |
| 拔高 hard | 20% | 1.2 | 1 | 0.2 |

- 初始分配合计：`1 + 3 + 1 = 5`
- 剩余名额：`6 - 5 = 1`
- 按余数从大到小排序：`easy(0.8) > hard(0.2) > medium(0)`
- `while` 循环分配时，这第 1 个剩余名额给余数最大的 `easy` 难度，于是：
  - easy：1 → 2
  - medium：3
  - hard：1
- 最终结果为：**基础 2 / 中等 3 / 拔高 1**。

之后 [contract.ts:215–232](<server/src/contract.ts#L215-L232>) 按 `easy → medium → hard` 的顺序展开难度，因此 6 个槽位的难度依次是：

```text
easy, easy, medium, medium, medium, hard
```

### 2. 当前测试是否覆盖

**已经覆盖。**

测试名是 `示例契约编译为 6 个可解释的槽位`，位于 [contract.test.ts:30–58](<server/src/contract.test.ts#L30-L58>)。其中 [contract.test.ts:49–56](<server/src/contract.test.ts#L49-L56>) 直接断言：

```ts
expect(result.slots.map((slot) => slot.difficulty)).toEqual([
  'easy',
  'easy',
  'medium',
  'medium',
  'medium',
  'hard',
]);
```

这等价于验证基础、中等、拔高 = 2/3/1。该测试还验证了 6 个槽位、题型顺序、知识点顺序和分值，因此本次**不需要新增最小测试用例**。

验证结果：`pnpm test` 通过，共 1 个测试文件、9 个测试；与 [build-log.md:30](<docs/prompts/raw/build-log.md#L30>) 中 P07 的 9 个契约/种子单测记录一致。

### 3. 一个当前测试没有覆盖的边界

当前测试只覆盖了示例契约的 `30/50/20、共 6 题`，没有覆盖余数并列。为了同时命中“33/33/34”和“余数并列”，我选择这个边界：

```text
难度比例：easy 33% / medium 33% / hard 34%
题目总数：5 题（例如 5 道单选，每题 20 分，总分仍为 100）
```

当前测试没有覆盖这个 `33/33/34、共 5 题` 的场景。手算过程如下：

| 难度 | 比例 | 精确份额 `比例 × 5` | floor 初始分配 | 余数 |
|---|---:|---:|---:|---:|
| 基础 easy | 33% | 1.65 | 1 | 0.65 |
| 中等 medium | 33% | 1.65 | 1 | 0.65 |
| 拔高 hard | 34% | 1.70 | 1 | 0.70 |

- 初始分配合计：`1 + 1 + 1 = 3`
- 剩余名额：`5 - 3 = 2`
- 按余数排序：`hard(0.70)` 第一；`easy(0.65)` 与 `medium(0.65)` 并列。
- **tie-break 规则**：[contract.ts:48–52](<server/src/contract.ts#L48-L52>) 中比较器先按余数降序排列；当余数相等时，再按 `DIFFICULTY_ORDER.indexOf` 升序排列，即顺序为 `easy → medium → hard`。因此并列时 `easy` 排在 `medium` 前面。
- 剩余 2 个名额依次分配为：
  1. 给 `hard`：1 → 2
  2. 给 `easy`：1 → 2
  3. 名额用完，`medium` 保持 1
- 最终期望：**基础 2 / 中等 1 / 拔高 2**。

生成的槽位难度顺序应为：

```text
easy, easy, medium, hard, hard
```

这个边界能真正验证 tie-break：如果错误地让 `medium` 排在 `easy` 前面，结果会变成基础 1 / 中等 2 / 拔高 2。

补充：如果严格按你举的 `33/33/34、共 7 题` 计算，floor 后剩余 1 个名额，`hard` 的余数 0.38 最大，因此结果是基础 2 / 中等 2 / 拔高 3；此时 `easy` 和 `medium` 的 0.31 虽然并列，但没有轮到它们分名额，所以不能验证 tie-break。

> 附带发现：[contract.test.ts:3](<server/src/contract.test.ts#L3>) 的注释写的是“2 难 3 中 1 易”，与实际断言以及 [build-log.md:115](<docs/prompts/raw/build-log.md#L115>) 中的“2 基础 + 3 中等 + 1 拔高”相反，属于注释笔误。本次按要求未修改任何文件，`git status --short` 为空。

## 3. AI 执行轨迹（工具调用摘要）

| # | 工具与关键调用 | 结果摘要 |
|---|---|---|
| 1 | `pwsh` Show current directory and find intent2exam folder — `Get-Location; Get-ChildItem -Force \| Select-Object Mode,Name; Get-ChildItem -Directory -Filter intent2exam -Recurse -Depth 3 -ErrorAction SilentlyContinue \| Select-Object -First 10 FullName` | Path / ---- / Mode : d--h-- / Name : .git / Mode : d----- / Name : docs / Mode : d----l / Name : node_modules / Mode : d----- / Name : samples / Mode : d----- / Name : screenshots / Mode : d----- / Name : scripts / Mode : d----- / Name : server / Mode : d-----… |
| 2 | `read` `server/src/contract.ts` | 读取成功（17525 字符） |
| 3 | `read` `server/src/contract.test.ts` | 读取成功（4015 字符） |
| 4 | `grep` `P0[37]` in `docs/prompts/raw/build-log.md` | Found 4 matches |
| 5 | `read` `docs/prompts/raw/build-log.md` | 读取成功（6756 字符） |
| 6 | `grep` `DIFFICULTY_ORDER\|DIFFICULTY_LABELS` in `shared/types.ts` | Found 2 matches |
| 7 | `grep` `SAMPLE_CONTRACT\|SAMPLE_KPS` in `server/src/fixtures.ts` | Found 2 matches |
| 8 | `read` `package.json` | 读取成功（2041 字符） |
| 9 | `read` `server/src/fixtures.ts` offset=60 limit=80 | 读取成功（2657 字符） |
| 10 | `read` `shared/types.ts` offset=200 limit=30 | 读取成功（593 字符） |
| 11 | `read` `server/src/utils.ts` limit=80 | 读取成功（2747 字符） |
| 12 | `pwsh` Run existing vitest suite — `pnpm test` | [stderr] / pnpm : 无法将“pnpm”项识别为 cmdlet、函数、脚本文件或可运行程序的名称。请检查名称的拼写，如果包括路径，请确保路径正确，然后再试一次。 / 所在位置 行:1 字符: 129 / + ...  $OutputEncoding = [System.Text.UTF8Encoding]::new($false); pnpm test / +                                                                 ~~~~ / … |
| 13 | `pwsh` Compute blueprint difficulty boundary without editing files — `@' import { compileBlueprint } from './server/src/contract.ts'; import { SAMPLE_KPS } from './server/src/fixtures.ts'; const course = { id: 'c', title: '边界课程', syllabus: '', knowledgePoints: SAMPLE_KPS, createdAt: '2026-12-25T0…` | [stderr] / pnpm : 无法将“pnpm”项识别为 cmdlet、函数、脚本文件或可运行程序的名称。请检查名称的拼写，如果包括路径，请确保路径正确，然后再试一次。 / 所在位置 行:17 字符: 6 / + '@ \| pnpm exec tsx - / +      ~~~~ / + CategoryInfo          : ObjectNotFound: (pnpm:String) [], CommandNotFoundException / + FullyQualifiedErrorId : … |
| 14 | `load_workspace_dependencies` 读取本机 Node/pnpm/Python 路径 | 返回 Node/pnpm/Python 路径 |
| 15 | `pwsh` Run existing vitest suite with bundled pnpm — `$nodeDir = '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'; $env:PATH = "$nodeDir;$env:PATH"; & "$nodeDir\node.exe" '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.m…` | RUN  v2.1.9 / ⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯ / Vitest caught 1 unhandled error during the test run. / This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected. / ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ / Test Files  no te… |
| 16 | `pwsh` Run vitest with thread pool and no cache — `$nodeDir = '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'; $env:PATH = "$nodeDir;$env:PATH"; & "$nodeDir\node.exe" '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.m…` | RUN  v2.1.9 / ⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯ / Vitest caught 1 unhandled error during the test run. / This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected. / ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ / Test Files  no te… |
| 17 | `read` `node_modules/vitest/node_modules/vite/dist/node/chunks/dep-BK3b2jBa.js` offset=17140 limit=50 | 读取成功（2313 字符） |
| 18 | `pwsh` Compute difficulty boundary with tsx script — `$nodeDir = '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'; $env:PATH = "$nodeDir;$env:PATH"; @' import { compileBlueprint } from './server/src/contract.ts'; import { SAMPLE_KPS } from './server/src…` | [stderr] / node:internal/modules/run_main:107 / triggerUncaughtException( / ^ / Error: spawn EPERM / at ChildProcess.spawn (node:internal/child_process:487:11) / at Object.spawn (node:child_process:813:9) / at ensureServiceIsRunning (<本机工作区>\intent2exam\node_m… |
| 19 | `pwsh` Run existing pnpm test suite for verification — `$nodeDir = '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'; $env:PATH = "$nodeDir;$env:PATH"; & "$nodeDir\node.exe" '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.m…` | RUN  v2.1.9 / ✓ server/src/contract.test.ts (9 tests) 12ms / Test Files  1 passed (1) / Tests  9 passed (9) / Start at  16:06:21 / Duration  714ms (transform 90ms, setup 0ms, collect 304ms, tests 12ms, environment 0ms, prepare 184ms) / [stderr] / $ vitest run |
| 20 | `pwsh` Verify floating-point floors and remainders for boundary — `$nodeDir = '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin'; @' const order = ['easy','medium','hard']; const d = {easy:33, medium:33, hard:34}; const total = 5; const items = order.map((key) => { co…` | [ / { / key: 'easy', / exact: 1.6500000000000001, / base: 1, / remainder: 0.6500000000000001 / }, / { / key: 'medium', / exact: 1.6500000000000001, / base: 1, / remainder: 0.6500000000000001 / }, / { / key: 'hard', / exact: 1.7000000000000002, / base: 1, / rem… |
| 21 | `pwsh` Confirm working tree remains unchanged — `git status --short` | (no output) |

工具调用共 21 次。
