# chain2 · 简答题完全一致时未判满分根因

> 对应 P04 链：链 2：真实 Bug，完全一致的简答只给 75%；恢复归一化后相等直接满分，23/30→30/30。
> 来源：DeepSeek Harness 会话 `session-9ecc9db6-a367-4bab-8a89-565356067d88`；工作区 `ai-collab-recording/chain2`；会话创建 2026-12-26 16:01:28；录屏时间 2026-12-26 16:07。
> 模型：DeepSeek Harness / `deepseek-flash`（界面显示 `DeepSeek-V4.1-Flash Max`）。
> 成片位置：`video/Intent2Exam-demo.mp4` 的 5:58—6:50。

> 导出说明：保留真实人类 Prompt、AI 可见回复、工具调用与结果；过滤内部推理、系统提示、技能/工作区注入与系统提醒。完整原始 `.jsonl.zstd` 保留在本机，未公开。

## 1. 人类 Prompt

```text
我正在做一次真实 Bug 的复盘录屏。当前仓库主线已经修复；我在临时分支 demo/ai-collab 里，删除了 server/src/ai/mock.ts 中 gradeWithHeuristic 入口的 `if (answer === reference) { ... }` 提前返回块，保留 `const reference = normalizeMath(question.answer)`，用来重现旧问题。请以我当前工作区的代码为准。

现象：简答题参考答案为 `$2$`、分值 30 时，学生提交 `2`（归一化后完全一致），MockProvider.gradeShortAnswer 只返回 75% 档（30 分题约 23 分）。
请先不要改代码：阅读 gradeWithHeuristic、normalizeMath、simpleKey、containsNumber、hasMethod，用一句话指出根因，并给出一个最小复现。
确认原因后，再给最小修复：只在“归一化后完全相等”这条路径给满分；不要放宽其他情况的判分。
验收：该用例由 75% 档变为满分；现有 pnpm test 仍通过；不要改考试结构/客观题规则。
```

## 2. AI 可见回复

### 2.1 回复 1

根因已定位，最小复现已复现：在当前的 `demo/ai-collab` 工作区中，这个 30 分题只得到 23 分。接下来只恢复“归一化后完全相等就给满分”的分支，并验证现有测试。

### 2.2 回复 2

**根因（一句话）**：删除 `answer === reference` 这个精确匹配的提前返回分支后，纯数字答案会进入 `simpleKey` + `containsNumber` 分支；该分支只有在同时命中 `hasMethod` 时才给 1，否则固定给 0.75，因此 `$2$` 和 `2` 经归一化后已完全相等（都是 `2`），却仍被当作“缺少步骤”只给 23 分。

**最小复现**：使用现有的 [tmp-grade-check.ts](<scripts/tmp-grade-check.ts>)：

```ts
await new MockProvider().gradeShortAnswer({
  question: { answer: '$2$', score: 30 },
  studentAnswer: '2',
});
```

修复前输出：

```json
{ "score": 23, "feedback": "思路基本正确，但步骤或结果不完整，按比例给分。", "errorTags": ["步骤缺失"] }
```

**最小修复**：已在 [mock.ts:90–97](<server/src/ai/mock.ts#L90-L97>) 恢复“归一化后完全相等”的入口判断：

```ts
const reference = normalizeMath(question.answer);
if (answer === reference) {
  return {
    score: max,
    feedback: '与参考答案一致，关键步骤与结果都正确。',
    errorTags: [],
  };
}
```

`simpleKey`、`containsNumber`、`hasMethod` 以及其他按比例给分的分支都没有改动；只有 `answer === reference` 时才会直接给满分。

**验证**：
- 上述用例由 `score: 23` 变为 `score: 30`，`errorTags: []`。
- `pnpm test`：1 个测试文件、9 个用例全部通过。
- `tsc --noEmit` 通过。
- 未改考试结构、客观题规则、测试文件或复现脚本。

说明：这次恢复的代码原本就是当前分支 HEAD 中的内容，删除它属于未提交改动；因此修复后 [mock.ts](<server/src/ai/mock.ts>) 与 HEAD 一致，`git diff` 为空。

## 3. AI 执行轨迹（工具调用摘要）

| # | 工具与关键调用 | 结果摘要 |
|---|---|---|
| 1 | `pwsh` Check branch and working tree status — `git status --short --branch; git branch --show-current` | ## demo/ai-collab / M server/src/ai/mock.ts / ?? scripts/tmp-grade-check.ts / demo/ai-collab |
| 2 | `read` `server\src\ai\mock.ts` | 读取成功（7417 字符） |
| 3 | `pwsh` List repository root files — `Get-ChildItem -Force \| Select-Object Name,Mode,Length` | Name                Mode   Length / ----                ----   ------ / .git                d--h-- / docs                d----- / node_modules        d----l / samples             d----- / screenshots         d----- / scripts             d----- / server        … |
| 4 | `pwsh` Inspect working tree diff against fixed baseline — `git diff -- server/src/ai/mock.ts; git log --oneline -8` | diff --git a/server/src/ai/mock.ts b/server/src/ai/mock.ts / index 1989b72..591e77d 100644 / --- a/server/src/ai/mock.ts / +++ b/server/src/ai/mock.ts / @@ -88,13 +88,6 @@ function gradeWithHeuristic(question: { answer: string; score: number }, student / } / c… |
| 5 | `read` `scripts\tmp-grade-check.ts` | 读取成功（388 字符） |
| 6 | `read` `package.json` | 读取成功（2041 字符） |
| 7 | `glob` `**/*.test.*` in `` | server\src\contract.test.ts |
| 8 | `read` `server\src\contract.test.ts` | 读取成功（4015 字符） |
| 9 | `pwsh` Run minimal MockProvider grading reproduction — `pnpm exec tsx scripts/tmp-grade-check.ts` | [stderr] / pnpm : 无法将“pnpm”项识别为 cmdlet、函数、脚本文件或可运行程序的名称。请检查名称的拼写，如果包括路径，请确保路径正确，然后再试一次。 / 所在位置 行:1 字符: 129 / + ... utputEncoding = [System.Text.UTF8Encoding]::new($false); pnpm exec ts ... / +                                                              ~~~~ /… |
| 10 | `load_workspace_dependencies` 读取本机 Node/pnpm/Python 路径 | 返回 Node/pnpm/Python 路径 |
| 11 | `pwsh` Run grading reproduction with bundled pnpm — `& '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' exec tsx scripts/tmp-grade-check.ts` | [stderr] / node:internal/modules/run_main:107 / triggerUncaughtException( / ^ / Error: spawn EPERM / at ChildProcess.spawn (node:internal/child_process:441:11) / at Object.spawn (node:child_process:796:9) / at ensureServiceIsRunning (<本机工作区>\intent2exam\node_m… |
| 12 | `pwsh` Check available local CLI binaries — `Get-ChildItem node_modules/.bin -ErrorAction SilentlyContinue \| Select-Object Name; node --version 2>$null; Get-Command node -ErrorAction SilentlyContinue \| Select-Object Source` | v24.16.0 / Name / ---- / acorn / acorn.CMD / acorn.ps1 / baseline-browser-mapping / baseline-browser-mapping.CMD / baseline-browser-mapping.ps1 / browserslist / browserslist.CMD / browserslist.ps1 / conc / conc.CMD / conc.ps1 / concurrently / concurrently.CMD … |
| 13 | `pwsh` Bundle and run minimal grading reproduction — `$esbuild = '.\node_modules\.bin\esbuild.CMD'; $js = & $esbuild scripts/tmp-grade-check.ts --bundle --platform=node --format=esm 2>&1; if ($LASTEXITCODE -ne 0) { $js \| Out-String; exit $LASTEXITCODE }; $js \| & '<本机路径>\.d…` | { / "score": 23, / "feedback": "思路基本正确，但步骤或结果不完整，按比例给分。", / "errorTags": [ / "步骤缺失" / ] / } |
| 14 | `pwsh` Run existing test suite baseline — `& '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' test` | RUN  v2.1.9 / ⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯ / Vitest caught 1 unhandled error during the test run. / This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected. / ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ / Test Files  no te… |
| 15 | `todo_write` 更新进度 | Updated todo list: 1 pending, 1 in progress, 1 completed. |
| 16 | `apply_patch` 修改文件 | Success. Updated the following files: M server\src\ai\mock.ts |
| 17 | `pwsh` Re-run minimal grading reproduction after fix — `$esbuild = '.\node_modules\.bin\esbuild.CMD'; $js = & $esbuild scripts/tmp-grade-check.ts --bundle --platform=node --format=esm 2>&1; if ($LASTEXITCODE -ne 0) { $js \| Out-String; exit $LASTEXITCODE }; $js \| & '<本机路径>\.d…` | { / "score": 30, / "feedback": "与参考答案一致，关键步骤与结果都正确。", / "errorTags": [] / } |
| 18 | `pwsh` Review final source diff — `git diff -- server/src/ai/mock.ts` | (no output) |
| 19 | `pwsh` Inspect Vitest worker and cache options — `$out = & '.\node_modules\.bin\vitest.cmd' run --help 2>&1 \| Out-String; $out -split "`n" \| Select-String -Pattern 'cache\|pool\|threads\|forks' -Context 1,1` | --browser <name>                               Run tests in the browser. Equivalent to --browser.enabled (default: / false). Use '--help --browser' for more info. / >   --pool <pool>                                  Specify pool, if not running in the browser … |
| 20 | `glob` `**/vitest.config.*` in `` | No files found |
| 21 | `glob` `**/vite.config.*` in `` | web\vite.config.ts |
| 22 | `pwsh` Check current worktree status — `git status --short --branch` | ## demo/ai-collab / ?? scripts/tmp-grade-check.ts |
| 23 | `pwsh` Show Vitest cache option details — `& '.\node_modules\.bin\vitest.cmd' run --help --cache 2>&1 \| Out-String` | vitest/2.1.9 / Usage: / $ vitest run [...filters] / Options: / --cache                                        Enable cache. Use '--help --cache' for more info. |
| 24 | `pwsh` Run test suite with threads and no cache — `& '.\node_modules\.bin\vitest.cmd' run --pool=threads --no-cache` | RUN  v2.1.9 / ⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯ / Vitest caught 1 unhandled error during the test run. / This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected. / ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ / Test Files  no te… |
| 25 | `pwsh` Run existing pnpm test suite baseline — `& '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' test` | RUN  v2.1.9 / ✓ server/src/contract.test.ts (9 tests) 12ms / Test Files  1 passed (1) / Tests  9 passed (9) / Start at  16:08:57 / Duration  612ms (transform 87ms, setup 0ms, collect 278ms, tests 12ms, environment 0ms, prepare 121ms) / [stderr] / $ vitest run |
| 26 | `pwsh` Check typecheck and final worktree status — `& '.\node_modules\.bin\tsc.cmd' --noEmit; git status --short --branch` | ## demo/ai-collab / ?? scripts/tmp-grade-check.ts |
| 27 | `read` `server\src\ai\mock.ts` offset=83 limit=55 | 读取成功（2095 字符） |
| 28 | `todo_write` 更新进度 | Updated todo list: 0 pending, 0 in progress, 3 completed. |

工具调用共 28 次。
